import { execFile, exec } from "child_process";
import { writeFileSync, mkdirSync, rmSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";

const SANDBOX_TIMEOUT_MS = 15_000; // 15 seconds max
const SANDBOX_DIR = join(tmpdir(), "ai-dev-sandbox");

// Ensure sandbox directory exists
try { mkdirSync(SANDBOX_DIR, { recursive: true }); } catch {}

// Writes files to a temp directory and executes the entry point
// Returns { success, output, error, exitCode }
export async function executeInSandbox(files, entryPoint = null, emit) {
  const runId  = randomUUID().slice(0, 8);
  const runDir = join(SANDBOX_DIR, runId);

  try {
    mkdirSync(runDir, { recursive: true });

    // Write all files
    for (const file of files) {
      if (!file.path || !file.content) continue;
      const fullPath = join(runDir, file.path);
      const dir = fullPath.split("/").slice(0, -1).join("/");
      try { mkdirSync(dir, { recursive: true }); } catch {}
      writeFileSync(fullPath, file.content, "utf8");
    }

    // Auto-detect entry point if not provided
    const entry = entryPoint || detectEntryPoint(files);
    if (!entry) {
      return { success: false, output: "", error: "No entry point found", exitCode: 1 };
    }

    if (emit) emit("log", { level: "info", message: `Execution: Running ${entry}...` });

    // Install deps if package.json present
    const hasPkg = files.some(f => f.path === "package.json" || f.path.endsWith("/package.json"));
    if (hasPkg) {
      await runCommand("npm", ["install", "--quiet", "--no-audit", "--prefer-offline"], runDir, 30_000);
    }

    // Run the code
    const result = await runScript(entry, runDir, SANDBOX_TIMEOUT_MS);

    if (emit) {
      emit("log", {
        level: result.success ? "success" : "error",
        message: `Execution: ${result.success ? "Passed" : "Failed"} — exit ${result.exitCode}`,
      });
      if (result.output) emit("log", { level: "info", message: result.output.slice(0, 500) });
      if (result.error)  emit("log", { level: "error", message: result.error.slice(0, 500) });
    }

    return result;
  } catch (err) {
    return { success: false, output: "", error: err.message, exitCode: 1 };
  } finally {
    // Clean up
    try { rmSync(runDir, { recursive: true, force: true }); } catch {}
  }
}

// Run a test file if present
export async function executeTests(files, emit) {
  const testFile = files.find(f =>
    f.path.includes("test") || f.path.includes("spec") || f.path === "test.js"
  );

  if (!testFile) {
    return { success: true, output: "No tests found", error: "", exitCode: 0 };
  }

  return executeInSandbox(files, testFile.path, emit);
}

// Detect which file to run
function detectEntryPoint(files) {
  const priorities = [
    "server.js", "app.js", "index.js", "main.js",
    "src/server.js", "src/app.js", "src/index.js", "src/main.js",
    "test.js", "tests/index.js",
  ];

  for (const p of priorities) {
    if (files.some(f => f.path === p)) return p;
  }

  // Look for package.json main field
  const pkg = files.find(f => f.path === "package.json");
  if (pkg) {
    try {
      const parsed = JSON.parse(pkg.content);
      if (parsed.main) return parsed.main;
      if (parsed.scripts?.start) {
        const match = parsed.scripts.start.match(/node\s+(.+\.js)/);
        if (match) return match[1];
      }
    } catch {}
  }

  // Fall back to first JS file
  const jsFile = files.find(f => f.path.endsWith(".js"));
  return jsFile?.path || null;
}

function runCommand(cmd, args, cwd, timeout = 30_000) {
  return new Promise((resolve) => {
    const proc = execFile(cmd, args, {
      cwd, timeout,
      env: { ...process.env, NODE_ENV: "test" },
    }, (err) => {
      resolve(!err);
    });
    // Kill after timeout
    setTimeout(() => { try { proc.kill(); } catch {} resolve(false); }, timeout);
  });
}

function runScript(scriptPath, cwd, timeout) {
  return new Promise((resolve) => {
    let output = "";
    let error  = "";

    const proc = exec(`node "${scriptPath}"`, {
      cwd, timeout,
      env: {
        ...process.env,
        NODE_ENV: "test",
        PORT: "0",         // Don't bind to real port
        NODE_OPTIONS: "--max-old-space-size=256",
      },
    });

    proc.stdout?.on("data", d => { output += d; });
    proc.stderr?.on("data", d => { error  += d; });

    proc.on("close", (code) => {
      resolve({
        success: code === 0,
        output: output.trim(),
        error:  error.trim(),
        exitCode: code,
      });
    });

    proc.on("error", (err) => {
      resolve({ success: false, output: "", error: err.message, exitCode: 1 });
    });

    // Hard kill after timeout
    setTimeout(() => {
      try { proc.kill("SIGKILL"); } catch {}
      resolve({
        success: false, output: output.trim(),
        error: `Execution timed out after ${timeout / 1000}s`,
        exitCode: 124,
      });
    }, timeout);
  });
}
