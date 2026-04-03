import { useState, useRef, useEffect } from "react";
import { useStore } from "../store";

function getExt(path) {
  const p = path.split("."); return p.length > 1 ? p.pop().toLowerCase() : "";
}

function buildTree(paths) {
  const tree = {};
  for (const p of paths) {
    const parts = p.split("/");
    const dir = parts.length > 1 ? parts.slice(0, -1).join("/") : "";
    if (!tree[dir]) tree[dir] = [];
    tree[dir].push(p);
  }
  return tree;
}

export function FileExplorer() {
  const { files, activeFile, openFile, deleteFile, showLeftPanel } = useStore();
  const [ctx, setCtx] = useState(null); // {x,y,path}
  const [newFileName, setNewFileName] = useState("");
  const [creating, setCreating] = useState(false);
  const inputRef = useRef(null);
  const paths = Object.keys(files).sort();
  const tree = buildTree(paths);

  useEffect(() => {
    if (creating && inputRef.current) inputRef.current.focus();
  }, [creating]);

  useEffect(() => {
    const close = () => setCtx(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  if (!showLeftPanel) return null;

  const handleRightClick = (e, path) => {
    e.preventDefault();
    setCtx({ x: e.clientX, y: e.clientY, path });
  };

  const handleCreate = () => {
    if (!newFileName.trim()) { setCreating(false); return; }
    useStore.getState().addFile(newFileName.trim(), "");
    openFile(newFileName.trim());
    setNewFileName("");
    setCreating(false);
  };

  const dirs = Object.keys(tree).sort((a, b) => {
    if (a === "") return -1;
    if (b === "") return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="left-panel">
      <div className="panel-header">
        <span className="panel-title">Explorer</span>
        <button className="panel-action" title="New file" onClick={() => setCreating(true)}>+</button>
      </div>

      {creating && (
        <div style={{ padding: "4px 12px" }}>
          <input
            ref={inputRef}
            value={newFileName}
            onChange={e => setNewFileName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") handleCreate();
              if (e.key === "Escape") setCreating(false);
            }}
            onBlur={handleCreate}
            placeholder="filename.js"
            style={{
              width: "100%", background: "var(--bg-0)", border: "1px solid var(--blue)",
              borderRadius: "var(--r)", color: "var(--t1)", fontFamily: "var(--mono)",
              fontSize: "12px", padding: "4px 8px", outline: "none",
            }}
          />
        </div>
      )}

      <div className="file-tree">
        {paths.length === 0 && !creating && (
          <div className="ft-empty">
            No files yet.<br />Run an agent to generate a project.
          </div>
        )}

        {dirs.map(dir => (
          <div key={dir}>
            {dir !== "" && (
              <div className="ft-dir">
                <span className="ft-dir-arrow">▸</span>
                <span>{dir}</span>
              </div>
            )}
            {tree[dir].map(path => {
              const ext = getExt(path);
              const name = path.split("/").pop();
              return (
                <button
                  key={path}
                  className={`ft-file ${activeFile === path ? "active" : ""}`}
                  onClick={() => openFile(path)}
                  onContextMenu={e => handleRightClick(e, path)}
                  style={{ paddingLeft: dir !== "" ? "28px" : "14px" }}
                >
                  <span className={`ft-ext ${ext}`}>{ext || "file"}</span>
                  <span className="ft-fname">{name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Context menu */}
      {ctx && (
        <div style={{
          position: "fixed", left: ctx.x, top: ctx.y, zIndex: 9999,
          background: "var(--bg-4)", border: "1px solid var(--b3)",
          borderRadius: "var(--r2)", padding: "4px",
          boxShadow: "0 8px 24px rgba(0,0,0,.6)", minWidth: "140px",
        }}
          onClick={e => e.stopPropagation()}
        >
          {[
            { label: "Open", action: () => { openFile(ctx.path); setCtx(null); } },
            { label: "Copy path", action: () => { navigator.clipboard.writeText(ctx.path); setCtx(null); } },
            { label: "Delete", action: () => { deleteFile(ctx.path); setCtx(null); }, danger: true },
          ].map(item => (
            <button
              key={item.label}
              onClick={item.action}
              style={{
                width: "100%", background: "none", border: "none", borderRadius: "4px",
                color: item.danger ? "var(--red)" : "var(--t2)", cursor: "pointer",
                fontFamily: "var(--mono)", fontSize: "12px", padding: "6px 10px",
                textAlign: "left", transition: "all .1s",
              }}
              onMouseEnter={e => e.target.style.background = "var(--bg-5)"}
              onMouseLeave={e => e.target.style.background = "none"}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
