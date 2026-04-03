import { useCallback, useRef, useEffect, useState } from "react";
import { useStore } from "../store";
import { getBackendUrl, getWsUrl } from "../lib/electron";

const PHASES = ["pm","plan","code","test","debug","review","security","devops","docs"];
const PHASE_LABELS = {
  pm:"Analyzing requirements", plan:"Designing architecture",
  code:"Writing code",         test:"Generating tests",
  debug:"Debugging & healing", review:"Quality loop",
  security:"Security scan",    devops:"Deployment config",
  docs:"Documentation",        complete:"Complete",
};

export function useTaskRunner() {
  const wsRef = useRef(null);
  const urlsRef = useRef({ backend:"http://localhost:3001", ws:"ws://localhost:3001" });

  const {
    addFile, addTerminalLine, setPhase, setStatus, setSecurityReport,
    setCompletionData, reset, setAgentStep, clearAgentSteps, openFile,
    setProjectName, setFileConfidence, setHealAttempts,
    setOllamaStatus, setMemorySummary,
  } = useStore();

  // Resolve backend URLs once
  useEffect(() => {
    Promise.all([getBackendUrl(), getWsUrl()]).then(([b,w]) => {
      urlsRef.current = { backend:b, ws:w };
    });
  }, []);

  // ── Check Ollama on mount ──────────────────────────────────────────────
  useEffect(() => {
    checkOllama();
    fetchMemory();
  }, []);

  const checkOllama = useCallback(async () => {
    try {
      const url = urlsRef.current.backend || "http://localhost:3001";
      const res = await fetch(`${url}/api/ollama/status`, { signal:AbortSignal.timeout(3000) });
      if (!res.ok) return;
      const data = await res.json();
      setOllamaStatus(data.running, data.models || []);
    } catch {}
  }, []);

  const fetchMemory = useCallback(async () => {
    try {
      const url = urlsRef.current.backend || "http://localhost:3001";
      const res = await fetch(`${url}/api/memory`, { signal:AbortSignal.timeout(3000) });
      if (res.ok) setMemorySummary(await res.json());
    } catch {}
  }, []);

  // ── Pull an Ollama model ──────────────────────────────────────────────
  const pullOllamaModel = useCallback(async (model = "llama3") => {
    addTerminalLine("info", `Pulling Ollama model: ${model}...`);
    try {
      const url = urlsRef.current.backend || "http://localhost:3001";
      const res = await fetch(`${url}/api/ollama/pull`, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ model }),
      });

      const reader = res.body.getReader();
      const dec    = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = dec.decode(value).split("\n").filter(l => l.startsWith("data:"));
        for (const line of lines) {
          try {
            const d = JSON.parse(line.slice(5));
            if (d.status) addTerminalLine("info", `  ${d.status}${d.completed?" ✓":""}`);
          } catch {}
        }
      }
      addTerminalLine("success", `Model ${model} ready`);
      await checkOllama();
    } catch(err) {
      addTerminalLine("error", `Pull failed: ${err.message}`);
    }
  }, []);

  // ── Run a full agent task ──────────────────────────────────────────────
  const runTask = useCallback(async (goal, userConfig) => {
    reset();
    clearAgentSteps();
    setStatus("running");
    addTerminalLine("info", "Starting AI Developer pipeline...");
    addTerminalLine("cmd",  `Goal: ${goal}`);

    const { backend:bUrl, ws:wUrl } = urlsRef.current;

    let sessionId;
    try {
      const res = await fetch(`${bUrl}/api/task/start`, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ goal, userConfig }),
      });
      if (!res.ok) throw new Error((await res.json().catch(()=>({}))).error||`HTTP ${res.status}`);
      sessionId = (await res.json()).sessionId;
    } catch(err) {
      addTerminalLine("error", `Cannot reach backend: ${err.message}`);
      addTerminalLine("error", "Start backend first: cd backend && node server.js");
      setStatus("error"); return;
    }

    connectWebSocket(sessionId, wUrl);
  }, []);

  // ── Refine existing code ──────────────────────────────────────────────
  const refineTask = useCallback(async (instruction, files, userConfig) => {
    setStatus("running");
    addTerminalLine("phase", `> Refining: "${instruction}"`);

    const { backend:bUrl, ws:wUrl } = urlsRef.current;

    // Convert files object to array
    const filesArray = Object.entries(files).map(([path,content]) => ({ path, content }));

    let sessionId;
    try {
      const res = await fetch(`${bUrl}/api/task/refine`, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ instruction, files:filesArray, userConfig }),
      });
      if (!res.ok) throw new Error((await res.json().catch(()=>({}))).error||`HTTP ${res.status}`);
      sessionId = (await res.json()).sessionId;
    } catch(err) {
      addTerminalLine("error", `Refine failed: ${err.message}`);
      setStatus("error"); return;
    }

    connectWebSocket(sessionId, wUrl);
  }, []);

  function connectWebSocket(sessionId, wUrl) {
    const ws = new WebSocket(`${wUrl}?sessionId=${sessionId}`);
    wsRef.current = ws;

    ws.onmessage = (ev) => {
      try {
        const { type, data } = JSON.parse(ev.data);
        switch(type) {
          case "phase":
            setPhase(data.phase);
            setAgentStep(data.phase, PHASE_LABELS[data.phase]||data.message, "active");
            PHASES.slice(0, PHASES.indexOf(data.phase))
              .forEach(p => setAgentStep(p, PHASE_LABELS[p], "done"));
            addTerminalLine("phase", `> ${data.message}`);
            break;

          case "log":
            addTerminalLine(
              data.level==="error"?"error":data.level==="warn"?"warn":"info",
              data.message
            );
            // Parse self-heal attempt count from log
            const healMatch = data.message?.match(/Self-heal attempt (\d+)/);
            if (healMatch) setHealAttempts(parseInt(healMatch[1]));
            // Parse confidence from log
            const confMatch = data.message?.match(/(.+) — confidence (\d+)\/100/);
            if (confMatch) setFileConfidence(confMatch[1].trim(), parseInt(confMatch[2]));
            break;

          case "file":
            addFile(data.path, data.content);
            openFile(data.path);
            addTerminalLine("success", `  created  ${data.path}`);
            if (!useStore.getState().projectName)
              setProjectName(data.path.split("/")[0]||"project");
            break;

          case "security":
            setSecurityReport(data);
            addTerminalLine("info", `Security: ${data.securityScore}/100`);
            break;

          case "complete":
            setCompletionData(data);
            setStatus("complete");
            setPhase("complete");
            PHASES.forEach(p => setAgentStep(p, PHASE_LABELS[p], "done"));
            addTerminalLine("success", `Done — ${data.fileCount} files in ${data.elapsed}s`);
            if (data.runCommand) addTerminalLine("cmd", `Run: ${data.runCommand}`);
            // Refresh memory after completion
            setTimeout(fetchMemory, 1000);
            break;

          case "error":
            addTerminalLine("error", data.message);
            setStatus("error");
            break;
        }
      } catch {}
    };

    ws.onerror = () => { addTerminalLine("error","Connection failed"); setStatus("error"); };
    ws.onclose = () => { wsRef.current = null; };
  }

  const cancelTask = useCallback(() => {
    wsRef.current?.close();
    addTerminalLine("warn", "Cancelled");
    setStatus("idle");
  }, []);

  return { runTask, refineTask, cancelTask, checkOllama, pullOllamaModel };
}
