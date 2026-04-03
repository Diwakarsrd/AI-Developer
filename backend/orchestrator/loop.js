import { pmAgent }        from "../agents/pm.js";
import { plannerAgent }   from "../agents/planner.js";
import { coderAgent }     from "../agents/coder.js";
import { testerAgent }    from "../agents/tester.js";
import { debuggerAgent, selfHealingLoop } from "../agents/debugger.js";
import { reviewerAgent }  from "../agents/reviewer.js";
import { securityAgent }  from "../agents/security.js";
import { devopsAgent }    from "../agents/devops.js";
import { docsAgent }      from "../agents/docs.js";
import { criticAgent, generatorCriticLoop } from "../agents/critic.js";
import { executeInSandbox, executeTests }   from "../execution/sandbox.js";
import { rememberSuccess, rememberFailure, getBestModelForTask } from "../memory/memory.js";

export async function runOrchestrator(goal, userConfig, emit) {
  const startTime = Date.now();
  emit("phase", { phase:"start",  message:"Starting AI Developer..." });
  emit("log",   { level:"info",   message:`Goal: ${goal}` });

  // Upgrade userConfig with memory-based model routing
  const smartConfig = applyMemoryRouting(userConfig);

  try {
    // ── PHASE 1: Requirements ──────────────────────────────────────────────
    emit("phase", { phase:"pm", message:"Analyzing requirements" });
    const pmOutput = await pmAgent(goal, smartConfig, emit);

    // ── PHASE 2: Architecture ─────────────────────────────────────────────
    emit("phase", { phase:"plan", message:"Designing architecture" });
    const planOutput = await plannerAgent(pmOutput, smartConfig, emit);

    // ── PHASE 3: Code Generation with CoT ─────────────────────────────────
    emit("phase", { phase:"code", message:"Writing code" });
    let generatedFiles = await coderAgent(planOutput, pmOutput, smartConfig, emit, []);

    // ── PHASE 4: Critic-Generator Loop (20x quality) ─────────────────────
    // Generator writes → Critic finds real bugs → Generator fixes → repeat
    if (smartConfig.agents?.reviewer !== false && generatedFiles.length > 0) {
      emit("phase", { phase:"review", message:"Quality loop: critic reviewing..." });
      generatedFiles = await generatorCriticLoop(
        async (file, issue, allFiles, cfg, emitFn) => {
          // Fix the specific file based on critic's feedback
          return await debuggerAgent(
            `Code review issue: ${issue.issue}\nSuggested fix: ${issue.fix}`,
            file, allFiles, cfg, emitFn
          );
        },
        generatedFiles, goal, smartConfig, emit, 2
      );
    }

    // ── PHASE 5: Tests ────────────────────────────────────────────────────
    if (smartConfig.agents?.tester !== false) {
      emit("phase", { phase:"test", message:"Generating tests" });
      const testFile = await testerAgent(generatedFiles, pmOutput, smartConfig, emit);
      if (testFile) generatedFiles.push(testFile);
    }

    // ── PHASE 6: Real Execution + Self-Healing Loop ───────────────────────
    // This is what makes it 20x: actually run the code and fix real errors
    if (smartConfig.agents?.debugger !== false) {
      emit("phase", { phase:"debug", message:"Running code & self-healing..." });

      const healResult = await selfHealingLoop(
        generatedFiles,
        async (files, emitFn) => {
          // Try to execute tests first, fall back to running the entry point
          const testResult = await executeTests(files, emitFn);
          if (testResult.exitCode !== 124) return testResult; // 124 = timeout
          return executeInSandbox(files, null, emitFn);
        },
        smartConfig,
        emit,
        smartConfig.autoLoop ? 5 : 3
      );

      generatedFiles = healResult.files;

      if (healResult.success) {
        emit("log", { level:"success", message:`Code runs clean after ${healResult.attempts} attempt(s)` });
      } else {
        emit("log", { level:"warn", message:`Code could not be automatically verified (manual review needed)` });
      }
    }

    // ── PHASE 7: Security Scan ────────────────────────────────────────────
    if (smartConfig.agents?.security !== false) {
      emit("phase", { phase:"security", message:"Security scan" });
      const secResult = await securityAgent(generatedFiles, smartConfig, emit);
      emit("security", secResult);

      // Apply security fixes automatically
      for (const fixed of secResult.fixedFiles || []) {
        const idx = generatedFiles.findIndex(f => f.path === fixed.path);
        if (idx >= 0) { generatedFiles[idx] = fixed; emit("file", fixed); }
      }
    }

    // ── PHASE 8: DevOps ───────────────────────────────────────────────────
    if (smartConfig.agents?.devops !== false) {
      emit("phase", { phase:"devops", message:"Creating deployment configs" });
      const devopsOutput = await devopsAgent(generatedFiles, pmOutput, smartConfig, emit);
      for (const f of devopsOutput.files || []) generatedFiles.push(f);
    }

    // ── PHASE 9: Docs ─────────────────────────────────────────────────────
    if (smartConfig.agents?.docs !== false) {
      emit("phase", { phase:"docs", message:"Writing documentation" });
      const docsOutput = await docsAgent(generatedFiles, pmOutput, planOutput, smartConfig, emit);
      for (const f of docsOutput.files || []) generatedFiles.push(f);
    }

    // ── DONE ──────────────────────────────────────────────────────────────
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

    // Remember this success for future routing improvements
    rememberSuccess(
      goal,
      pmOutput.techStack ? Object.values(pmOutput.techStack).join("+") : "unknown",
      generatedFiles.length,
      smartConfig.manualProvider || "auto",
      "code"
    );

    emit("phase",    { phase:"complete", message:"Done" });
    emit("complete", {
      files:         generatedFiles,
      pmOutput,
      planOutput,
      elapsed,
      fileCount:     generatedFiles.length,
      setupCommands: planOutput?.setupCommands || [],
      runCommand:    planOutput?.runCommand    || "",
    });

    return { success:true, files:generatedFiles };

  } catch(err) {
    rememberFailure(goal, smartConfig.manualProvider || "auto", "code", err.constructor.name);
    emit("error", { message: err.message });
    throw err;
  }
}

// Apply memory-learned routing — use providers that have historically worked best
function applyMemoryRouting(userConfig) {
  if (userConfig.mode !== "auto") return userConfig;

  const taskTypes = ["pm","plan","code","test","debug","review","security","devops","docs"];
  const newRouting = { ...userConfig.routing };
  const available  = Object.keys(userConfig.apiKeys || {}).filter(k => userConfig.apiKeys[k]);

  if (available.length === 0) return userConfig;

  for (const task of taskTypes) {
    const best = getBestModelForTask(task, available, newRouting[task]);
    if (best !== newRouting[task]) {
      newRouting[task] = best;
    }
  }

  return { ...userConfig, routing: newRouting };
}
