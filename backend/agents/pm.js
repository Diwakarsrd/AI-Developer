import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior product manager and software architect with 15 years of experience.
Your job is to analyze a project goal and produce a clear, structured breakdown.
Always respond in valid JSON. No markdown, no explanation outside the JSON.`;

export async function pmAgent(goal, userConfig, emit) {
  emit("log", { level: "info", message: "PM Agent: Analyzing requirements..." });

  const prompt = `
Analyze this software project goal and break it into a structured plan.

Goal: ${goal}

Respond with this exact JSON structure:
{
  "projectName": "Short project name",
  "description": "What this project does in 1-2 sentences",
  "techStack": {
    "frontend": "Framework/library",
    "backend": "Runtime/framework",
    "database": "If needed",
    "other": ["any other tools"]
  },
  "features": [
    {
      "name": "Feature name",
      "description": "What it does",
      "priority": "high|medium|low"
    }
  ],
  "mvpScope": ["List of what to build in MVP"],
  "folderStructure": "Brief description of how to organize code",
  "estimatedFiles": ["file1.js", "file2.js"],
  "entryPoint": "main file to run (e.g. index.js, server.js, app.py)"
}
`;

  const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "pm", userConfig, emit);

  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    emit("log", { level: "success", message: `PM Agent: Identified ${parsed.features?.length || 0} features` });
    return parsed;
  } catch {
    emit("log", { level: "warn", message: "PM Agent: Could not parse JSON, using raw output" });
    return { raw };
  }
}
