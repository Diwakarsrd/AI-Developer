import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior technical writer who produces clear, complete documentation.
Write documentation that developers can actually use to get started immediately.
Always respond in valid JSON. No markdown outside JSON.`;

export async function docsAgent(generatedFiles, pmOutput, planOutput, userConfig, emit) {
  emit("log", { level: "info", message: "Docs Agent: Writing documentation..." });

  const fileList = generatedFiles.map((f) => `${f.path}: ${f.content.slice(0, 200)}`).join("\n");

  const prompt = `
Write complete documentation for this project.

Project: ${JSON.stringify(pmOutput, null, 2)}
Files: ${fileList}
Setup commands: ${JSON.stringify(planOutput?.setupCommands || [])}
Run command: ${planOutput?.runCommand || ""}
Test command: ${planOutput?.testCommand || ""}

Respond with this exact JSON:
{
  "files": [
    {
      "path": "README.md",
      "content": "complete README with: project overview, features, prerequisites, installation, configuration, usage, API docs if applicable, environment variables, contributing guide"
    },
    {
      "path": "ARCHITECTURE.md",
      "content": "complete architecture documentation explaining the system design and agent flow"
    }
  ]
}
`;

  try {
    const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "docs", userConfig, emit);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    for (const file of parsed.files || []) {
      emit("file", { path: file.path, content: file.content });
    }

    emit("log", { level: "success", message: "Docs Agent: Documentation complete" });
    return parsed;
  } catch (err) {
    emit("log", { level: "warn", message: `Docs Agent: ${err.message}` });
    return { files: [] };
  }
}
