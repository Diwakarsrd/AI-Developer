import { useState } from "react";
import { useStore } from "../store";

const PROVIDERS = [
  { id:"ollama",     name:"Ollama",       badge:"Free · Local",    url:"https://ollama.ai",              noKey:true },
  { id:"groq",       name:"Groq",         badge:"Free tier",       url:"https://console.groq.com/keys",  ph:"gsk_..." },
  { id:"openrouter", name:"OpenRouter",   badge:"Free models",     url:"https://openrouter.ai/keys",     ph:"sk-or-..." },
  { id:"together",   name:"Together AI",  badge:"Free credits",    url:"https://api.together.ai/keys",   ph:"..." },
  { id:"openai",     name:"OpenAI",       badge:"",                url:"https://platform.openai.com/api-keys", ph:"sk-..." },
  { id:"gemini",     name:"Gemini",       badge:"",                url:"https://aistudio.google.com/app/apikey", ph:"AIza..." },
  { id:"claude",     name:"Claude",       badge:"",                url:"https://console.anthropic.com/keys", ph:"sk-ant-..." },
  { id:"mistral",    name:"Mistral AI",   badge:"",                url:"https://console.mistral.ai/api-keys", ph:"..." },
  { id:"cohere",     name:"Cohere",       badge:"",                url:"https://dashboard.cohere.com/api-keys", ph:"..." },
  { id:"deepseek",   name:"DeepSeek",     badge:"Very cheap",      url:"https://platform.deepseek.com/api_keys", ph:"sk-..." },
  { id:"sarvam",     name:"Sarvam AI",    badge:"India 🇮🇳",        url:"https://www.sarvam.ai",           ph:"..." },
  { id:"krutrim",    name:"Krutrim AI",   badge:"India 🇮🇳",        url:"https://cloud.krutrim.com",       ph:"..." },
];

const AGENTS = [
  { id:"tester",   label:"Tester",   desc:"Writes unit and integration tests" },
  { id:"debugger", label:"Debugger", desc:"Self-healing execution loop" },
  { id:"reviewer", label:"Reviewer", desc:"Critic-generator quality loop" },
  { id:"security", label:"Security", desc:"Scans for vulnerabilities" },
  { id:"devops",   label:"DevOps",   desc:"Docker, CI/CD, deployment configs" },
  { id:"docs",     label:"Docs",     desc:"README, API docs, comments" },
];

const QUALITY = [
  { key:"useChainOfThought", label:"Chain of thought",  desc:"Agents reason step-by-step before acting" },
  { key:"useCriticLoop",     label:"Critic-generator",  desc:"Separate critic reviews and forces fixes" },
  { key:"useExecution",      label:"Real execution",    desc:"Actually runs code to find runtime errors" },
  { key:"useMemory",         label:"Memory",            desc:"Learns which models work best per task" },
];

export function SettingsModal() {
  const {
    showSettings, setShowSettings,
    config, updateConfig, setApiKey, setModelConfig, setRouting,
    toggleAgent, toggleFeature,
  } = useStore();

  const [section, setSection] = useState("providers");
  const [showKeys, setShowKeys] = useState({});

  if (!showSettings) return null;

  const sections = [
    { id:"providers", label:"API Keys" },
    { id:"quality",   label:"20x Quality" },
    { id:"agents",    label:"Agents" },
    { id:"routing",   label:"Routing" },
  ];

  return (
    <div
      style={{
        position:"fixed", inset:0, background:"rgba(0,0,0,.7)", zIndex:200,
        display:"flex", alignItems:"center", justifyContent:"center",
      }}
      onClick={() => setShowSettings(false)}
    >
      <div
        style={{
          background:"var(--bg)", border:"1px solid var(--border)",
          borderRadius:12, width:560, maxWidth:"95vw", maxHeight:"85vh",
          display:"flex", flexDirection:"column",
          overflow:"hidden",
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between",
          padding:"14px 18px", borderBottom:"1px solid var(--border)", flexShrink:0,
        }}>
          <span style={{ fontSize:15, fontWeight:600, color:"var(--fg)" }}>Settings</span>
          <button
            onClick={() => setShowSettings(false)}
            style={{
              background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:5,
              color:"var(--fg3)", cursor:"pointer", fontSize:11, padding:"3px 8px",
            }}
          >Esc</button>
        </div>

        {/* Section tabs */}
        <div style={{ display:"flex", borderBottom:"1px solid var(--border)", flexShrink:0 }}>
          {sections.map(s => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              style={{
                flex:1, padding:"9px 0", border:"none", cursor:"pointer",
                fontFamily:"var(--mono)", fontSize:11, fontWeight:500,
                letterSpacing:".04em", textTransform:"uppercase",
                background: section===s.id ? "var(--bg2)" : "transparent",
                color:      section===s.id ? "var(--fg)"  : "var(--fg3)",
                borderBottom: section===s.id ? "2px solid var(--blue)" : "2px solid transparent",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ overflowY:"auto", padding:"16px 18px", flex:1 }}>

          {/* ── PROVIDERS ── */}
          {section === "providers" && (
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {PROVIDERS.map(prov => {
                const key    = config.apiKeys?.[prov.id] || "";
                const isShow = showKeys[prov.id];
                const hasKey = prov.noKey || !!key;
                return (
                  <div
                    key={prov.id}
                    style={{
                      background:"var(--bg2)", border:"1px solid var(--border)",
                      borderRadius:8, padding:"10px 12px",
                    }}
                  >
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom: prov.noKey ? 0 : 8 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:"var(--fg)", flex:1 }}>{prov.name}</span>
                      {prov.badge && (
                        <span style={{
                          fontSize:10, padding:"2px 7px", borderRadius:20, fontFamily:"var(--mono)",
                          background: prov.badge.includes("India") ? "rgba(255,153,51,.1)"
                                    : prov.badge.includes("Free")  ? "rgba(34,197,94,.1)"
                                    : "rgba(59,130,246,.1)",
                          color: prov.badge.includes("India") ? "#ff9933"
                               : prov.badge.includes("Free")  ? "var(--green)"
                               : "var(--blue)",
                          border:`1px solid ${
                            prov.badge.includes("India") ? "rgba(255,153,51,.3)"
                          : prov.badge.includes("Free")  ? "rgba(34,197,94,.3)"
                          : "rgba(59,130,246,.3)"}`,
                        }}>{prov.badge}</span>
                      )}
                      <div style={{
                        width:7, height:7, borderRadius:"50%",
                        background: hasKey ? "var(--green)" : "var(--border)",
                      }} />
                    </div>

                    {!prov.noKey && (
                      <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                        <input
                          type={isShow ? "text" : "password"}
                          value={key}
                          onChange={e => setApiKey(prov.id, e.target.value)}
                          placeholder={prov.ph || "Paste API key..."}
                          style={{
                            flex:1, background:"var(--bg)", border:"1px solid var(--border)",
                            borderRadius:5, color:"var(--fg)", fontSize:12,
                            fontFamily:"var(--mono)", padding:"5px 9px",
                          }}
                        />
                        <button
                          onClick={() => setShowKeys(s => ({...s,[prov.id]:!s[prov.id]}))}
                          style={{
                            background:"var(--bg)", border:"1px solid var(--border)",
                            borderRadius:5, color:"var(--fg3)", cursor:"pointer",
                            fontSize:11, padding:"5px 8px",
                          }}
                        >{isShow ? "Hide" : "Show"}</button>
                        <a
                          href={prov.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            background:"rgba(59,130,246,.1)", border:"1px solid rgba(59,130,246,.25)",
                            borderRadius:5, color:"var(--blue)", fontSize:11,
                            padding:"5px 10px", textDecoration:"none", whiteSpace:"nowrap",
                          }}
                        >Get key →</a>
                      </div>
                    )}

                    {prov.noKey && (
                      <div style={{ fontSize:11, color:"var(--fg3)", fontFamily:"var(--mono)" }}>
                        No API key needed — runs on your machine.{" "}
                        <a href={prov.url} target="_blank" rel="noreferrer" style={{ color:"var(--blue)" }}>
                          Install Ollama →
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── 20x QUALITY ── */}
          {section === "quality" && (
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              <div style={{
                fontSize:12, color:"var(--fg2)", lineHeight:1.7,
                padding:"8px 12px", background:"rgba(59,130,246,.05)",
                border:"1px solid rgba(59,130,246,.15)", borderRadius:6, marginBottom:4,
              }}>
                These four systems are what make AI Developer 20x better than tools like Cursor.
                Disabling them speeds up generation at the cost of quality.
              </div>

              {QUALITY.map(({ key, label, desc }) => (
                <div
                  key={key}
                  style={{
                    background:"var(--bg2)", border:"1px solid var(--border)",
                    borderRadius:8, padding:"12px 14px",
                    display:"flex", alignItems:"center", gap:14,
                  }}
                >
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--fg)", marginBottom:2 }}>{label}</div>
                    <div style={{ fontSize:12, color:"var(--fg3)" }}>{desc}</div>
                  </div>
                  <div
                    onClick={() => toggleFeature(key)}
                    style={{
                      width:36, height:20, borderRadius:10, cursor:"pointer", flexShrink:0,
                      background: config[key] ? "var(--blue)" : "var(--border)",
                      position:"relative", transition:"background .2s",
                    }}
                  >
                    <div style={{
                      position:"absolute", top:3, transition:"left .2s",
                      left: config[key] ? 19 : 3,
                      width:14, height:14, borderRadius:"50%", background:"#fff",
                    }} />
                  </div>
                </div>
              ))}

              {/* Max heal attempts */}
              <div style={{
                background:"var(--bg2)", border:"1px solid var(--border)",
                borderRadius:8, padding:"12px 14px",
              }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--fg)" }}>Max self-heal attempts</div>
                    <div style={{ fontSize:12, color:"var(--fg3)", marginTop:2 }}>
                      How many times the execution loop retries before giving up
                    </div>
                  </div>
                  <span style={{ fontSize:18, fontWeight:600, color:"var(--fg)", minWidth:24, textAlign:"right" }}>
                    {config.maxHealAttempts || 5}
                  </span>
                </div>
                <input
                  type="range" min={1} max={10}
                  value={config.maxHealAttempts || 5}
                  onChange={e => updateConfig({ maxHealAttempts:parseInt(e.target.value) })}
                  style={{ width:"100%" }}
                />
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)" }}>
                  <span>1 (fast)</span><span>10 (thorough)</span>
                </div>
              </div>
            </div>
          )}

          {/* ── AGENTS ── */}
          {section === "agents" && (
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <div style={{ fontSize:12, color:"var(--fg3)", marginBottom:4, lineHeight:1.6 }}>
                Disable agents to skip steps and speed up generation. PM, Planner, and Coder always run.
              </div>
              {AGENTS.map(({ id, label, desc }) => (
                <div
                  key={id}
                  style={{
                    background:"var(--bg2)", border:"1px solid var(--border)",
                    borderRadius:8, padding:"11px 14px",
                    display:"flex", alignItems:"center", gap:14,
                  }}
                >
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:"var(--fg)" }}>{label}</div>
                    <div style={{ fontSize:12, color:"var(--fg3)", marginTop:1 }}>{desc}</div>
                  </div>
                  <div
                    onClick={() => toggleAgent(id)}
                    style={{
                      width:36, height:20, borderRadius:10, cursor:"pointer", flexShrink:0,
                      background: config.agents?.[id] ? "var(--blue)" : "var(--border)",
                      position:"relative", transition:"background .2s",
                    }}
                  >
                    <div style={{
                      position:"absolute", top:3, transition:"left .2s",
                      left: config.agents?.[id] ? 19 : 3,
                      width:14, height:14, borderRadius:"50%", background:"#fff",
                    }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── ROUTING ── */}
          {section === "routing" && (
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <div style={{ fontSize:12, color:"var(--fg3)", marginBottom:4, lineHeight:1.6 }}>
                In Auto mode, assign a different provider to each pipeline phase.
                The memory system learns which assignments work best and can override these.
              </div>
              {[
                { id:"pm",       label:"Requirements (PM)" },
                { id:"plan",     label:"Architecture" },
                { id:"code",     label:"Code generation" },
                { id:"test",     label:"Test writing" },
                { id:"debug",    label:"Debugging" },
                { id:"review",   label:"Code review" },
                { id:"security", label:"Security scan" },
                { id:"devops",   label:"DevOps" },
                { id:"docs",     label:"Documentation" },
              ].map(({ id, label }) => (
                <div
                  key={id}
                  style={{
                    display:"flex", alignItems:"center", gap:10,
                    background:"var(--bg2)", border:"1px solid var(--border)",
                    borderRadius:7, padding:"8px 12px",
                  }}
                >
                  <span style={{ flex:1, fontSize:13, color:"var(--fg2)" }}>{label}</span>
                  <select
                    value={config.routing?.[id] || "groq"}
                    onChange={e => setRouting(id, e.target.value)}
                    style={{
                      background:"var(--bg)", border:"1px solid var(--border)",
                      borderRadius:5, color:"var(--fg)", fontSize:12,
                      fontFamily:"var(--mono)", padding:"4px 8px",
                    }}
                  >
                    {PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
