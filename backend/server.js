import express        from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import cors           from "cors";
import { v4 as uuid } from "uuid";
import { runOrchestrator } from "./orchestrator/loop.js";
import { refineAgent }     from "./agents/refine.js";
import { PROVIDERS }       from "./llm/router.js";
import { rateLimit }       from "./middleware/rateLimit.js";
import { getMemorySummary } from "./memory/memory.js";

const app    = express();
const server = createServer(app);
const wss    = new WebSocketServer({ server });

const IS_ELECTRON = process.env.ELECTRON === "true";

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (origin.startsWith("http://localhost")||origin.startsWith("http://127.0.0.1")) return cb(null, true);
    if (IS_ELECTRON) return cb(null, true);
    const allowed = (process.env.ALLOWED_ORIGINS||"").split(",").map(o=>o.trim());
    if (allowed.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true,
}));

app.use(express.json({ limit:"2mb" }));
app.use("/api/task/start", rateLimit({ windowMs:60_000, max:15 }));
app.use("/api/task/refine", rateLimit({ windowMs:60_000, max:30 }));

const sessions = new Map();
setInterval(() => {
  const cutoff = Date.now() - 30*60_000;
  for (const [id,s] of sessions) if (s.createdAt < cutoff) sessions.delete(id);
}, 10*60_000);

// ── Health check ──────────────────────────────────────────────────────────
app.get("/health", (_, res) => {
  res.json({ status:"ok", sessions:sessions.size, uptime:process.uptime().toFixed(0) });
});

// ── Providers list ────────────────────────────────────────────────────────
app.get("/api/providers", (_, res) => res.json({ providers:PROVIDERS }));

// ── Memory summary ────────────────────────────────────────────────────────
app.get("/api/memory", (_, res) => {
  try { res.json(getMemorySummary()); }
  catch { res.json({ totalBuilds:0, error:"Memory not available" }); }
});

// ── Ollama status check ───────────────────────────────────────────────────
app.get("/api/ollama/status", async (_, res) => {
  try {
    const r = await fetch("http://localhost:11434/api/tags", { signal:AbortSignal.timeout(2000) });
    if (!r.ok) return res.json({ running:false });
    const data = await r.json();
    res.json({ running:true, models:(data.models||[]).map(m=>m.name) });
  } catch {
    res.json({ running:false, models:[] });
  }
});

// ── Ollama pull model ────────────────────────────────────────────────────
app.post("/api/ollama/pull", async (req, res) => {
  const { model = "llama3" } = req.body || {};
  res.setHeader("Content-Type","text/event-stream");
  res.setHeader("Cache-Control","no-cache");
  res.setHeader("Connection","keep-alive");

  try {
    const r = await fetch("http://localhost:11434/api/pull", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ name:model, stream:true }),
    });

    const reader = r.body.getReader();
    const dec    = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = dec.decode(value);
      res.write(`data: ${chunk}\n\n`);
    }
    res.end();
  } catch(err) {
    res.write(`data: ${JSON.stringify({ error:err.message })}\n\n`);
    res.end();
  }
});

// ── Start a new task ──────────────────────────────────────────────────────
app.post("/api/task/start", (req, res) => {
  const { goal, userConfig } = req.body;
  if (!goal?.trim()) return res.status(400).json({ error:"goal is required" });
  if (!userConfig)   return res.status(400).json({ error:"userConfig is required" });

  if (userConfig.mode === "manual") {
    const prov = userConfig.manualProvider;
    const key  = userConfig.manualApiKey || userConfig.apiKeys?.[prov];
    if (!key && prov !== "ollama") {
      return res.status(400).json({ error:`No API key for "${prov}". Add it in Settings.` });
    }
  }

  const sessionId = uuid();
  sessions.set(sessionId, { goal, userConfig, status:"pending", ws:null, files:[], createdAt:Date.now() });
  res.json({ sessionId });
});

// ── Refine existing code ──────────────────────────────────────────────────
app.post("/api/task/refine", (req, res) => {
  const { instruction, files, userConfig } = req.body;
  if (!instruction?.trim()) return res.status(400).json({ error:"instruction is required" });
  if (!files?.length)       return res.status(400).json({ error:"files are required" });

  const sessionId = uuid();
  sessions.set(sessionId, {
    type: "refine", instruction, files, userConfig,
    status:"pending", ws:null, createdAt:Date.now(),
  });
  res.json({ sessionId });
});

// ── WebSocket ─────────────────────────────────────────────────────────────
wss.on("connection", (ws, req) => {
  const url       = new URL(req.url, "http://localhost");
  const sessionId = url.searchParams.get("sessionId");

  if (!sessionId || !sessions.has(sessionId)) {
    ws.send(JSON.stringify({ type:"error", data:{ message:"Invalid session ID" } }));
    ws.close(); return;
  }

  const session  = sessions.get(sessionId);
  session.ws     = ws;
  session.status = "running";

  const emit = (type, data) => {
    if (ws.readyState === ws.OPEN)
      ws.send(JSON.stringify({ type, data, sessionId }));
  };

  ws.on("close", () => { session.ws = null; });
  ws.on("error", (err) => console.error(`[WS ${sessionId}]`, err.message));

  const cleanup = (err) => {
    session.status = err ? "error" : "complete";
    sessions.delete(sessionId);
    if (err) emit("error", { message:err.message });
  };

  if (session.type === "refine") {
    refineAgent(session.instruction, session.files, session.userConfig, emit)
      .then(updatedFiles => {
        emit("complete", { files:updatedFiles, fileCount:updatedFiles.length, elapsed:"0" });
        cleanup(null);
      })
      .catch(err => cleanup(err));
  } else {
    runOrchestrator(session.goal, session.userConfig, emit)
      .then(() => cleanup(null))
      .catch(err => cleanup(err));
  }
});

function shutdown(sig) {
  console.log(`\n${sig} — shutting down`);
  wss.clients.forEach(ws=>ws.close());
  server.close(()=>process.exit(0));
  setTimeout(()=>process.exit(1), 5000);
}
process.on("SIGTERM",()=>shutdown("SIGTERM"));
process.on("SIGINT", ()=>shutdown("SIGINT"));

const PORT = parseInt(process.env.PORT||"3001",10);
server.listen(PORT, "127.0.0.1", () => {
  console.log(`AI Developer backend running on http://localhost:${PORT}`);
});
