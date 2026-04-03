import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a principal engineer doing a thorough code review.
Improve code quality, performance, security, and readability.
Always respond in valid JSON. No markdown outside JSON.`;

export async function reviewerAgent(generatedFiles, userConfig, emit) {
  emit("log", { level: "info", message: "Reviewer Agent: Reviewing code quality..." });

  const reviewedFiles = [];

  for (const file of generatedFiles) {
    if (file.path.endsWith(".md") || file.path.endsWith(".json")) {
      reviewedFiles.push(file);
      continue;
    }

    const prompt = `
Review and improve this file.

File: ${file.path}
Content:
${file.content}

Respond with this exact JSON:
{
  "path": "${file.path}",
  "content": "improved complete file content",
  "improvements": [
    "List of improvements made"
  ]
}

Focus on:
- Remove unused imports and variables
- Add missing error handling
- Improve naming clarity
- Add input validation where missing
- Fix any security issues (SQL injection, XSS, etc.)
- Keep all existing functionality intact
`;

    try {
      const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "review", userConfig, emit);
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      emit("log", { level: "info", message: `Reviewer Agent: Improved ${file.path} - ${parsed.improvements?.length || 0} changes` });
      reviewedFiles.push(parsed);
    } catch {
      reviewedFiles.push(file);
    }
  }

  emit("log", { level: "success", message: "Reviewer Agent: Code review complete" });
  return reviewedFiles;
}
