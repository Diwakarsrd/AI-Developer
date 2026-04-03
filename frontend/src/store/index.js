import { create } from "zustand";

const KEY = "ai_dev_ide_v2";
function load() { try { return JSON.parse(localStorage.getItem(KEY))||{}; } catch { return {}; } }
function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }

const DEFAULT = {
  mode:"manual", manualProvider:"ollama", apiKeys:{}, modelConfigs:{},
  routing:{pm:"gemini",plan:"gemini",code:"openai",test:"claude",debug:"claude",
           review:"claude",devops:"gemini",docs:"gemini",security:"claude"},
  fallbackChain:["groq","ollama"],
  agents:{ tester:true,debugger:true,reviewer:true,security:true,devops:true,docs:true },
  autoLoop:true,
  // 20x features
  useChainOfThought: true,
  useCriticLoop:     true,
  useExecution:      true,
  useMemory:         true,
  maxHealAttempts:   5,
};

const saved = load();

export const useStore = create((set, get) => ({
  config: { ...DEFAULT, ...saved },

  updateConfig: (u) => set(s => { const c={...s.config,...u}; save(c); return {config:c}; }),
  setApiKey:    (p,k) => set(s => { const c={...s.config,apiKeys:{...s.config.apiKeys,[p]:k}}; save(c); return {config:c}; }),
  setModelConfig:(p,f,v) => set(s => { const c={...s.config,modelConfigs:{...s.config.modelConfigs,[p]:{...(s.config.modelConfigs[p]||{}),[f]:v}}}; save(c); return {config:c}; }),
  setRouting:   (task,p) => set(s => { const c={...s.config,routing:{...s.config.routing,[task]:p}}; save(c); return {config:c}; }),
  toggleAgent:  (a) => set(s => { const c={...s.config,agents:{...s.config.agents,[a]:!s.config.agents[a]}}; save(c); return {config:c}; }),
  toggleFeature:(f) => set(s => { const c={...s.config,[f]:!s.config[f]}; save(c); return {config:c}; }),

  // Project
  projectName: "",
  setProjectName: (n) => set({ projectName:n }),
  files: {},
  addFile: (path,content) => set(s=>({ files:{...s.files,[path]:content} })),
  updateFileContent:(path,content)=>set(s=>({files:{...s.files,[path]:content}})),
  deleteFile:(path)=>set(s=>{ const f={...s.files}; delete f[path]; return {files:f,activeFile:s.activeFile===path?Object.keys(f)[0]||null:s.activeFile}; }),

  // Editor
  openTabs:[], activeFile:null,
  openFile:(path)=>set(s=>({ openTabs:s.openTabs.includes(path)?s.openTabs:[...s.openTabs,path], activeFile:path })),
  closeTab:(path)=>set(s=>{ const tabs=s.openTabs.filter(t=>t!==path); return {openTabs:tabs,activeFile:s.activeFile===path?(tabs[tabs.length-1]||null):s.activeFile}; }),
  setActiveFile:(p)=>set({activeFile:p}),

  // Diff
  diffFile:null, showDiff:false,
  setDiff:(d)=>set({diffFile:d,showDiff:!!d}),
  closeDiff:()=>set({showDiff:false,diffFile:null}),

  // Task state
  goal:"",        setGoal:(g)=>set({goal:g}),
  refineGoal:"",  setRefineGoal:(g)=>set({refineGoal:g}),
  status:"idle",  setStatus:(s)=>set({status:s}),
  currentPhase:null,
  setPhase:(phase)=>set(s=>{
    const now=Date.now(); const pt={...s.phaseTimes};
    if(s.currentPhase&&s.phaseStart) pt[s.currentPhase]=((now-s.phaseStart)/1000).toFixed(1);
    return {currentPhase:phase,phaseStart:now,phaseTimes:{...pt}};
  }),
  phaseTimes:{}, phaseStart:null,
  agentSteps:[],
  setAgentStep:(phase,label,status)=>set(s=>{
    const steps=[...s.agentSteps];
    const idx=steps.findIndex(x=>x.phase===phase);
    const item={phase,label,status,time:Date.now()};
    if(idx>=0) steps[idx]=item; else steps.push(item);
    return {agentSteps:steps};
  }),
  clearAgentSteps:()=>set({agentSteps:[]}),

  // Confidence tracking (new — shows quality per file)
  fileConfidence:{},
  setFileConfidence:(path,score)=>set(s=>({fileConfidence:{...s.fileConfidence,[path]:score}})),

  // Self-heal tracking
  healAttempts:0,
  setHealAttempts:(n)=>set({healAttempts:n}),

  // Terminal
  terminalLines:[],
  addTerminalLine:(type,text)=>set(s=>({
    terminalLines:[...s.terminalLines.slice(-500),{type,text,ts:Date.now(),id:Math.random()}]
  })),
  clearTerminal:()=>set({terminalLines:[]}),

  // Ollama status
  ollamaRunning:false,
  ollamaModels:[],
  setOllamaStatus:(running,models=[])=>set({ollamaRunning:running,ollamaModels:models}),

  // Memory stats
  memorySummary:null,
  setMemorySummary:(m)=>set({memorySummary:m}),

  // Security
  securityReport:null,
  setSecurityReport:(r)=>set({securityReport:r}),

  // Completion
  completionData:null,
  setCompletionData:(d)=>set({completionData:d}),

  // Layout
  showLeftPanel:true, showRightPanel:true, showTerminal:true,
  toggleLeftPanel:()=>set(s=>({showLeftPanel:!s.showLeftPanel})),
  toggleRightPanel:()=>set(s=>({showRightPanel:!s.showRightPanel})),
  toggleTerminal:()=>set(s=>({showTerminal:!s.showTerminal})),

  // Modals
  showSettings:false, setShowSettings:(v)=>set({showSettings:v}),

  reset:()=>set({
    status:"idle",currentPhase:null,phaseTimes:{},phaseStart:null,
    agentSteps:[],terminalLines:[],securityReport:null,completionData:null,
    files:{},openTabs:[],activeFile:null,diffFile:null,showDiff:false,
    fileConfidence:{},healAttempts:0,
  }),
}));
