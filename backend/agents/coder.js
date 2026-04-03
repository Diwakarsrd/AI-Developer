import { generateWithFallback } from "../llm/router.js";
import { withChainOfThought }   from "./chainOfThought.js";
import { buildIndex, buildContext } from "../rag/codebaseRag.js";
import { buildOptimalContext }   from "../rag/contextManager.js";
import { getRelevantContext }    from "../memory/memory.js";

const SYSTEM = `You are a world-class software engineer with 15 years experience.
Write complete, production-ready code that works the first time.
Rules: full error handling, no TODOs, no placeholders, all imports used,
descriptive names, secure by default, every file complete.
Respond in valid JSON only.`;

export async function coderAgent(filePlan, pmOutput, userConfig, emit, existingFiles = []) {
  emit("log", { level:"info", message:"Coder Agent: Starting generation..." });

  const orderedFiles   = [...(filePlan.files||[])].sort((a,b)=>(a.order||0)-(b.order||0));
  const generatedFiles = [];
  const ragIndex       = existingFiles.length > 0 ? buildIndex(existingFiles) : null;
  const memContext     = getRelevantContext(pmOutput.description||"");
  const modelName      = userConfig.modelConfigs?.[userConfig.manualProvider]?.model || "default";

  for (const file of orderedFiles) {
    emit("log", { level:"info", message:`  Writing ${file.path}...` });

    const ragCtx = ragIndex ? buildContext(ragIndex, `${file.description} ${file.path}`, 1500) : "";
    const { context } = buildOptimalContext({
      systemPrompt: SYSTEM,
      previousFiles: generatedFiles,
      relevantContext: ragCtx + memContext,
      modelName,
    });

    const finalPrompt = `
Project: ${pmOutput.projectName||"Project"}
Stack: ${JSON.stringify(pmOutput.techStack||{})}
${context ? `\nContext:\n${context}\n` : ""}
Write file:
Path: ${file.path}
Purpose: ${file.description}
Dependencies: ${file.dependencies?.join(", ")||"none"}

Requirements: complete file, all error handling, no shortcuts.

Respond ONLY with JSON:
{"path":"${file.path}","content":"complete file content","confidence":0-100}`;

    try {
      const isComplex = (file.description||"").length > 40 || orderedFiles.indexOf(file) < 3;
      let raw;

      if (isComplex) {
        raw = await withChainOfThought(
          { generate:(p,s)=>generateWithFallback(p,s,"code",userConfig,emit) },
          `Write ${file.path}: ${file.description}`,
          SYSTEM, finalPrompt, emit
        );
      } else {
        raw = await generateWithFallback(finalPrompt, SYSTEM, "code", userConfig, emit);
      }

      const parsed = JSON.parse(raw.replace(/```json|```/g,"").trim());
      const conf   = parsed.confidence||70;
      emit("log", { level: conf>=85?"success":conf>=65?"info":"warn", message:`  ${file.path} — confidence ${conf}/100` });
      generatedFiles.push({ path:parsed.path, content:parsed.content });
      emit("file", { path:parsed.path, content:parsed.content });

    } catch(err) {
      emit("log", { level:"warn", message:`  Retrying ${file.path}...` });
      try {
        const raw = await generateWithFallback(
          `Write complete ${file.path} (${file.description}). JSON: {"path":"${file.path}","content":"..."}`,
          SYSTEM, "code", userConfig, emit
        );
        const parsed = JSON.parse(raw.replace(/```json|```/g,"").trim());
        generatedFiles.push({ path:parsed.path, content:parsed.content });
        emit("file", { path:parsed.path, content:parsed.content });
      } catch(e2) {
        emit("log", { level:"error", message:`  Skipped ${file.path}: ${e2.message}` });
      }
    }
  }

  emit("log", { level:"success", message:`Coder Agent: ${generatedFiles.length} files written` });
  return generatedFiles;
}
