import { generateWithFallback } from "../llm/router.js";

const SYSTEM_PROMPT = `You are a senior application security engineer (AppSec).
Identify and fix real security vulnerabilities. Be specific and accurate.
Always respond in valid JSON. No markdown outside JSON.`;

export async function securityAgent(generatedFiles, userConfig, emit) {
  emit("log", { level: "info", message: "Security Agent: Scanning for vulnerabilities..." });

  const codeContext = generatedFiles
    .filter((f) => !f.path.endsWith(".md"))
    .map((f) => `// ${f.path}\n${f.content}`)
    .join("\n\n---\n\n");

  const prompt = `
Scan this codebase for security vulnerabilities and produce a report.

Code:
${codeContext}

Respond with this exact JSON:
{
  "vulnerabilities": [
    {
      "severity": "critical|high|medium|low",
      "file": "path/to/file",
      "line": "approximate line or description",
      "type": "XSS|SQLi|CSRF|AuthBypass|InfoLeak|etc",
      "description": "What the vulnerability is",
      "fix": "How to fix it"
    }
  ],
  "securityScore": 0,
  "recommendations": ["General security recommendations"],
  "fixedFiles": [
    {
      "path": "file path",
      "content": "complete file with fixes applied"
    }
  ]
}

securityScore is 0-100 where 100 is fully secure.
Only include fixedFiles for files that actually have vulnerabilities.
`;

  try {
    const raw = await generateWithFallback(prompt, SYSTEM_PROMPT, "security", userConfig, emit);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    const critical = parsed.vulnerabilities?.filter((v) => v.severity === "critical").length || 0;
    const high = parsed.vulnerabilities?.filter((v) => v.severity === "high").length || 0;

    emit("log", {
      level: critical > 0 ? "error" : high > 0 ? "warn" : "success",
      message: `Security Agent: Score ${parsed.securityScore}/100 - ${critical} critical, ${high} high issues`,
    });

    return parsed;
  } catch (err) {
    emit("log", { level: "warn", message: `Security Agent: ${err.message}` });
    return { vulnerabilities: [], securityScore: 50, recommendations: [], fixedFiles: [] };
  }
}
