const { BrowserWindow } = require("electron");
const path = require("path");

let splashWindow = null;

function createSplash() {
  splashWindow = new BrowserWindow({
    width:           400,
    height:          280,
    frame:           false,
    transparent:     true,
    resizable:       false,
    center:          true,
    skipTaskbar:     true,
    alwaysOnTop:     true,
    webPreferences:  { nodeIntegration: false, contextIsolation: true },
  });

  // Inline HTML — no file needed
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{
    background:#0d0d0f;border:1px solid rgba(255,255,255,.08);
    border-radius:16px;overflow:hidden;
    display:flex;flex-direction:column;align-items:center;
    justify-content:center;height:100vh;gap:20px;
    font-family:'Geist','Segoe UI',system-ui,sans-serif;
    -webkit-font-smoothing:antialiased;
  }
  .logo{
    width:56px;height:56px;background:#3b82f6;border-radius:14px;
    display:flex;align-items:center;justify-content:center;
    font-size:26px;font-weight:900;color:#fff;
    box-shadow:0 8px 32px rgba(59,130,246,.35);
  }
  h1{font-size:22px;font-weight:700;color:#f4f4f8;letter-spacing:-.02em}
  .sub{font-size:13px;color:#4a4a64;font-family:'Geist Mono',monospace}
  .bar{width:220px;height:2px;background:#1c1c21;border-radius:2px;overflow:hidden;margin-top:8px}
  .fill{height:100%;width:0;background:linear-gradient(90deg,#3b82f6,#8b5cf6);border-radius:2px;animation:load 2.5s ease forwards}
  @keyframes load{0%{width:0}60%{width:75%}90%{width:92%}100%{width:100%}}
  .version{position:absolute;bottom:16px;font-size:10px;color:#35353f;font-family:'Geist Mono',monospace}
</style>
</head>
<body>
  <div class="logo">AI</div>
  <h1>AI Developer</h1>
  <div class="sub">Starting agent pipeline...</div>
  <div class="bar"><div class="fill"></div></div>
  <div class="version">v2.0.0</div>
</body>
</html>`;

  splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  splashWindow.show();
  return splashWindow;
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
    splashWindow = null;
  }
}

module.exports = { createSplash, closeSplash };
