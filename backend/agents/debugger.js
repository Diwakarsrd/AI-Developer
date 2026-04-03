import { generateWithFallback } from "../llm/router.js";
import { withLightCoT }         from "./chainOfThought.js";

const SYSTEM = `You are an expert debugger. Fix real runtime errors precisely.
Read error messages carefully, find the root cause, fix it completely.
Never introduce new bugs. Respond in valid JSON only.`;

export async function debuggerAgent(error, failedFile, allFiles, userConfig, emit) {
  emit("log", { level:"info", message:`Debugger: Fixing ${failedFile.path}...` });

  const context = allFiles
    .filter(f=>f.path!==failedFile.path).slice(0,5)
    .map(f=>`// ${f.path}\n${f.content.slice(0,600)}`).join("\n\n");

  const prompt = `Fix this error.

ERROR:
${error}

FAILING FILE (${failedFile.path}):
${failedFile.content}

CONTEXT:
${context}

Find the ROOT CAUSE. Respond:
{"path":"${failedFile.path}","content":"complete fixed file","rootCause":"what was wrong","fix":"what changed","confidence":0-100}`;

  try {
    const gen = { generate:(p,s)=>generateWithFallback(p,s,"debug",userConfig,emit) };
    const raw = await withLightCoT(gen, SYSTEM, prompt);
    const p   = JSON.parse(raw.replace(/```json|```/g,"").trim());
    emit("log", { level:"success", message:`Debugger: ${p.fix||"Fixed"}` });
    return p;
  } catch(err) {
    emit("log", { level:"error", message:`Debugger: ${err.message}` });
    return failedFile;
  }
}

// Self-healing loop — run → real error → fix → run again
export async function selfHealingLoop(files, executeCodeFn, userConfig, emit, maxAttempts=5) {
  let current  = [...files];
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts++;
    emit("log", { level:"info", message:`Self-heal attempt ${attempts}/${maxAttempts}` });

    const result = await executeCodeFn(current, emit);
    if (result.success) {
      emit("log", { level:"success", message:`Tests passed on attempt ${attempts}` });
      return { files:current, attempts, success:true };
    }

    if (!result.error) break;
    emit("log", { level:"warn", message:`Error: ${result.error.slice(0,150)}` });

    const failedFile = findFailedFile(result.error, current) || current[0];
    if (!failedFile) break;

    const fixed = await debuggerAgent(result.error, failedFile, current, userConfig, emit);
    const idx   = current.findIndex(f=>f.path===failedFile.path);
    if (idx>=0) { current[idx]=fixed; emit("file",{ path:fixed.path, content:fixed.content }); }
  }

  return { files:current, attempts, success:false };
}

function findFailedFile(err, files) {
  for (const f of files) {
    const name = f.path.split("/").pop();
    if (err.includes(f.path)||err.includes(name)) return f;
  }
  return files.find(f=>["server.js","app.js","index.js","main.js"].includes(f.path.split("/").pop()));
}
