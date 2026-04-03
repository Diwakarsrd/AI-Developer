import { useRef, useEffect, useState } from "react";
import { useStore } from "../store";

const TYPE_COLOR = {
  error:   "var(--red)",
  warn:    "var(--amber)",
  success: "var(--green)",
  phase:   "var(--blue)",
  cmd:     "var(--fg)",
  info:    "var(--fg2)",
};

const TYPE_PREFIX = {
  error:   "✗ ",
  warn:    "⚠ ",
  success: "✓ ",
  phase:   "▶ ",
  cmd:     "$ ",
  info:    "  ",
};

function fmtTime(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}:${String(d.getSeconds()).padStart(2,"0")}`;
}

export function Terminal() {
  const { terminalLines, clearTerminal, showTerminal, toggleTerminal,
          status, healAttempts, securityReport } = useStore();
  const [tab,   setTab]   = useState("output");
  const [tsOn,  setTsOn]  = useState(false);
  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const [pinned, setPinned] = useState(true);

  // Auto-scroll only if pinned
  useEffect(() => {
    if (pinned) bottomRef.current?.scrollIntoView({ behavior:"smooth" });
  }, [terminalLines, pinned]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setPinned(atBottom);
  };

  if (!showTerminal) return (
    <div
      style={{
        height:28, borderTop:"1px solid var(--border)",
        display:"flex", alignItems:"center", padding:"0 14px",
        cursor:"pointer", userSelect:"none",
      }}
      onClick={toggleTerminal}
    >
      <span style={{ fontSize:11, color:"var(--fg3)", fontFamily:"var(--mono)" }}>
        Terminal {terminalLines.length > 0 ? `(${terminalLines.length} lines)` : ""}
      </span>
    </div>
  );

  // Filter lines by tab
  const problems = terminalLines.filter(l => l.type === "error" || l.type === "warn");
  const output   = terminalLines;

  const displayLines = tab === "problems" ? problems : output;

  return (
    <div style={{
      height:220, borderTop:"1px solid var(--border)",
      display:"flex", flexDirection:"column", flexShrink:0,
    }}>
      {/* Tab bar */}
      <div style={{
        display:"flex", alignItems:"center",
        borderBottom:"1px solid var(--border)",
        background:"var(--bg)", flexShrink:0,
      }}>
        {[
          { id:"output",   label:"Output",   count:null },
          { id:"problems", label:"Problems", count:problems.length || null },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding:"5px 14px", border:"none", cursor:"pointer",
              fontFamily:"var(--mono)", fontSize:11, fontWeight:500,
              letterSpacing:".04em", textTransform:"uppercase",
              background: tab===t.id ? "var(--bg2)" : "transparent",
              color:      tab===t.id ? "var(--fg)"  : "var(--fg3)",
              borderBottom: tab===t.id ? "2px solid var(--blue)" : "2px solid transparent",
              display:"flex", alignItems:"center", gap:5,
            }}
          >
            {t.label}
            {t.count > 0 && (
              <span style={{
                fontSize:9, background:"var(--red)", color:"#fff",
                borderRadius:8, padding:"1px 5px", lineHeight:1.6,
              }}>{t.count}</span>
            )}
          </button>
        ))}

        {/* Status indicator */}
        {status === "running" && healAttempts > 0 && (
          <div style={{
            marginLeft:8, fontSize:10, color:"var(--amber)",
            fontFamily:"var(--mono)", display:"flex", alignItems:"center", gap:4,
          }}>
            <span style={{
              display:"inline-block", width:6, height:6, borderRadius:"50%",
              background:"var(--amber)", animation:"pulse 1s ease-in-out infinite",
            }} />
            self-healing · attempt {healAttempts}
          </div>
        )}

        {/* Right actions */}
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:2, padding:"0 6px" }}>
          <button
            onClick={() => setTsOn(x => !x)}
            style={{
              background: tsOn ? "rgba(59,130,246,.15)" : "transparent",
              border:"1px solid", borderColor: tsOn ? "rgba(59,130,246,.3)" : "var(--border)",
              borderRadius:4, color: tsOn ? "var(--blue)" : "var(--fg3)",
              cursor:"pointer", fontSize:10, padding:"2px 7px", fontFamily:"var(--mono)",
            }}
          >ts</button>
          <button
            onClick={clearTerminal}
            style={{
              background:"transparent", border:"1px solid var(--border)",
              borderRadius:4, color:"var(--fg3)", cursor:"pointer",
              fontSize:10, padding:"2px 7px", fontFamily:"var(--mono)",
            }}
          >clear</button>
          <button
            onClick={toggleTerminal}
            style={{
              background:"transparent", border:"1px solid var(--border)",
              borderRadius:4, color:"var(--fg3)", cursor:"pointer",
              fontSize:13, padding:"2px 7px",
            }}
          >╱</button>
        </div>
      </div>

      {/* Lines */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{
          flex:1, overflowY:"auto", padding:"6px 12px",
          fontFamily:"var(--mono)", fontSize:12, lineHeight:1.8,
        }}
      >
        {displayLines.length === 0 && (
          <div style={{ color:"var(--fg3)", fontSize:11, paddingTop:4 }}>
            {tab === "problems" ? "No errors or warnings." : "Waiting for agent output..."}
          </div>
        )}

        {displayLines.map(line => (
          <div
            key={line.id}
            style={{
              display:"flex", gap:8, alignItems:"flex-start",
              color: TYPE_COLOR[line.type] || "var(--fg2)",
            }}
          >
            {tsOn && (
              <span style={{ color:"var(--fg3)", flexShrink:0, fontSize:10, paddingTop:2 }}>
                {fmtTime(line.ts)}
              </span>
            )}
            <span style={{ whiteSpace:"pre-wrap", wordBreak:"break-all" }}>
              {TYPE_PREFIX[line.type] || "  "}{line.text}
            </span>
          </div>
        ))}

        {/* Security report inline */}
        {securityReport && tab === "output" && (
          <div style={{
            marginTop:8, padding:"8px 10px",
            background:"rgba(59,130,246,.05)", border:"1px solid rgba(59,130,246,.2)",
            borderRadius:6,
          }}>
            <div style={{ fontSize:11, color:"var(--blue)", marginBottom:4, fontWeight:600 }}>
              Security Score: {securityReport.securityScore}/100
            </div>
            {(securityReport.findings || []).slice(0,4).map((f,i) => (
              <div key={i} style={{
                fontSize:11, color: f.severity==="critical"?"var(--red)":f.severity==="high"?"var(--amber)":"var(--fg3)",
                paddingLeft:8,
              }}>
                {f.severity?.toUpperCase()} · {f.description}
              </div>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Scroll-to-bottom button */}
      {!pinned && (
        <button
          onClick={() => { setPinned(true); bottomRef.current?.scrollIntoView({behavior:"smooth"}); }}
          style={{
            position:"absolute", bottom:10, right:14,
            background:"var(--bg2)", border:"1px solid var(--border)",
            borderRadius:20, color:"var(--fg3)", cursor:"pointer",
            fontSize:11, padding:"3px 10px", fontFamily:"var(--mono)",
          }}
        >
          ↓ latest
        </button>
      )}
    </div>
  );
}
