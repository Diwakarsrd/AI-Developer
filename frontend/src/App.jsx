import { useEffect, useState } from "react";
import { FileExplorer }   from "./components/FileExplorer";
import { EditorArea }     from "./components/EditorArea";
import { AIPanel }        from "./components/AIPanel";
import { Terminal }       from "./components/Terminal";
import { SettingsModal }  from "./components/SettingsModal";
import { ProjectModal }   from "./components/ProjectModal";
import { KeyboardHelp }   from "./components/KeyboardHelp";
import { useStore }       from "./store";
import { onMenuEvent, saveFileNative, isElectron } from "./lib/electron";
import "./styles.css";

export default function App() {
  const {
    status, completionData, setCompletionData,
    toggleLeftPanel, toggleRightPanel, toggleTerminal,
    showLeftPanel, showRightPanel,
    setShowSettings, files, projectName, goal,
    reset, setGoal,
  } = useStore();

  const [showProjects, setShowProjects] = useState(false);
  const [showHelp,     setShowHelp]     = useState(false);

  const fileCount   = Object.keys(files).length;
  const displayName = projectName || (goal ? goal.slice(0, 26) + "…" : "untitled");

  // ── Export all files ────────────────────────────────────────────────────────
  const exportAll = async () => {
    const allFiles = useStore.getState().files;
    if (!Object.keys(allFiles).length) return;
    const script = [
      "#!/bin/bash", "set -e",
      ...Object.entries(allFiles).flatMap(([p, c]) => {
        const dir = p.split("/").slice(0, -1).join("/");
        return [
          dir ? `mkdir -p '${dir}'` : "",
          `cat > '${p}' << 'ENDOFFILE'\n${c}\nENDOFFILE`,
          "",
        ].filter(Boolean);
      }),
    ].join("\n");
    await saveFileNative(`${displayName.replace(/[^a-z0-9]/gi, "-")}-setup.sh`, script);
  };

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      // ? key — show keyboard help
      if (e.key === "?" && !e.metaKey && !e.ctrlKey) {
        const tag = document.activeElement?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          setShowHelp(h => !h); return;
        }
      }
      if (e.key === "Escape") {
        setShowHelp(false); return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key === "b") { e.preventDefault(); toggleLeftPanel(); }
      if (e.key === "j") { e.preventDefault(); toggleTerminal(); }
      if (e.key === ",") { e.preventDefault(); setShowSettings(true); }
      if (e.key === "p") { e.preventDefault(); setShowProjects(true); }
      if (e.key === "e") { e.preventDefault(); exportAll(); }
      if (e.key === "Enter") { e.preventDefault(); document.dispatchEvent(new CustomEvent("ai:run")); }
      if (e.key === ".") { e.preventDefault(); document.dispatchEvent(new CustomEvent("ai:stop")); }
      if (e.shiftKey && e.key === "N") { e.preventDefault(); reset(); setGoal(""); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [files, displayName]);

  // ── Electron native menu events ─────────────────────────────────────────────
  useEffect(() => {
    const cleanup = onMenuEvent((evt) => {
      switch (evt) {
        case "menu:run":             document.dispatchEvent(new CustomEvent("ai:run")); break;
        case "menu:stop":            document.dispatchEvent(new CustomEvent("ai:stop")); break;
        case "menu:settings":        setShowSettings(true); break;
        case "menu:toggle-left":     toggleLeftPanel(); break;
        case "menu:toggle-right":    toggleRightPanel(); break;
        case "menu:toggle-terminal": toggleTerminal(); break;
        case "menu:new-project":     reset(); setGoal(""); break;
        case "menu:open-projects":   setShowProjects(true); break;
        case "menu:save-project":    setShowProjects(true); break;
        case "menu:export":          exportAll(); break;
      }
    });
    return cleanup;
  }, [files, displayName]);

  return (
    <>
      {/* ── TITLEBAR ── */}
      <div className="titlebar">
        <div className="titlebar-dots">
          <span className="dot r" />
          <span className="dot y" />
          <span className="dot g" />
        </div>

        <div className="titlebar-logo">
          <div className="logo-mark">AI</div>
          <span className="logo-name">AI Developer</span>
          <span className="logo-version">v2</span>
        </div>

        <button
          className="titlebar-project"
          onClick={() => setShowProjects(true)}
          title="Projects (Ctrl+P)"
        >
          ◫ {displayName}
        </button>

        <div className="titlebar-actions">
          <span className={`status-dot ${status}`} title={`Status: ${status}`} />
          <button className="tb-btn" onClick={toggleLeftPanel}  title="Ctrl+B">{showLeftPanel  ? "⊟ Files" : "⊞ Files"}</button>
          <button className="tb-btn" onClick={toggleRightPanel} title="Ctrl+Shift+A">{showRightPanel ? "⊟ AI" : "⊞ AI"}</button>
          <button className="tb-btn" onClick={toggleTerminal}   title="Ctrl+J">Terminal</button>
          {fileCount > 0 && (
            <button className="tb-btn" onClick={exportAll} title="Ctrl+E">
              ↓ Export ({fileCount})
            </button>
          )}
          <button className="tb-btn" onClick={() => setShowHelp(true)} title="?">?</button>
          <button className="tb-btn accent" onClick={() => setShowSettings(true)} title="Ctrl+,">
            ⚙ Settings
          </button>
        </div>
      </div>

      {/* ── IDE SHELL ── */}
      <div className="ide-shell">
        {/* Activity bar */}
        <div className="activity-bar">
          <div className={`ab-icon ${showLeftPanel ? "active" : ""}`}  title="Explorer (Ctrl+B)"      onClick={toggleLeftPanel}>◫</div>
          <div className="ab-icon"                                       title="Projects (Ctrl+P)"      onClick={() => setShowProjects(true)}>⊞</div>
          <div className="ab-sep" />
          <div className={`ab-icon ${showRightPanel ? "active" : ""}`} title="AI Panel"               onClick={toggleRightPanel}>◈</div>
          <div className="ab-icon" title="Shortcuts (?)"                                               onClick={() => setShowHelp(true)}>?</div>
          <div className="ab-icon ab-bottom" title="Settings (Ctrl+,)"                                 onClick={() => setShowSettings(true)}>⚙</div>
        </div>

        <FileExplorer />

        <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0, overflow:"hidden" }}>
          {/* Editor + AI panel */}
          <div style={{ flex:1, display:"flex", minHeight:0, overflow:"hidden", position:"relative" }}>
            <EditorArea />
            <AIPanel />

            {/* Completion toast */}
            {completionData && status === "complete" && (
              <div className="completion-banner">
                <button className="cb-close" onClick={() => setCompletionData(null)}>✕</button>
                <div className="cb-title">Build complete</div>
                <div className="cb-sub">
                  {completionData.fileCount} files · {completionData.elapsed}s
                </div>
                {completionData.runCommand && (
                  <div className="cb-run">{completionData.runCommand}</div>
                )}
                <div style={{ display:"flex", gap:6, marginTop:8 }}>
                  <button
                    onClick={() => setShowProjects(true)}
                    style={{ background:"rgba(59,130,246,.15)", border:"1px solid rgba(59,130,246,.3)", borderRadius:5, color:"#60a5fa", cursor:"pointer", fontFamily:"var(--mono)", fontSize:10, letterSpacing:".04em", padding:"3px 9px", textTransform:"uppercase" }}
                  >
                    Save Project
                  </button>
                  <button
                    onClick={exportAll}
                    style={{ background:"rgba(34,197,94,.1)", border:"1px solid rgba(34,197,94,.3)", borderRadius:5, color:"#4ade80", cursor:"pointer", fontFamily:"var(--mono)", fontSize:10, letterSpacing:".04em", padding:"3px 9px", textTransform:"uppercase" }}
                  >
                    ↓ Export
                  </button>
                </div>
              </div>
            )}
          </div>

          <Terminal />
        </div>
      </div>

      {/* Modals */}
      <SettingsModal />
      {showProjects && <ProjectModal  onClose={() => setShowProjects(false)} />}
      {showHelp     && <KeyboardHelp  onClose={() => setShowHelp(false)} />}
    </>
  );
}
