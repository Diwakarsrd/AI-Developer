import { useRef, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { useStore } from "../store";

function getExt(path) {
  const p = path.split("."); return p.length > 1 ? p.pop().toLowerCase() : "";
}

function getLang(path) {
  const ext = getExt(path);
  const map = {
    js:"javascript", jsx:"javascript", ts:"typescript", tsx:"typescript",
    py:"python", json:"json", md:"markdown", yml:"yaml", yaml:"yaml",
    css:"css", html:"html", sh:"shell", sql:"sql", go:"go", rs:"rust",
  };
  return map[ext] || "plaintext";
}

function getTabIcon(path) {
  const ext = getExt(path);
  const icons = { js:"JS", jsx:"JSX", ts:"TS", tsx:"TSX", py:"PY", json:"{ }", md:"MD", css:"CSS", html:"HTML", yml:"YML", sh:"SH" };
  return icons[ext] || ext.toUpperCase() || "F";
}

/* Minimal diff renderer - no dependencies */
function DiffView({ diffFile, onClose }) {
  if (!diffFile) return null;
  const oldLines = (diffFile.old || "").split("\n");
  const newLines = (diffFile.new || "").split("\n");

  const added   = newLines.filter(l => !oldLines.includes(l)).length;
  const removed = oldLines.filter(l => !newLines.includes(l)).length;

  // Simple LCS-based diff
  const lines = [];
  const maxLen = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLen; i++) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n) {
      lines.push({ type: "ctx", text: o || "", ln: i + 1 });
    } else {
      if (o !== undefined) lines.push({ type: "rem", text: o, ln: i + 1 });
      if (n !== undefined) lines.push({ type: "add", text: n, ln: i + 1 });
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="diff-header">
        <span className="diff-file">{diffFile.path}</span>
        <span className="diff-stat add">+{added}</span>
        <span className="diff-stat rem">-{removed}</span>
        <button
          onClick={onClose}
          style={{ marginLeft: "auto", background: "none", border: "none", color: "var(--t3)", cursor: "pointer", fontSize: "12px" }}
        >
          Close diff ✕
        </button>
      </div>
      <div className="diff-view">
        {lines.map((line, i) => (
          <div key={i} className={`diff-line ${line.type}`}>
            <span className="diff-ln">{line.ln}</span>
            <span className="diff-code">{line.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EditorArea() {
  const {
    files, openTabs, activeFile, openFile, closeTab,
    updateFileContent, showDiff, diffFile, closeDiff,
  } = useStore();
  const editorRef = useRef(null);

  const handleEditorMount = useCallback((editor) => {
    editorRef.current = editor;
    editor.updateOptions({
      fontSize: 13.5,
      lineHeight: 22,
      fontFamily: "'Geist Mono', 'Fira Code', monospace",
      fontLigatures: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      renderWhitespace: "none",
      wordWrap: "on",
      cursorBlinking: "smooth",
      smoothScrolling: true,
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
      padding: { top: 12, bottom: 12 },
      lineDecorationsWidth: 0,
      glyphMargin: false,
    });
  }, []);

  const handleEditorChange = useCallback((value) => {
    if (activeFile) updateFileContent(activeFile, value || "");
  }, [activeFile, updateFileContent]);

  const content  = activeFile ? (files[activeFile] ?? "") : "";
  const language = activeFile ? getLang(activeFile) : "plaintext";

  if (showDiff && diffFile) {
    return (
      <div className="editor-area">
        <TabBar openTabs={openTabs} activeFile={activeFile} openFile={openFile} closeTab={closeTab} files={files} />
        <DiffView diffFile={diffFile} onClose={closeDiff} />
      </div>
    );
  }

  return (
    <div className="editor-area">
      <TabBar openTabs={openTabs} activeFile={activeFile} openFile={openFile} closeTab={closeTab} files={files} />

      {activeFile ? (
        <div className="monaco-wrap">
          <Editor
            language={language}
            value={content}
            onChange={handleEditorChange}
            onMount={handleEditorMount}
            theme="vs-dark"
            options={{ automaticLayout: true }}
          />
        </div>
      ) : (
        <div className="editor-welcome">
          <div className="welcome-icon">⌨</div>
          <div className="welcome-title">AI Developer Platform</div>
          <div className="welcome-sub">
            Type a goal in the AI panel on the right and click Run.<br />
            The agent pipeline will generate your entire project here.
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap", justifyContent: "center" }}>
            {["Build a REST API", "React dashboard", "CLI tool", "Chat server"].map(s => (
              <button
                key={s}
                onClick={() => useStore.getState().setGoal(s)}
                style={{
                  background: "var(--bg-3)", border: "1px solid var(--b2)", borderRadius: "var(--r)",
                  color: "var(--t2)", cursor: "pointer", fontFamily: "var(--mono)", fontSize: "11px",
                  padding: "5px 12px", transition: "all .12s",
                }}
                onMouseEnter={e => { e.target.style.borderColor="var(--blue)"; e.target.style.color="var(--blue)"; }}
                onMouseLeave={e => { e.target.style.borderColor="var(--b2)"; e.target.style.color="var(--t2)"; }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TabBar({ openTabs, activeFile, openFile, closeTab, files }) {
  return (
    <div className="tab-bar">
      {openTabs.map(path => {
        const name = path.split("/").pop();
        const ext  = getExt(path);
        const icon = getTabIcon(path);
        const isActive = activeFile === path;
        return (
          <button
            key={path}
            className={`editor-tab ${isActive ? "active" : ""}`}
            onClick={() => openFile(path)}
            title={path}
          >
            <span style={{
              fontSize: "9px", fontWeight: 600, padding: "1px 4px", borderRadius: "3px",
              background: isActive ? "var(--blue-d)" : "var(--bg-5)",
              color: isActive ? "var(--blue)" : "var(--t4)",
              fontFamily: "var(--mono)",
            }}>
              {icon}
            </span>
            {name}
            <span
              className="tab-close"
              onClick={e => { e.stopPropagation(); closeTab(path); }}
              title="Close"
            >
              ✕
            </span>
          </button>
        );
      })}
    </div>
  );
}
