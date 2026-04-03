import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior software architect.
Your job is to produce a detailed implementation plan with exact file contents.
Always respond in valid JSON. Be precise and complete. No markdown outside JSON.`;

export async function plannerAgent(pmOutput, userConfig, emit) {
  emit("log", { level: "info", message: "Planner Agent: Designing implementation plan..." });

  const projectInfo = typeof pmOutput === "string" ? pmOutput : JSON.stringify(pmOutput, null, 2);

  const prompt = `
Based on this project analysis, create a detailed implementation plan.

Project Analysis:
${projectInfo}

Respond with this exact JSON structure:
{
  "files": [
    {
      "path": "relative/path/to/file.ext",
      "description": "What this file does",
      "dependencies": ["other files this needs"],
      "order": 1
    }
  ],
  "implementationOrder": ["file1", "file2"],
  "setupCommands": ["npm init -y", "npm install express"],
  "runCommand": "node server.js or npm start",
  "testCommand": "node test.js or npm test",
  "notes": ["Important implementation notes"]
}

Order files so dependencies come first. Include ALL files needed for a working project.
`;

  const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "plan", userConfig, emit);

  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    emit("log", { level: "success", message: `Planner Agent: Plan has ${parsed.files?.length || 0} files` });
    return parsed;
  } catch {
    emit("log", { level: "warn", message: "Planner Agent: Could not parse JSON" });
    return { raw };
  }
}
