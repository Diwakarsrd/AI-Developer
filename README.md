# AI Developer — Desktop App

An autonomous AI coding platform that installs like Cursor. Download, open, add your free API key, and start building. The backend server runs embedded inside the app — no terminal, no Node.js required by end users.

---

## Install (End Users)

Download from GitHub Releases:

| Platform | File | Install |
|----------|------|---------|
| macOS | `AI Developer-2.0.0.dmg` | Open DMG → drag to Applications |
| Windows | `AI Developer Setup 2.0.0.exe` | Run installer |
| Linux | `AI Developer-2.0.0.AppImage` | `chmod +x *.AppImage` then run |

On first launch, an onboarding screen guides you to connect a free API key.

**Recommended free start:** Groq (console.groq.com) — free tier, no credit card, Llama3 70B.

**Fully local:** Install Ollama (ollama.ai), run `ollama pull llama3`, select Ollama in onboarding. Zero API cost, works offline.

---

## Build From Source (Developers)

**Prerequisites:** Node.js 18+, Git

```bash
git clone https://github.com/Diwakarsrd/AI-Developer
cd ai-developer
chmod +x setup.sh && ./setup.sh
```

That installs all deps, builds the React frontend, and produces the installer for your OS.

**Dev mode (hot reload):**
```bash
chmod +x dev.sh && ./dev.sh
```

**Build specific platform:**
```bash
npm run dist:mac     # → dist-electron/AI Developer-2.0.0.dmg
npm run dist:win     # → dist-electron/AI Developer Setup 2.0.0.exe
npm run dist:linux   # → dist-electron/AI Developer-2.0.0.AppImage
```

---

## Release a New Version

```bash
# Bump version in package.json and frontend/package.json, then:
git add . && git commit -m "v2.1.0"
git tag v2.1.0 && git push origin main --tags
```

GitHub Actions builds all three platform installers and publishes them to GitHub Releases automatically.

---

## Project Structure

```
ai-developer/
  electron/
    main.js          Window, backend fork, IPC, menu, tray, updater
    preload.js       Context bridge (window.electron API)
    splash.js        Startup loading screen
  frontend/
    src/
      main.jsx                  Entry — shows Onboarding on first run
      App.jsx                   IDE shell with Electron menu integration
      components/
        Onboarding.jsx          First-run API key setup (4 steps)
        AIPanel.jsx             Prompt, model selector, live agent steps
        EditorArea.jsx          Monaco editor, multi-tab, diff view
        FileExplorer.jsx        File tree, create/delete, right-click menu
        Terminal.jsx            Output / Problems / Debug tabs
        SettingsModal.jsx       12 LLM providers, routing, agent toggles
        ProjectModal.jsx        Save / load / export projects
      hooks/useTaskRunner.js    WebSocket agent runner
      lib/
        electron.js             Electron bridge (port, save dialog, menus)
        projects.js             localStorage project persistence
      store/index.js            Zustand — full IDE state
      styles.css                Dark IDE theme (631 lines)
  backend/
    server.js                   Express + WebSocket (forked by Electron)
    agents/                     9 agent files (PM → Docs)
    llm/                        12 provider implementations
    orchestrator/loop.js        Agent pipeline coordinator
  assets/
    icon.svg                    Source icon — edit for custom branding
    entitlements.mac.plist      macOS notarization
  scripts/generate-icons.sh     SVG → icns/ico/png converter
  .github/workflows/build.yml   Auto-build all platforms on tag push
  setup.sh                      One-command first-time setup
  dev.sh                        Development mode launcher
  package.json                  Electron + electron-builder config
```

---

## Keyboard Shortcuts

| Keys | Action |
|------|--------|
| Ctrl/Cmd+Return | Run Agent |
| Ctrl/Cmd+. | Stop Agent |
| Ctrl/Cmd+B | Toggle Explorer |
| Ctrl/Cmd+J | Toggle Terminal |
| Ctrl/Cmd+P | Projects |
| Ctrl/Cmd+S | Save Project |
| Ctrl/Cmd+E | Export Files |
| Ctrl/Cmd+, | Settings |

---

## Supported Models

Groq, OpenRouter, Together AI, Ollama (local), OpenAI, Gemini, Claude, Mistral, Cohere, DeepSeek, Sarvam AI (India), Krutrim AI (India). All configured in Settings. API keys stored only in localStorage.
