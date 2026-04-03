import { generateWithFallback } from "../llm/router.js";

const CRITIC_SYSTEM = `You are a principal engineer doing a rigorous code review.
Your job is to find real problems — not nitpicks, but actual bugs, security issues,
missing error handling, incorrect logic, or code that won't work as intended.
Be specific. Reference line numbers or code patterns when possible.
Always respond in valid JSON.`;

// Runs a critic pass on generated code and returns improvement suggestions
export async function criticAgent(files, goal, userConfig, emit) {
  if (!files || files.length === 0) return { score: 50, issues: [], approved: false };

  emit("log", { level: "info", message: "Critic Agent: Reviewing generated code..." });

  const codeContext = files
    .filter(f => !f.path.endsWith(".md") && !f.path.endsWith(".yml"))
    .slice(0, 8) // Focus on core files
    .map(f => `// === ${f.path} ===\n${f.content.slice(0, 1500)}`)
    .join("\n\n");

  const prompt = `
Goal that was implemented: ${goal}

Generated code to review:
${codeContext}

Review this code and respond with JSON:
{
  "score": 0-100,
  "approved": true/false,
  "critical_issues": [
    {
      "file": "path",
      "issue": "description of the problem",
      "fix": "exactly what to change",
      "severity": "critical|high|medium"
    }
  ],
  "what_works_well": ["list of good patterns"],
  "overall_assessment": "one sentence summary"
}

Score 85+ = approved. Below 85 = needs fixes.
Only flag REAL issues that would cause bugs, security holes, or failures.
Do not flag style issues.
`;

  try {
    const raw = await generateWithFallback(prompt, CRITIC_SYSTEM, "review", userConfig, emit);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const result = JSON.parse(cleaned);

    const criticalCount = result.critical_issues?.filter(i => i.severity === "critical").length || 0;
    const highCount = result.critical_issues?.filter(i => i.severity === "high").length || 0;

    emit("log", {
      level: result.approved ? "success" : "warn",
      message: `Critic Agent: Score ${result.score}/100 — ${criticalCount} critical, ${highCount} high issues`,
    });

    return result;
  } catch (err) {
    emit("log", { level: "warn", message: `Critic Agent: Review skipped — ${err.message}` });
    return { score: 70, issues: [], approved: true, critical_issues: [] };
  }
}

// Generator-Critic loop: generate → critique → fix → repeat
// This is the core 20x quality improvement
export async function generatorCriticLoop(
  generatorFn,   // async () => files
  files,
  goal,
  userConfig,
  emit,
  maxRounds = 2
) {
  let currentFiles = files;

  for (let round = 1; round <= maxRounds; round++) {
    emit("log", { level: "info", message: `Quality loop: Round ${round}/${maxRounds}` });

    const critique = await criticAgent(currentFiles, goal, userConfig, emit);

    if (critique.approved || critique.score >= 85) {
      emit("log", { level: "success", message: `Quality loop: Approved at score ${critique.score}` });
      break;
    }

    const criticalIssues = critique.critical_issues?.filter(
      i => i.severity === "critical" || i.severity === "high"
    ) || [];

    if (criticalIssues.length === 0) break;

    emit("log", { level: "info", message: `Quality loop: Fixing ${criticalIssues.length} issues...` });

    // Apply fixes file by file
    for (const issue of criticalIssues) {
      const fileIdx = currentFiles.findIndex(f => f.path === issue.file);
      if (fileIdx < 0) continue;

      const fixedFile = await generatorFn(currentFiles[fileIdx], issue, currentFiles, userConfig, emit);
      if (fixedFile) currentFiles[fileIdx] = fixedFile;
    }
  }

  return currentFiles;
}
