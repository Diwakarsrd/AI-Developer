import { generateWithFallback } from "../llm/router.js";
import { buildIndex, buildContext } from "../rag/codebaseRag.js";
import { buildOptimalContext }      from "../rag/contextManager.js";

const SYSTEM = `You are a senior software engineer maintaining an existing codebase.
The user wants to modify specific files. You understand the full context.
Make targeted, precise changes — do not rewrite things that don't need changing.
Respond in valid JSON only.`;

// Refine existing generated code based on a follow-up instruction
export async function refineAgent(instruction, currentFiles, userConfig, emit) {
  emit("log", { level:"info", message:`Refine: "${instruction}"` });

  // Build RAG index of current files
  const ragIndex = buildIndex(currentFiles);
  const ragCtx   = buildContext(ragIndex, instruction, 2000);

  // Figure out which files are relevant to the instruction
  const relevantFiles = findRelevantFiles(instruction, currentFiles).slice(0, 6);

  const { context } = buildOptimalContext({
    systemPrompt:    SYSTEM,
    previousFiles:   relevantFiles,
    relevantContext: ragCtx,
    modelName:       userConfig.modelConfigs?.[userConfig.manualProvider]?.model || "default",
  });

  const prompt = `
The user wants to modify their project.

Instruction: "${instruction}"

Current codebase context:
${context}

Identify which files need to change and what changes to make.

Respond with JSON:
{
  "changes": [
    {
      "path": "file that needs changing",
      "content": "complete new content of the file",
      "change_summary": "what was changed and why"
    }
  ],
  "explanation": "brief explanation of what you did",
  "unchanged_files": ["list of files you intentionally did not change"]
}

Only include files that actually need changes. Do NOT include files that stay the same.
`;

  try {
    const raw    = await generateWithFallback(prompt, SYSTEM, "code", userConfig, emit);
    const parsed = JSON.parse(raw.replace(/```json|```/g,"").trim());

    const updatedFiles = [...currentFiles];
    for (const change of parsed.changes || []) {
      const idx = updatedFiles.findIndex(f => f.path === change.path);
      if (idx >= 0) {
        updatedFiles[idx] = { path:change.path, content:change.content };
        emit("file", { path:change.path, content:change.content });
        emit("log", { level:"success", message:`  Modified: ${change.path} — ${change.change_summary}` });
      } else {
        // New file
        updatedFiles.push({ path:change.path, content:change.content });
        emit("file", { path:change.path, content:change.content });
        emit("log", { level:"success", message:`  Created: ${change.path}` });
      }
    }

    emit("log", { level:"info", message:parsed.explanation || "Done" });
    return updatedFiles;

  } catch(err) {
    emit("log", { level:"error", message:`Refine failed: ${err.message}` });
    return currentFiles;
  }
}

function findRelevantFiles(instruction, files) {
  const words = new Set(
    instruction.toLowerCase().split(/\s+/).filter(w => w.length > 3)
  );

  return files
    .map(f => ({
      file: f,
      score: [...words].filter(w =>
        f.path.toLowerCase().includes(w) || f.content.toLowerCase().includes(w)
      ).length,
    }))
    .sort((a,b) => b.score - a.score)
    .map(x => x.file);
}
