const { contextBridge, ipcRenderer } = require("electron");

// Port is injected by main process via additionalArguments — synchronous, no IPC needed
const portArg = process.argv.find(a => a.startsWith("--backend-port="));
const BACKEND_PORT = portArg ? parseInt(portArg.split("=")[1], 10) : 3001;

contextBridge.exposeInMainWorld("electron", {
  getVersion:       () => ipcRenderer.invoke("app:version"),
  getPlatform:      () => ipcRenderer.invoke("app:platform"),
  isDev:            () => ipcRenderer.invoke("app:isDev"),
  getBackendPort:   () => Promise.resolve(BACKEND_PORT),
  getBackendStatus: () => ipcRenderer.invoke("backend:status"),

  saveFile:     (opts) => ipcRenderer.invoke("dialog:save", opts),
  openExternal: (url)  => ipcRenderer.send("shell:open", url),
  minimize:     ()     => ipcRenderer.send("window:minimize"),
  maximize:     ()     => ipcRenderer.send("window:maximize"),
  close:        ()     => ipcRenderer.send("window:close"),

  onMenuEvent: (handler) => {
    const channels = [
      "menu:run","menu:stop","menu:settings",
      "menu:toggle-left","menu:toggle-right","menu:toggle-terminal",
      "menu:new-project","menu:open-projects","menu:save-project","menu:export",
    ];
    const pairs = channels.map(ch => {
      const fn = () => handler(ch);
      ipcRenderer.on(ch, fn);
      return { ch, fn };
    });
    return () => pairs.forEach(({ ch, fn }) => ipcRenderer.removeListener(ch, fn));
  },
});
