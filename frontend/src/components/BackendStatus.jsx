import { useState, useEffect, useCallback } from "react";
import { getBackendUrl } from "../lib/electron";

// Polls the backend health endpoint and shows a reconnect overlay if it's down.
// Renders nothing when backend is healthy.
export function BackendStatus() {
  const [status, setStatus]   = useState("checking"); // checking | ok | down
  const [attempt, setAttempt] = useState(0);

  const check = useCallback(async () => {
    setStatus("checking");
    try {
      const url = await getBackendUrl();
      const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) { setStatus("ok"); return; }
    } catch {}
    setStatus("down");
  }, []);

  // Check on mount, then every 8 seconds
  useEffect(() => {
    check();
    const id = setInterval(check, 8000);
    return () => clearInterval(id);
  }, []);

  // After a manual retry, recheck
  useEffect(() => {
    if (attempt > 0) check();
  }, [attempt]);

  // Don't render anything when ok or still checking first time
  if (status === "ok") return null;
  if (status === "checking" && attempt === 0) return null;

  return (
    <div style={{
      position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 9000, display: "flex", alignItems: "center", gap: 12,
      background: "#1c1c21", border: "1px solid rgba(245,158,11,.35)",
      borderRadius: 10, padding: "10px 16px",
      boxShadow: "0 8px 32px rgba(0,0,0,.6)",
      fontFamily: "'Geist Mono', monospace", fontSize: 12, color: "#f4f4f8",
      animation: "slideUp .25s ease",
    }}>
      <style>{`@keyframes slideUp{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}`}</style>

      <div style={{
        width: 8, height: 8, borderRadius: "50%",
        background: status === "checking" ? "#f59e0b" : "#ef4444",
        animation: status === "checking" ? "pulse 1s ease-in-out infinite" : "none",
        flexShrink: 0,
      }} />

      <span style={{ color: "#8888a8" }}>
        {status === "checking" ? "Connecting to backend..." : "Backend unreachable"}
      </span>

      {status === "down" && (
        <button
          onClick={() => setAttempt(a => a + 1)}
          style={{
            background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.35)",
            borderRadius: 6, color: "#f59e0b", cursor: "pointer",
            fontFamily: "'Geist Mono', monospace", fontSize: 11,
            letterSpacing: ".04em", padding: "4px 10px", textTransform: "uppercase",
            transition: "all .15s",
          }}
          onMouseEnter={e => e.target.style.background = "rgba(245,158,11,.25)"}
          onMouseLeave={e => e.target.style.background = "rgba(245,158,11,.15)"}
        >
          Retry
        </button>
      )}

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
      `}</style>
    </div>
  );
}
