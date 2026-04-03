import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior DevOps engineer.
Create complete deployment configurations for production use.
Always respond in valid JSON. No markdown outside JSON.`;

export async function devopsAgent(generatedFiles, pmOutput, userConfig, emit) {
  emit("log", { level: "info", message: "DevOps Agent: Creating deployment configs..." });

  const fileList = generatedFiles.map((f) => f.path).join(", ");
  const techStack = pmOutput.techStack || {};

  const prompt = `
Create deployment files for this project.

Project: ${pmOutput.projectName || "Project"}
Tech Stack: ${JSON.stringify(techStack)}
Files: ${fileList}
Run Command: ${pmOutput.runCommand || "node server.js"}

Respond with this exact JSON:
{
  "files": [
    {
      "path": "Dockerfile",
      "content": "complete Dockerfile"
    },
    {
      "path": "docker-compose.yml",
      "content": "complete docker-compose.yml"
    },
    {
      "path": ".github/workflows/ci.yml",
      "content": "complete GitHub Actions CI workflow"
    },
    {
      "path": ".env.example",
      "content": "all environment variables with example values"
    }
  ],
  "deployInstructions": [
    "Step by step deployment instructions"
  ]
}
`;

  try {
    const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "devops", userConfig, emit);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    for (const file of parsed.files || []) {
      emit("file", { path: file.path, content: file.content });
    }

    emit("log", { level: "success", message: `DevOps Agent: Created ${parsed.files?.length || 0} deployment files` });
    return parsed;
  } catch (err) {
    emit("log", { level: "warn", message: `DevOps Agent: ${err.message}` });
    return { files: [], deployInstructions: [] };
  }
}
