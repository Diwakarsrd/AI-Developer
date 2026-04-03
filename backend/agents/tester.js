import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior QA engineer who writes thorough test suites.
Write complete, runnable tests. Cover happy paths, edge cases, and error conditions.
Always respond in valid JSON. No markdown outside JSON.`;

export async function testerAgent(generatedFiles, pmOutput, userConfig, emit) {
  emit("log", { level: "info", message: "Tester Agent: Writing tests..." });

  const codeContext = generatedFiles
    .map((f) => `// ${f.path}\n${f.content}`)
    .join("\n\n---\n\n");

  const prompt = `
Project:
${JSON.stringify(pmOutput, null, 2)}

Source code:
${codeContext}

Write a complete test file for this project.

Respond with this exact JSON:
{
  "path": "test.js",
  "content": "complete test file using Node.js built-in assert module, no external test runners needed",
  "testCases": [
    { "name": "test name", "description": "what it tests" }
  ]
}

Use only Node.js built-in modules (assert, fs, http). No Jest or Mocha.
Test the core logic and main functions.
`;

  try {
    const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "test", userConfig, emit);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    emit("file", { path: parsed.path, content: parsed.content });
    emit("log", { level: "success", message: `Tester Agent: Generated ${parsed.testCases?.length || 0} test cases` });
    return parsed;
  } catch (err) {
    emit("log", { level: "warn", message: `Tester Agent: ${err.message}` });
    return null;
  }
}
