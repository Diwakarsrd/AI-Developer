import { useRef, useEffect, useState } from "react";
import { useStore } from "../store";
import { useTaskRunner } from "../hooks/useTaskRunner";

const PHASES = [
  { id:"pm",       label:"Requirements"    },
  { id:"plan",     label:"Architecture"    },
  { id:"code",     label:"Code"            },
  { id:"review",   label:"Quality loop"   },
  { id:"test",     label:"Tests"           },
  { id:"debug",    label:"Self-healing"    },
  { id:"security", label:"Security"        },
  { id:"devops",   label:"Deployment"      },
  { id:"docs",     label:"Documentation"   },
];

const QUICK = [
  "REST API with Express, SQLite and JWT auth",
  "React dashboard with charts and dark mode",
  "CLI tool with commands and help text",
  "WebSocket chat server with rooms",
  "Add unit tests to all existing files",
  "Refactor this project for performance",
];

const PROVIDER_LABELS = {
  ollama:"Ollama (local)", groq:"Groq (free)", openai:"OpenAI",
  gemini:"Gemini", claude:"Claude", mistral:"Mistral",
  openrouter:"OpenRouter", together:"Together AI", deepseek:"DeepSeek",
  cohere:"Cohere", sarvam:"Sarvam AI", krutrim:"Krutrim AI",
};

export function AIPanel() {
  const {
    goal, setGoal, refineGoal, setRefineGoal,
    status, config, updateConfig, toggleFeature,
    agentSteps, completionData, showRightPanel,
    files, fileConfidence, healAttempts,
    ollamaRunning, ollamaModels, memorySummary,
    phaseTimes,
  } = useStore();

  const { runTask, refineTask, cancelTask, checkOllama, pullOllamaModel } = useTaskRunner();
  const taRef      = useRef(null);
  const refineRef  = useRef(null);
  const [tab, setTab]             = useState("build"); // build | refine | status
  const [pulling, setPulling]     = useState(false);
  const [pullModel, setPullModel] = useState("llama3");
  const isRunning = status === "running";

  // Auto-resize textarea
  useEffect(() => {
    const ta = tab === "build" ? taRef.current : refineRef.current;
    if (!ta) return;
    ta.style.height = "64px";
    ta.style.height = Math.min(ta.scrollHeight, 130) + "px";
  }, [goal, refineGoal, tab]);

  if (!showRightPanel) return null;

  const buildConfig = () => ({
    mode:           config.mode,
    manualProvider: config.manualProvider,
    manualApiKey:   config.apiKeys?.[config.manualProvider] || "",
    apiKeys:        config.apiKeys    || {},
    modelConfigs:   config.modelConfigs || {},
    routing:        config.routing    || {},
    fallbackChain:  config.fallbackChain || [],
    agents:         config.agents     || {},
    autoLoop:       config.autoLoop,
    useChainOfThought: config.useChainOfThought,
    useCriticLoop:     config.useCriticLoop,
    useExecution:      config.useExecution,
    useMemory:         config.useMemory,
    maxHealAttempts:   config.maxHealAttempts || 5,
  });

  const handleRun = () => {
    if (!goal.trim() || isRunning) return;
    runTask(goal, buildConfig());
  };

  const handleRefine = () => {
    if (!refineGoal.trim() || isRunning || !Object.keys(files).length) return;
    refineTask(refineGoal, files, buildConfig());
  };

  const handlePull = async () => {
    setPulling(true);
    await pullOllamaModel(pullModel);
    setPulling(false);
  };

  const stepMap = {};
  (agentSteps || []).forEach(s => { stepMap[s.phase] = s; });

  const fileCount  = Object.keys(files).length;
  const totalLines = fileCount
    ? Object.values(files).reduce((acc, c) => acc + (c.split("\n").length), 0)
    : 0;
  const avgConf = Object.keys(fileConfidence).length
    ? Math.round(Object.values(fileConfidence).reduce((a,b)=>a+b,0) / Object.values(fileConfidence).length)
    : null;

  const providerKey = config.manualProvider || "ollama";
  const hasKey      = providerKey === "ollama" || !!(config.apiKeys?.[providerKey]);

  return (
    <div className="right-panel">

      {/* ── Tabs ── */}
      <div style={{ display:"flex", borderBottom:"1px solid var(--border)", flexShrink:0 }}>
        {[
          { id:"build",  label:"Build"   },
          { id:"refine", label:"Refine"  },
          { id:"status", label:"Status"  },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              flex:1, padding:"9px 0", border:"none", cursor:"pointer",
              fontFamily:"var(--mono)", fontSize:11, fontWeight:500,
              letterSpacing:".04em", textTransform:"uppercase",
              background: tab===t.id ? "var(--bg2)" : "transparent",
              color:      tab===t.id ? "var(--fg)"  : "var(--fg3)",
              borderBottom: tab===t.id ? "2px solid var(--blue)" : "2px solid transparent",
              transition:"all .15s",
            }}
          >
            {t.label}
            {t.id==="refine" && fileCount>0 && (
              <span style={{
                marginLeft:5, fontSize:9, background:"var(--blue)", color:"#fff",
                borderRadius:8, padding:"1px 5px",
              }}>{fileCount}</span>
            )}
          </button>
        ))}
      </div>

      <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column" }}>

        {/* ═══════════════════════════════ BUILD TAB ═══════════════════════ */}
        {tab === "build" && (
          <>
            {/* Provider row */}
            <div style={{ padding:"10px 12px 8px", borderBottom:"1px solid var(--border)" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                <span style={{ fontSize:11, color:"var(--fg3)", fontFamily:"var(--mono)", letterSpacing:".04em", textTransform:"uppercase" }}>Provider</span>
                <div style={{ display:"flex", gap:4 }}>
                  {["manual","auto"].map(m => (
                    <button
                      key={m}
                      onClick={() => updateConfig({ mode:m })}
                      style={{
                        padding:"2px 9px", border:"1px solid",
                        borderColor: config.mode===m ? "var(--blue)" : "var(--border)",
                        borderRadius:4, cursor:"pointer", fontSize:11,
                        background: config.mode===m ? "rgba(59,130,246,.15)" : "transparent",
                        color: config.mode===m ? "var(--blue)" : "var(--fg3)",
                        fontFamily:"var(--mono)",
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {config.mode === "manual" && (
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <select
                    value={providerKey}
                    onChange={e => updateConfig({ manualProvider:e.target.value })}
                    style={{
                      flex:1, background:"var(--bg2)", border:"1px solid var(--border)",
                      borderRadius:5, color:"var(--fg)", fontSize:12, padding:"4px 8px",
                      fontFamily:"var(--mono)",
                    }}
                  >
                    {Object.entries(PROVIDER_LABELS).map(([k,v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>

                  {/* Ollama running indicator */}
                  {providerKey === "ollama" && (
                    <div style={{
                      display:"flex", alignItems:"center", gap:5,
                      fontSize:10, fontFamily:"var(--mono)", color: ollamaRunning ? "var(--green)" : "var(--red)",
                    }}>
                      <div style={{
                        width:6, height:6, borderRadius:"50%",
                        background: ollamaRunning ? "var(--green)" : "var(--red)",
                      }} />
                      {ollamaRunning ? "running" : "offline"}
                    </div>
                  )}

                  {/* Key indicator for API providers */}
                  {providerKey !== "ollama" && (
                    <div style={{
                      fontSize:10, fontFamily:"var(--mono)",
                      color: hasKey ? "var(--green)" : "var(--red)",
                    }}>
                      {hasKey ? "key ✓" : "no key"}
                    </div>
                  )}
                </div>
              )}

              {/* Ollama offline helper */}
              {providerKey === "ollama" && !ollamaRunning && (
                <div style={{
                  marginTop:8, padding:"7px 9px",
                  background:"rgba(239,68,68,.07)", border:"1px solid rgba(239,68,68,.2)",
                  borderRadius:6, fontSize:11, color:"var(--red)", fontFamily:"var(--mono)",
                  lineHeight:1.6,
                }}>
                  Ollama not detected.{" "}
                  <a
                    href="https://ollama.ai"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color:"var(--blue)", textDecoration:"none" }}
                  >
                    Install Ollama
                  </a>
                  {" "}then run{" "}
                  <code style={{ background:"var(--bg2)", padding:"1px 4px", borderRadius:3 }}>
                    ollama serve
                  </code>
                  <div style={{ marginTop:6, display:"flex", gap:6, alignItems:"center" }}>
                    <input
                      value={pullModel}
                      onChange={e => setPullModel(e.target.value)}
                      placeholder="model name"
                      style={{
                        flex:1, background:"var(--bg)", border:"1px solid var(--border)",
                        borderRadius:4, color:"var(--fg)", fontSize:11, padding:"3px 7px",
                        fontFamily:"var(--mono)",
                      }}
                    />
                    <button
                      onClick={handlePull}
                      disabled={pulling}
                      style={{
                        background:"rgba(59,130,246,.15)", border:"1px solid rgba(59,130,246,.3)",
                        borderRadius:4, color:"var(--blue)", cursor:"pointer",
                        fontSize:11, padding:"3px 10px", fontFamily:"var(--mono)",
                        opacity: pulling ? .6 : 1,
                      }}
                    >
                      {pulling ? "pulling…" : "Pull"}
                    </button>
                    <button
                      onClick={checkOllama}
                      style={{
                        background:"transparent", border:"1px solid var(--border)",
                        borderRadius:4, color:"var(--fg3)", cursor:"pointer",
                        fontSize:11, padding:"3px 8px",
                      }}
                    >
                      ↺
                    </button>
                  </div>
                  {ollamaModels.length > 0 && (
                    <div style={{ marginTop:5, color:"var(--green)" }}>
                      Models: {ollamaModels.join(", ")}
                    </div>
                  )}
                </div>
              )}

              {/* Ollama models list when running */}
              {providerKey === "ollama" && ollamaRunning && ollamaModels.length > 0 && (
                <div style={{ marginTop:6 }}>
                  <select
                    value={config.modelConfigs?.ollama?.model || "llama3"}
                    onChange={e => useStore.getState().setModelConfig("ollama","model",e.target.value)}
                    style={{
                      width:"100%", background:"var(--bg2)", border:"1px solid var(--border)",
                      borderRadius:5, color:"var(--fg)", fontSize:11, padding:"3px 7px",
                      fontFamily:"var(--mono)",
                    }}
                  >
                    {ollamaModels.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              )}
            </div>

            {/* 20x feature toggles */}
            <div style={{ padding:"8px 12px", borderBottom:"1px solid var(--border)" }}>
              <div style={{ fontSize:11, color:"var(--fg3)", fontFamily:"var(--mono)", letterSpacing:".04em", textTransform:"uppercase", marginBottom:6 }}>Quality settings</div>
              {[
                { key:"useChainOfThought", label:"Chain of thought",   tip:"Agents reason before acting" },
                { key:"useCriticLoop",     label:"Critic-generator",   tip:"Separate agent validates output" },
                { key:"useExecution",      label:"Run & self-heal",    tip:"Actually executes code to find bugs" },
                { key:"useMemory",         label:"Memory",             tip:"Learns from past builds" },
              ].map(({ key, label, tip }) => (
                <div
                  key={key}
                  style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"3px 0" }}
                >
                  <span style={{ fontSize:12, color:"var(--fg2)" }} title={tip}>{label}</span>
                  <div
                    onClick={() => toggleFeature(key)}
                    style={{
                      width:28, height:15, borderRadius:8, cursor:"pointer",
                      background: config[key] ? "var(--blue)" : "var(--border)",
                      position:"relative", transition:"background .2s",
                      flexShrink:0,
                    }}
                  >
                    <div style={{
                      position:"absolute", top:2, transition:"left .2s",
                      left: config[key] ? 15 : 2,
                      width:11, height:11, borderRadius:"50%", background:"#fff",
                    }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Goal input */}
            <div style={{ padding:"10px 12px" }}>
              <textarea
                ref={taRef}
                className="ai-prompt-input"
                placeholder="Describe what you want to build..."
                value={goal}
                onChange={e => setGoal(e.target.value)}
                onKeyDown={e => { if (e.key==="Enter"&&(e.metaKey||e.ctrlKey)) handleRun(); }}
                disabled={isRunning}
                rows={1}
                style={{ minHeight:64, resize:"none" }}
              />

              {/* Quick prompts */}
              {status === "idle" && !goal && (
                <div style={{ marginTop:8 }}>
                  <div style={{ fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)", letterSpacing:".05em", textTransform:"uppercase", marginBottom:5 }}>Quick Start</div>
                  <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
                    {QUICK.map((q,i) => (
                      <button
                        key={i}
                        onClick={() => setGoal(q)}
                        style={{
                          background:"var(--bg2)", border:"1px solid var(--border)",
                          borderRadius:5, color:"var(--fg2)", cursor:"pointer",
                          fontSize:11, padding:"5px 9px", textAlign:"left",
                          fontFamily:"inherit", lineHeight:1.4,
                          transition:"border-color .15s",
                        }}
                        onMouseEnter={e => e.currentTarget.style.borderColor="var(--blue)"}
                        onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Run / Stop */}
              <div style={{ display:"flex", gap:8, marginTop:10 }}>
                {isRunning && (
                  <button
                    onClick={cancelTask}
                    style={{
                      background:"rgba(239,68,68,.1)", border:"1px solid rgba(239,68,68,.3)",
                      borderRadius:7, color:"var(--red)", cursor:"pointer",
                      fontSize:13, fontWeight:600, padding:"9px 16px",
                    }}
                  >
                    Stop
                  </button>
                )}
                <button
                  className="ai-run-btn"
                  onClick={handleRun}
                  disabled={isRunning || !goal.trim()}
                  style={{ flex:1 }}
                >
                  {isRunning ? (
                    <span style={{ display:"flex", alignItems:"center", gap:8, justifyContent:"center" }}>
                      <span className="step-spinner" />
                      Running…
                    </span>
                  ) : "Run Agent"}
                </button>
              </div>
            </div>

            {/* Pipeline progress */}
            {(isRunning || status==="complete" || agentSteps.length>0) && (
              <div className="ai-thinking">
                <div className="thinking-label">
                  {isRunning ? "Pipeline running" : `Pipeline done${healAttempts>0?` · ${healAttempts} self-heal${healAttempts>1?"s":""}`:""}`}
                </div>
                {PHASES.map((phase, idx) => {
                  const step   = stepMap[phase.id];
                  const st     = step?.status || "pending";
                  const t      = phaseTimes?.[phase.id];
                  return (
                    <div key={phase.id} className="agent-step">
                      {idx < PHASES.length-1 && <div className="step-connector" />}
                      <div className={`step-icon ${st}`}>
                        {st==="done"?"✓":st==="active"?"◉":st==="error"?"✕":String(idx+1)}
                      </div>
                      <div className="step-info">
                        <div className={`step-label ${st}`}>{phase.label}</div>
                        {t && <div className="step-time">{t}s</div>}
                      </div>
                      {st==="active" && <div className="step-spinner" />}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Completion stats */}
            {completionData && (
              <div className="ai-stats" style={{ margin:"0 12px 12px" }}>
                <div className="ai-stat">
                  <span className="ai-stat-n">{completionData.fileCount}</span>
                  <span className="ai-stat-l">Files</span>
                </div>
                <div className="ai-stat">
                  <span className="ai-stat-n">{totalLines.toLocaleString()}</span>
                  <span className="ai-stat-l">Lines</span>
                </div>
                <div className="ai-stat">
                  <span className="ai-stat-n">{completionData.elapsed}s</span>
                  <span className="ai-stat-l">Time</span>
                </div>
                {avgConf !== null && (
                  <div className="ai-stat">
                    <span className="ai-stat-n" style={{ color: avgConf>=85?"var(--green)":avgConf>=65?"var(--blue)":"var(--amber)" }}>
                      {avgConf}
                    </span>
                    <span className="ai-stat-l">Confidence</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ═══════════════════════════════ REFINE TAB ══════════════════════ */}
        {tab === "refine" && (
          <div style={{ padding:"12px" }}>
            {fileCount === 0 ? (
              <div style={{
                textAlign:"center", padding:"32px 16px",
                color:"var(--fg3)", fontSize:13, fontFamily:"var(--mono)",
                lineHeight:1.7,
              }}>
                Run an agent first.<br/>
                Then use Refine to iterate<br/>
                on the generated code.
              </div>
            ) : (
              <>
                <div style={{
                  fontSize:12, color:"var(--fg2)", marginBottom:10, lineHeight:1.6,
                }}>
                  The AI understands all {fileCount} files in your project. Tell it what to change.
                </div>

                <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:10 }}>
                  {[
                    "Make it faster","Add error handling","Write more tests",
                    "Add TypeScript types","Make it more secure","Refactor for readability",
                  ].map(s => (
                    <button
                      key={s}
                      onClick={() => setRefineGoal(s)}
                      style={{
                        background:"var(--bg2)", border:"1px solid var(--border)",
                        borderRadius:20, color:"var(--fg3)", cursor:"pointer",
                        fontSize:11, padding:"3px 10px", fontFamily:"inherit",
                        transition:"all .15s",
                      }}
                      onMouseEnter={e => e.currentTarget.style.borderColor="var(--blue)"}
                      onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={refineRef}
                  className="ai-prompt-input"
                  placeholder={`Tell the AI what to change (e.g. "make the API faster", "add logging", "fix the auth bug")...`}
                  value={refineGoal}
                  onChange={e => setRefineGoal(e.target.value)}
                  onKeyDown={e => { if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)) handleRefine(); }}
                  disabled={isRunning}
                  rows={1}
                  style={{ minHeight:80, resize:"none" }}
                />

                <button
                  className="ai-run-btn"
                  onClick={handleRefine}
                  disabled={isRunning || !refineGoal.trim()}
                  style={{ width:"100%", marginTop:10 }}
                >
                  {isRunning ? (
                    <span style={{ display:"flex", alignItems:"center", gap:8, justifyContent:"center" }}>
                      <span className="step-spinner" />
                      Refining…
                    </span>
                  ) : "Refine Code"}
                </button>

                {/* File confidence list */}
                {Object.keys(fileConfidence).length > 0 && (
                  <div style={{ marginTop:14 }}>
                    <div style={{ fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)", letterSpacing:".05em", textTransform:"uppercase", marginBottom:6 }}>
                      File confidence
                    </div>
                    {Object.entries(fileConfidence)
                      .sort((a,b)=>a[1]-b[1])
                      .slice(0,8)
                      .map(([path, score]) => (
                        <div
                          key={path}
                          style={{ display:"flex", alignItems:"center", gap:8, padding:"3px 0" }}
                        >
                          <div style={{
                            flex:1, height:3, background:"var(--border)", borderRadius:2, overflow:"hidden",
                          }}>
                            <div style={{
                              height:"100%", borderRadius:2,
                              width:`${score}%`,
                              background: score>=85?"var(--green)":score>=65?"var(--blue)":"var(--amber)",
                            }} />
                          </div>
                          <span style={{ fontSize:10, fontFamily:"var(--mono)", color:"var(--fg3)", minWidth:24, textAlign:"right" }}>
                            {score}
                          </span>
                          <span style={{
                            fontSize:10, color:"var(--fg3)", maxWidth:100,
                            overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                          }} title={path}>
                            {path.split("/").pop()}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════ STATUS TAB ══════════════════════ */}
        {tab === "status" && (
          <div style={{ padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>

            {/* Ollama status card */}
            <div style={{
              background:"var(--bg2)", border:"1px solid var(--border)",
              borderRadius:8, padding:"10px 12px",
            }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                <span style={{ fontSize:12, fontWeight:600, color:"var(--fg)" }}>Ollama (local AI)</span>
                <div style={{
                  display:"flex", alignItems:"center", gap:5,
                  fontSize:11, color: ollamaRunning?"var(--green)":"var(--red)",
                  fontFamily:"var(--mono)",
                }}>
                  <div style={{
                    width:7, height:7, borderRadius:"50%",
                    background: ollamaRunning?"var(--green)":"var(--red)",
                  }} />
                  {ollamaRunning ? "running" : "offline"}
                </div>
              </div>

              {ollamaRunning && ollamaModels.length > 0 && (
                <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                  {ollamaModels.map(m => (
                    <span key={m} style={{
                      fontSize:10, fontFamily:"var(--mono)",
                      background:"rgba(34,197,94,.1)", border:"1px solid rgba(34,197,94,.25)",
                      borderRadius:4, color:"var(--green)", padding:"2px 7px",
                    }}>{m}</span>
                  ))}
                </div>
              )}

              {!ollamaRunning && (
                <div style={{ fontSize:11, color:"var(--fg3)", fontFamily:"var(--mono)", lineHeight:1.7 }}>
                  Run: <code style={{ background:"var(--bg)", padding:"1px 5px", borderRadius:3 }}>ollama serve</code><br/>
                  Pull: <code style={{ background:"var(--bg)", padding:"1px 5px", borderRadius:3 }}>ollama pull llama3</code>
                </div>
              )}

              <button
                onClick={checkOllama}
                style={{
                  marginTop:8, background:"transparent", border:"1px solid var(--border)",
                  borderRadius:5, color:"var(--fg3)", cursor:"pointer",
                  fontSize:11, padding:"4px 12px", fontFamily:"var(--mono)",
                  width:"100%",
                }}
              >
                Check status
              </button>
            </div>

            {/* Memory stats */}
            {memorySummary && (
              <div style={{
                background:"var(--bg2)", border:"1px solid var(--border)",
                borderRadius:8, padding:"10px 12px",
              }}>
                <div style={{ fontSize:12, fontWeight:600, color:"var(--fg)", marginBottom:8 }}>
                  AI Memory
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {[
                    { label:"Builds", value:memorySummary.totalBuilds },
                    { label:"Failures", value:memorySummary.totalFailures },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      background:"var(--bg)", border:"1px solid var(--border)",
                      borderRadius:6, padding:"8px 10px", textAlign:"center",
                    }}>
                      <div style={{ fontSize:20, fontWeight:600, color:"var(--fg)" }}>{value}</div>
                      <div style={{ fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)", marginTop:1 }}>{label}</div>
                    </div>
                  ))}
                </div>
                {memorySummary.topModels && Object.keys(memorySummary.topModels).length > 0 && (
                  <div style={{ marginTop:8 }}>
                    <div style={{ fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)", letterSpacing:".05em", textTransform:"uppercase", marginBottom:5 }}>Best models by task</div>
                    {Object.entries(memorySummary.topModels).slice(0,5).map(([task, info]) => (
                      <div key={task} style={{ display:"flex", justifyContent:"space-between", padding:"2px 0", fontSize:11 }}>
                        <span style={{ color:"var(--fg3)", fontFamily:"var(--mono)" }}>{task}</span>
                        <span style={{ color:"var(--green)", fontFamily:"var(--mono)" }}>{info}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Project stats */}
            {fileCount > 0 && (
              <div style={{
                background:"var(--bg2)", border:"1px solid var(--border)",
                borderRadius:8, padding:"10px 12px",
              }}>
                <div style={{ fontSize:12, fontWeight:600, color:"var(--fg)", marginBottom:8 }}>Current project</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6 }}>
                  {[
                    { label:"Files",      value:fileCount },
                    { label:"Lines",      value:totalLines.toLocaleString() },
                    { label:"Confidence", value:avgConf!==null ? `${avgConf}%` : "—" },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      background:"var(--bg)", border:"1px solid var(--border)",
                      borderRadius:6, padding:"7px 8px", textAlign:"center",
                    }}>
                      <div style={{ fontSize:16, fontWeight:600, color:"var(--fg)" }}>{value}</div>
                      <div style={{ fontSize:10, color:"var(--fg3)", fontFamily:"var(--mono)", marginTop:1 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
