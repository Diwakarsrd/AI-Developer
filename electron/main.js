const {
  app, BrowserWindow, Menu, Tray, shell,
  ipcMain, dialog, nativeTheme,
} = require("electron");
const path  = require("path");
const net   = require("net");
const http  = require("http");
const fs    = require("fs");
const { fork } = require("child_process");
const { createSplash, closeSplash } = require("./splash");

const IS_DEV = process.env.NODE_ENV === "development" || !app.isPackaged;
const IS_MAC = process.platform === "darwin";
const IS_WIN = process.platform === "win32";

let mainWindow   = null;
let tray         = null;
let backendProc  = null;
let backendReady = false;
let backendPort  = 3001;

// ── Paths ────────────────────────────────────────────────────────────────────
function getBackendPath() {
  if (IS_DEV) return path.join(__dirname, "..", "backend", "server.js");
  // extraResources puts backend/ at resources/backend/
  return path.join(process.resourcesPath, "backend", "server.js");
}

function getNodeModulesPath() {
  // In packaged app, node_modules live next to app.asar
  if (IS_DEV) return path.join(__dirname, "..", "node_modules");
  return path.join(process.resourcesPath, "app.asar.unpacked", "node_modules");
}

function getIconPath() {
  const base = IS_DEV
    ? path.join(__dirname, "..", "assets")
    : path.join(process.resourcesPath, "assets");
  if (IS_WIN) return path.join(base, "icon.ico");
  if (IS_MAC) return path.join(base, "icon.icns");
  return path.join(base, "icon.png");
}

// ── Find free port ────────────────────────────────────────────────────────────
function findFreePort(start = 3001) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(start, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on("error", () => resolve(findFreePort(start + 1)));
  });
}

// ── Backend ──────────────────────────────────────────────────────────────────
async function startBackend() {
  backendPort = await findFreePort(3001);

  const serverPath = getBackendPath();
  if (!fs.existsSync(serverPath)) {
    console.error("[main] Backend not found at:", serverPath);
    return;
  }

  // NODE_PATH lets the forked ESM backend find packages from root node_modules
  const nodePath = getNodeModulesPath();

  backendProc = fork(serverPath, [], {
    env: {
      ...process.env,
      NODE_ENV:        IS_DEV ? "development" : "production",
      PORT:            String(backendPort),
      // Allow requests from Electron renderer (file://, app://, localhost)
      ALLOWED_ORIGINS: [
        `http://localhost:${backendPort}`,
        "app://.",
        "file://",
        "null",   // file:// origin in some Electron versions
      ].join(","),
      ELECTRON:  "true",
      NODE_PATH: nodePath,
    },
    // execArgv: allow ESM in forked process
    execArgv: [],
    stdio: ["pipe", "pipe", "pipe", "ipc"],
  });

  return new Promise((resolve) => {
    backendProc.stdout?.on("data", (d) => {
      const msg = d.toString().trim();
      if (msg) console.log("[backend]", msg);
      if (msg.includes(`localhost:${backendPort}`) || msg.includes("running")) {
        backendReady = true;
        resolve();
      }
    });

    backendProc.stderr?.on("data", (d) => {
      const msg = d.toString().trim();
      if (msg) console.error("[backend:err]", msg);
    });

    backendProc.on("exit", (code, signal) => {
      console.log(`[backend] exited — code ${code}, signal ${signal}`);
      backendReady = false;
    });

    backendProc.on("error", (err) => {
      console.error("[backend] fork error:", err.message);
      resolve();
    });

    // Safety timeout — proceed even if we never see the ready message
    setTimeout(() => resolve(), 12_000);
  });
}

function stopBackend() {
  if (backendProc) {
    try { backendProc.kill("SIGTERM"); } catch {}
    backendProc = null;
  }
}

function waitForBackend(maxTries = 50) {
  return new Promise((resolve) => {
    let tries = 0;
    const attempt = () => {
      const req = http.get(
        { hostname: "localhost", port: backendPort, path: "/health", timeout: 1000 },
        (res) => {
          if (res.statusCode === 200) return resolve(true);
          retry();
        }
      );
      req.on("error", retry);
      req.on("timeout", () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (++tries >= maxTries) return resolve(false);
      setTimeout(attempt, 400);
    };
    attempt();
  });
}

// ── Main window ──────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width:  1320,
    height: 840,
    minWidth:  920,
    minHeight: 620,
    titleBarStyle:  IS_MAC ? "hiddenInset" : "default",
    trafficLightPosition: IS_MAC ? { x: 14, y: 12 } : undefined,
    backgroundColor: "#0d0d0f",
    show: false,
    icon: tryGetIcon(),
    webPreferences: {
      preload:          path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration:  false,
      sandbox:          false,
      webSecurity:      !IS_DEV,
      // Pass backend port to renderer via additional args
      additionalArguments: [`--backend-port=${backendPort}`],
    },
  });

  if (IS_DEV) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(
      path.join(__dirname, "..", "frontend", "dist", "index.html")
    );
  }

  mainWindow.once("ready-to-show", () => {
    closeSplash();
    mainWindow.show();
    if (IS_MAC) app.dock.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) shell.openExternal(url);
    return { action: "deny" };
  });

  // Prevent navigation away from the app
  mainWindow.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith("http://localhost") && !url.startsWith("file://")) {
      e.preventDefault();
    }
  });

  mainWindow.on("closed", () => { mainWindow = null; });

  mainWindow.on("close", (e) => {
    if (IS_MAC && !app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

function tryGetIcon() {
  try { return getIconPath(); } catch { return undefined; }
}

// ── Tray ─────────────────────────────────────────────────────────────────────
function createTray() {
  let iconPath;
  try {
    iconPath = IS_DEV
      ? path.join(__dirname, "..", "assets", "tray-icon.png")
      : path.join(process.resourcesPath, "assets", "tray-icon.png");
    if (!fs.existsSync(iconPath)) return;
    tray = new Tray(iconPath);
  } catch { return; }

  const rebuild = () => tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open AI Developer",   click: () => { mainWindow?.show(); mainWindow?.focus(); } },
    { type:  "separator" },
    { label: `Backend: ${backendReady ? "Running ✓" : "Starting…"}`, enabled: false },
    { label: `Port: ${backendPort}`, enabled: false },
    { type:  "separator" },
    { label: "Quit", click: () => { app.isQuitting = true; app.quit(); } },
  ]));

  rebuild();
  setInterval(rebuild, 5000); // Refresh status every 5s
  tray.setToolTip("AI Developer");
  tray.on("click", () => { mainWindow?.show(); mainWindow?.focus(); });
}

// ── App menu ─────────────────────────────────────────────────────────────────
function buildMenu() {
  const send = (ch) => () => mainWindow?.webContents.send(ch);
  const template = [
    ...(IS_MAC ? [{ label: app.name, submenu: [
      { role: "about" }, { type: "separator" }, { role: "services" },
      { type: "separator" }, { role: "hide" }, { role: "hideOthers" }, { role: "unhide" },
      { type: "separator" }, { role: "quit" },
    ]}] : []),
    { label: "File", submenu: [
      { label: "New Project",  accelerator: "CmdOrCtrl+Shift+N", click: send("menu:new-project")   },
      { label: "Open Project", accelerator: "CmdOrCtrl+P",       click: send("menu:open-projects") },
      { label: "Save Project", accelerator: "CmdOrCtrl+S",       click: send("menu:save-project")  },
      { type: "separator" },
      { label: "Export Files", accelerator: "CmdOrCtrl+E",       click: send("menu:export")        },
      { type: "separator" },
      IS_MAC ? { role: "close" } : { role: "quit" },
    ]},
    { label: "Edit", submenu: [
      { role: "undo" }, { role: "redo" }, { type: "separator" },
      { role: "cut"  }, { role: "copy" }, { role: "paste" }, { role: "selectAll" },
    ]},
    { label: "View", submenu: [
      { label: "Toggle Explorer", accelerator: "CmdOrCtrl+B",       click: send("menu:toggle-left")     },
      { label: "Toggle AI Panel", accelerator: "CmdOrCtrl+Shift+A", click: send("menu:toggle-right")    },
      { label: "Toggle Terminal", accelerator: "CmdOrCtrl+J",       click: send("menu:toggle-terminal") },
      { type: "separator" },
      { role: "togglefullscreen" },
      ...(IS_DEV ? [
        { type: "separator" },
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
      ] : []),
    ]},
    { label: "Agent", submenu: [
      { label: "Run Agent",  accelerator: "CmdOrCtrl+Return", click: send("menu:run")      },
      { label: "Stop Agent", accelerator: "CmdOrCtrl+.",      click: send("menu:stop")     },
      { type: "separator"  },
      { label: "Settings",   accelerator: "CmdOrCtrl+,",      click: send("menu:settings") },
    ]},
    { label: "Help", submenu: [
      { label: "Documentation",     click: () => shell.openExternal("https://github.com/your-username/ai-developer")           },
      { label: "Get free API key",  click: () => shell.openExternal("https://console.groq.com")                               },
      { label: "Report an issue",   click: () => shell.openExternal("https://github.com/your-username/ai-developer/issues")   },
      { type: "separator" },
      { label: "Check for updates", click: checkForUpdates  },
      { label: "Backend status",    click: showBackendStatus},
      ...(!IS_MAC ? [{ type: "separator" }, { role: "about" }] : []),
    ]},
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function showBackendStatus() {
  dialog.showMessageBox(mainWindow, {
    type:    backendReady ? "info" : "warning",
    title:   "Backend Status",
    message: backendReady ? "Backend is running" : "Backend is not responding",
    detail:  `Port: ${backendPort}\nProcess: ${backendProc ? "active" : "not started"}`,
    buttons: ["OK"],
  });
}

// ── IPC ───────────────────────────────────────────────────────────────────────
function setupIPC() {
  ipcMain.handle("app:version",    () => app.getVersion());
  ipcMain.handle("app:platform",   () => process.platform);
  ipcMain.handle("app:isDev",      () => IS_DEV);
  ipcMain.handle("backend:port",   () => backendPort);
  ipcMain.handle("backend:status", () => backendReady);

  // Native save-file dialog
  ipcMain.handle("dialog:save", async (_, { defaultName, content }) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName || "project-setup.sh",
      filters: [
        { name: "Shell Script", extensions: ["sh"] },
        { name: "All Files",    extensions: ["*"]  },
      ],
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, content, "utf8");
      // Make executable on Unix
      if (!IS_WIN) {
        try { fs.chmodSync(result.filePath, "755"); } catch {}
      }
      return { success: true, path: result.filePath };
    }
    return { success: false };
  });

  // Shell / window
  ipcMain.on("shell:open",      (_, url) => shell.openExternal(url));
  ipcMain.on("window:minimize", ()       => mainWindow?.minimize());
  ipcMain.on("window:maximize", ()       => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize();
    else mainWindow?.maximize();
  });
  ipcMain.on("window:close",    ()       => mainWindow?.close());
}

// ── Auto updater ──────────────────────────────────────────────────────────────
function checkForUpdates() {
  if (IS_DEV) {
    dialog.showMessageBox({ message: "Auto-update disabled in dev mode.", buttons: ["OK"] });
    return;
  }
  try {
    const { autoUpdater } = require("electron-updater");
    autoUpdater.on("update-available",    () => dialog.showMessageBox({ message: "Update available — downloading…", buttons: ["OK"] }));
    autoUpdater.on("update-not-available",() => dialog.showMessageBox({ message: "You are on the latest version.", buttons: ["OK"] }));
    autoUpdater.on("error", (err) => dialog.showMessageBox({ message: `Update error: ${err.message}`, buttons: ["OK"] }));
    autoUpdater.on("update-downloaded",   () => {
      dialog.showMessageBox({
        type: "info", title: "Update ready",
        message: "Restart to install the update?",
        buttons: ["Restart", "Later"],
      }).then(({ response }) => { if (response === 0) { app.isQuitting = true; autoUpdater.quitAndInstall(); } });
    });
    autoUpdater.checkForUpdates();
  } catch (err) {
    dialog.showMessageBox({ message: `Could not check for updates: ${err.message}`, buttons: ["OK"] });
  }
}

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  nativeTheme.themeSource = "dark";

  // Single instance lock — prevent running two copies
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) { app.quit(); return; }
  app.on("second-instance", () => { mainWindow?.show(); mainWindow?.focus(); });

  createSplash();
  buildMenu();
  setupIPC();

  console.log("[main] Starting embedded backend…");
  await startBackend();
  const ok = await waitForBackend();
  console.log(ok
    ? `[main] Backend ready on port ${backendPort}`
    : `[main] Backend did not respond on port ${backendPort} — continuing anyway`
  );

  createWindow();
  if (IS_MAC) createTray();
});

app.on("window-all-closed", () => {
  if (!IS_MAC) { app.isQuitting = true; app.quit(); }
});

app.on("before-quit", () => {
  app.isQuitting = true;
  stopBackend();
});

app.on("will-quit", () => stopBackend());
