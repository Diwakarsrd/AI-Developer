import { useState } from "react";
import { useStore } from "../store";
import { openExternal } from "../lib/electron";

const FREE_PROVIDERS = [
  {
    id:       "groq",
    name:     "Groq",
    badge:    "Free — Recommended",
    badgeClr: "#22c55e",
    desc:     "Free tier. Llama3 70B. Very fast. No credit card.",
    url:      "https://console.groq.com/keys",
    model:    "llama3-70b-8192",
  },
  {
    id:       "openrouter",
    name:     "OpenRouter",
    badge:    "Free models available",
    badgeClr: "#3b82f6",
    desc:     "Access 100+ models. Free tier includes Mistral 7B and Llama 3.",
    url:      "https://openrouter.ai/keys",
    model:    "mistralai/mistral-7b-instruct:free",
  },
  {
    id:       "ollama",
    name:     "Ollama",
    badge:    "100% Local — No API cost",
    badgeClr: "#8b5cf6",
    desc:     "Runs entirely on your machine. Install Ollama, then pull llama3.",
    url:      "https://ollama.ai",
    model:    "llama3",
    noKey:    true,
  },
];

export function Onboarding({ onDone }) {
  const { setApiKey, updateConfig } = useStore();
  const [step,     setStep]     = useState(0); // 0=welcome 1=pick 2=key 3=done
  const [provider, setProvider] = useState(null);
  const [key,      setKey]      = useState("");
  const [saving,   setSaving]   = useState(false);

  const handleProviderPick = (prov) => {
    setProvider(prov);
    if (prov.noKey) {
      // Ollama — no key needed, go straight to done
      updateConfig({ mode:"manual", manualProvider:"ollama" });
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleSaveKey = () => {
    if (!key.trim()) return;
    setSaving(true);
    setApiKey(provider.id, key.trim());
    updateConfig({ mode:"manual", manualProvider:provider.id });
    setTimeout(() => { setSaving(false); setStep(3); }, 600);
  };

  const skip = () => onDone();

  return (
    <div style={{
      position:"fixed", inset:0, background:"#080809", zIndex:9999,
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      fontFamily:"'Geist','DM Sans',system-ui,sans-serif", padding:20,
    }}>
      {/* Progress dots */}
      <div style={{ display:"flex", gap:6, marginBottom:40 }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{
            width:i===step?24:6, height:6, borderRadius:3, transition:"all .3s",
            background: i<=step ? "#3b82f6" : "#1c1c21",
          }} />
        ))}
      </div>

      {/* Step 0: Welcome */}
      {step === 0 && (
        <div style={{textAlign:"center",maxWidth:480}}>
          <div style={{width:64,height:64,background:"#3b82f6",borderRadius:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,fontWeight:900,color:"#fff",margin:"0 auto 24px",boxShadow:"0 12px 40px rgba(59,130,246,.3)"}}>AI</div>
          <h1 style={{fontSize:32,fontWeight:800,color:"#f4f4f8",letterSpacing:"-.03em",marginBottom:12}}>Welcome to AI Developer</h1>
          <p style={{fontSize:16,color:"#6b6b8a",lineHeight:1.7,marginBottom:32}}>
            An autonomous agent pipeline that builds entire software projects from a single prompt.
            To start, connect a free AI model.
          </p>
          <div style={{display:"flex",gap:10,justifyContent:"center"}}>
            <button
              onClick={() => setStep(1)}
              style={{background:"#3b82f6",border:"none",borderRadius:10,color:"#fff",cursor:"pointer",fontSize:15,fontWeight:600,padding:"12px 28px",transition:"all .15s"}}
              onMouseEnter={e=>e.target.style.filter="brightness(1.1)"}
              onMouseLeave={e=>e.target.style.filter="none"}
            >
              Get started →
            </button>
            <button
              onClick={skip}
              style={{background:"transparent",border:"1px solid rgba(255,255,255,.1)",borderRadius:10,color:"#6b6b8a",cursor:"pointer",fontSize:15,padding:"12px 24px"}}
            >
              Skip for now
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Pick provider */}
      {step === 1 && (
        <div style={{maxWidth:520,width:"100%"}}>
          <h2 style={{fontSize:24,fontWeight:700,color:"#f4f4f8",letterSpacing:"-.02em",marginBottom:6,textAlign:"center"}}>Choose a model provider</h2>
          <p style={{fontSize:14,color:"#6b6b8a",textAlign:"center",marginBottom:24}}>All free to start. You can add more providers later in Settings.</p>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {FREE_PROVIDERS.map(prov => (
              <button
                key={prov.id}
                onClick={() => handleProviderPick(prov)}
                style={{
                  background:"#111114",border:"1px solid rgba(255,255,255,.08)",borderRadius:12,
                  padding:"16px 18px",cursor:"pointer",textAlign:"left",transition:"all .15s",
                  display:"flex",alignItems:"center",gap:14,
                }}
                onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(59,130,246,.4)"}
                onMouseLeave={e=>e.currentTarget.style.borderColor="rgba(255,255,255,.08)"}
              >
                <div style={{width:40,height:40,background:"#1c1c21",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:18}}>
                  {prov.id==="groq"?"⚡":prov.id==="openrouter"?"◈":"◎"}
                </div>
                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                    <span style={{fontSize:14,fontWeight:600,color:"#f4f4f8"}}>{prov.name}</span>
                    <span style={{fontSize:10,fontWeight:500,padding:"2px 8px",borderRadius:20,background:`${prov.badgeClr}18`,color:prov.badgeClr,fontFamily:"'Geist Mono',monospace"}}>{prov.badge}</span>
                  </div>
                  <div style={{fontSize:12,color:"#6b6b8a",lineHeight:1.5}}>{prov.desc}</div>
                </div>
                <span style={{color:"#3b3b4a",fontSize:18}}>›</span>
              </button>
            ))}
          </div>
          <div style={{textAlign:"center",marginTop:16}}>
            <button onClick={skip} style={{background:"none",border:"none",color:"#3b3b4a",cursor:"pointer",fontSize:13}}>Skip — I'll configure later</button>
          </div>
        </div>
      )}

      {/* Step 2: Enter API key */}
      {step === 2 && provider && (
        <div style={{maxWidth:440,width:"100%"}}>
          <button onClick={() => setStep(1)} style={{background:"none",border:"none",color:"#6b6b8a",cursor:"pointer",fontSize:13,marginBottom:24,display:"flex",alignItems:"center",gap:6}}>
            ← Back
          </button>
          <h2 style={{fontSize:24,fontWeight:700,color:"#f4f4f8",letterSpacing:"-.02em",marginBottom:6}}>Connect {provider.name}</h2>
          <p style={{fontSize:14,color:"#6b6b8a",marginBottom:24,lineHeight:1.6}}>
            Paste your API key below. It's stored only on your device — never sent to our servers.
          </p>

          <div style={{marginBottom:16}}>
            <button
              onClick={() => openExternal(provider.url)}
              style={{background:"rgba(59,130,246,.1)",border:"1px solid rgba(59,130,246,.25)",borderRadius:8,color:"#60a5fa",cursor:"pointer",fontSize:13,padding:"9px 16px",width:"100%",marginBottom:12,transition:"all .15s",fontFamily:"'Geist Mono',monospace"}}
              onMouseEnter={e=>e.target.style.background="rgba(59,130,246,.18)"}
              onMouseLeave={e=>e.target.style.background="rgba(59,130,246,.1)"}
            >
              Get free API key from {provider.name} →
            </button>
            <input
              type="password"
              autoFocus
              value={key}
              onChange={e => setKey(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSaveKey()}
              placeholder={`Paste your ${provider.name} API key...`}
              style={{
                width:"100%",background:"#0d0d0f",border:"1px solid rgba(255,255,255,.1)",
                borderRadius:8,color:"#f4f4f8",fontFamily:"'Geist Mono',monospace",fontSize:13,
                padding:"12px 14px",outline:"none",transition:"border-color .15s",
              }}
              onFocus={e=>e.target.style.borderColor="rgba(59,130,246,.5)"}
              onBlur={e=>e.target.style.borderColor="rgba(255,255,255,.1)"}
            />
          </div>

          <button
            onClick={handleSaveKey}
            disabled={!key.trim() || saving}
            style={{
              width:"100%",background: key.trim() ? "#3b82f6" : "#1c1c21",
              border:"none",borderRadius:10,color: key.trim() ? "#fff" : "#3b3b4a",
              cursor: key.trim() ? "pointer" : "not-allowed",fontSize:15,fontWeight:600,
              padding:"12px",transition:"all .2s",
            }}
          >
            {saving ? "Saving..." : `Connect ${provider.name}`}
          </button>
          <div style={{textAlign:"center",marginTop:12}}>
            <button onClick={skip} style={{background:"none",border:"none",color:"#3b3b4a",cursor:"pointer",fontSize:12}}>Skip for now</button>
          </div>
        </div>
      )}

      {/* Step 3: Done */}
      {step === 3 && (
        <div style={{textAlign:"center",maxWidth:420}}>
          <div style={{width:64,height:64,background:"rgba(34,197,94,.15)",border:"2px solid #22c55e",borderRadius:50,display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,margin:"0 auto 24px",color:"#22c55e"}}>✓</div>
          <h2 style={{fontSize:28,fontWeight:700,color:"#f4f4f8",letterSpacing:"-.02em",marginBottom:12}}>You're ready</h2>
          <p style={{fontSize:15,color:"#6b6b8a",lineHeight:1.7,marginBottom:32}}>
            {provider?.noKey
              ? "Ollama selected. Make sure Ollama is running: ollama serve"
              : `${provider?.name} connected. Type a goal in the AI panel and click Run Agent.`}
          </p>
          <button
            onClick={onDone}
            style={{background:"#3b82f6",border:"none",borderRadius:10,color:"#fff",cursor:"pointer",fontSize:16,fontWeight:600,padding:"14px 36px",transition:"all .15s"}}
            onMouseEnter={e=>e.target.style.filter="brightness(1.1)"}
            onMouseLeave={e=>e.target.style.filter="none"}
          >
            Open AI Developer →
          </button>
        </div>
      )}
    </div>
  );
}
