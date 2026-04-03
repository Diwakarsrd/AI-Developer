// Electron bridge — safe to import in both Electron and browser contexts.
// All window.electron calls are guarded. Platform detection is async-safe.

const _isElectron = typeof window !== "undefined" && typeof window.electron !== "undefined";

// Synchronous — port is injected via additionalArguments into preload before React loads
const _backendPort = (() => {
  if (!_isElectron) return null;
  // getBackendPort is actually sync in our preload (returns Promise.resolve)
  // but we can't await at module level — use 3001 as safe default
  return 3001;
})();

export const isElectron = _isElectron;

// Async platform detection — call once and cache result
let _platformCache = null;
export async function getPlatform() {
  if (_platformCache) return _platformCache;
  if (!_isElectron) { _platformCache = "browser"; return _platformCache; }
  try {
    _platformCache = await window.electron.getPlatform();
  } catch {
    _platformCache = "browser";
  }
  return _platformCache;
}

export async function isMac()   { return (await getPlatform()) === "darwin";  }
export async function isWin()   { return (await getPlatform()) === "win32";   }
export async function isLinux() { return (await getPlatform()) === "linux";   }

// Backend URL resolution — always async, always correct
export async function getBackendUrl() {
  if (!_isElectron) {
    return import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
  }
  try {
    const port = await window.electron.getBackendPort();
    return `http://localhost:${port}`;
  } catch {
    return "http://localhost:3001";
  }
}

export async function getWsUrl() {
  const url = await getBackendUrl();
  return url.replace("http://", "ws://").replace("https://", "wss://");
}

// Native file save dialog — falls back to browser download
export async function saveFileNative(filename, content) {
  if (_isElectron) {
    try {
      return await window.electron.saveFile({ defaultName: filename, content });
    } catch {}
  }
  // Browser fallback
  const blob = new Blob([content], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
  return { success: true };
}

// Open in system browser
export function openExternal(url) {
  if (_isElectron) {
    try { window.electron.openExternal(url); return; } catch {}
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

// Subscribe to native menu events — returns cleanup function
export function onMenuEvent(handler) {
  if (!_isElectron) return () => {};
  try {
    return window.electron.onMenuEvent(handler) || (() => {});
  } catch {
    return () => {};
  }
}

// Window controls — safe no-ops when not in Electron
export const windowControls = {
  minimize: () => { if (_isElectron) try { window.electron.minimize(); } catch {} },
  maximize: () => { if (_isElectron) try { window.electron.maximize(); } catch {} },
  close:    () => { if (_isElectron) try { window.electron.close();    } catch {} },
};
