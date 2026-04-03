import { Component } from "react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error("[ErrorBoundary]", error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;

    const msg   = this.state.error?.message || String(this.state.error);
    const stack = this.state.errorInfo?.componentStack || "";

    return (
      <div style={{
        position: "fixed", inset: 0,
        background: "#0d0d0f",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: 40, fontFamily: "'Geist Mono', monospace",
        color: "#f4f4f8",
      }}>
        <div style={{
          maxWidth: 560, width: "100%",
          background: "#111114", border: "1px solid rgba(239,68,68,.25)",
          borderRadius: 12, padding: "28px 32px",
        }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginBottom: 20,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              background: "rgba(239,68,68,.12)", border: "1px solid rgba(239,68,68,.35)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#ef4444", fontSize: 18, flexShrink: 0,
            }}>!</div>
            <div>
              <div style={{ fontFamily: "'Geist', sans-serif", fontSize: 16, fontWeight: 700, color: "#f4f4f8", letterSpacing: "-.01em" }}>
                Something went wrong
              </div>
              <div style={{ fontSize: 12, color: "#4a4a64", marginTop: 2 }}>
                The app hit an unexpected error
              </div>
            </div>
          </div>

          <div style={{
            background: "#0d0d0f", borderRadius: 8, padding: "12px 14px",
            marginBottom: 20, fontFamily: "monospace", fontSize: 12,
            color: "#ef4444", lineHeight: 1.6, wordBreak: "break-word",
          }}>
            {msg}
          </div>

          {stack && (
            <details style={{ marginBottom: 20 }}>
              <summary style={{ fontSize: 12, color: "#4a4a64", cursor: "pointer", marginBottom: 8 }}>
                Component stack
              </summary>
              <pre style={{
                fontSize: 10, color: "#4a4a64", overflow: "auto",
                maxHeight: 160, lineHeight: 1.6, margin: 0,
              }}>
                {stack}
              </pre>
            </details>
          )}

          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => this.setState({ error: null, errorInfo: null })}
              style={{
                flex: 1, background: "#3b82f6", border: "none", borderRadius: 8,
                color: "#fff", cursor: "pointer", fontFamily: "'Geist', sans-serif",
                fontSize: 13, fontWeight: 600, padding: "10px 0",
                transition: "filter .15s",
              }}
              onMouseEnter={e => e.target.style.filter = "brightness(1.1)"}
              onMouseLeave={e => e.target.style.filter = "none"}
            >
              Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                flex: 1, background: "transparent",
                border: "1px solid rgba(255,255,255,.1)", borderRadius: 8,
                color: "#8888a8", cursor: "pointer", fontFamily: "'Geist', sans-serif",
                fontSize: 13, padding: "10px 0", transition: "all .15s",
              }}
              onMouseEnter={e => { e.target.style.borderColor = "rgba(255,255,255,.2)"; e.target.style.color = "#f4f4f8"; }}
              onMouseLeave={e => { e.target.style.borderColor = "rgba(255,255,255,.1)"; e.target.style.color = "#8888a8"; }}
            >
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
