const SHORTCUTS = [
  { section: "Agent" },
  { key: "Ctrl / Cmd + Enter", label: "Run Agent" },
  { key: "Ctrl / Cmd + .",     label: "Stop Agent" },

  { section: "View" },
  { key: "Ctrl / Cmd + B",     label: "Toggle File Explorer" },
  { key: "Ctrl / Cmd + J",     label: "Toggle Terminal" },
  { key: "Ctrl / Cmd + Shift + A", label: "Toggle AI Panel" },

  { section: "Project" },
  { key: "Ctrl / Cmd + P",     label: "Open Projects" },
  { key: "Ctrl / Cmd + S",     label: "Save Project" },
  { key: "Ctrl / Cmd + E",     label: "Export Files" },
  { key: "Ctrl / Cmd + Shift + N", label: "New Project" },

  { section: "App" },
  { key: "Ctrl / Cmd + ,",     label: "Settings" },
  { key: "?",                   label: "This help panel" },
  { key: "Escape",              label: "Close modal" },
];

export function KeyboardHelp({ onClose }) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,.72)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
        animation: "fadeIn .12s ease",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#111114", border: "1px solid rgba(255,255,255,.12)",
          borderRadius: 12, padding: "24px 28px", width: 420, maxWidth: "95vw",
          fontFamily: "'Geist Mono', monospace",
          animation: "modalUp .18s cubic-bezier(.34,1.56,.64,1)",
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <span style={{ fontFamily: "'Geist', sans-serif", fontSize: 15, fontWeight: 700, color: "#f4f4f8" }}>
            Keyboard Shortcuts
          </span>
          <button
            onClick={onClose}
            style={{ background: "#2a2a32", border: "1px solid rgba(255,255,255,.1)", borderRadius: 5, color: "#8888a8", cursor: "pointer", fontSize: 11, padding: "3px 8px" }}
          >
            Esc
          </button>
        </div>

        {SHORTCUTS.map((item, i) => {
          if (item.section) {
            return (
              <div key={i} style={{
                fontSize: 10, fontWeight: 500, letterSpacing: ".1em",
                textTransform: "uppercase", color: "#4a4a64",
                padding: "12px 0 6px", borderTop: i > 0 ? "1px solid rgba(255,255,255,.05)" : "none",
              }}>
                {item.section}
              </div>
            );
          }
          return (
            <div key={i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "6px 0",
            }}>
              <span style={{ fontSize: 12, color: "#9090b0" }}>{item.label}</span>
              <kbd style={{
                background: "#1c1c21", border: "1px solid rgba(255,255,255,.1)",
                borderRadius: 5, color: "#f4f4f8", fontSize: 11,
                padding: "3px 8px", fontFamily: "'Geist Mono', monospace",
                letterSpacing: ".02em", whiteSpace: "nowrap",
              }}>
                {item.key}
              </kbd>
            </div>
          );
        })}

        <style>{`
          @keyframes fadeIn{from{opacity:0}to{opacity:1}}
          @keyframes modalUp{from{opacity:0;transform:scale(.96) translateY(6px)}to{opacity:1;transform:scale(1) translateY(0)}}
        `}</style>
      </div>
    </div>
  );
}
