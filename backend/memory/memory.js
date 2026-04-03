import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { homedir } from "os";

// Memory persists in user's home directory — survives app restarts
const MEMORY_DIR  = join(homedir(), ".ai-developer", "memory");
const MEMORY_FILE = join(MEMORY_DIR, "memory.json");

try { mkdirSync(MEMORY_DIR, { recursive: true }); } catch {}

function loadMemory() {
  try {
    return JSON.parse(readFileSync(MEMORY_FILE, "utf8"));
  } catch {
    return {
      patterns: [],        // What worked well
      failures: [],        // What failed and why
      preferences: {},     // User preferences learned over time
      projectContext: {},  // Per-project memory
      successRate: {},     // Track which LLMs succeed per task type
      lastUpdated: null,
    };
  }
}

function saveMemory(mem) {
  try {
    writeFileSync(MEMORY_FILE, JSON.stringify(mem, null, 2), "utf8");
  } catch {}
}

// Record a successful generation
export function rememberSuccess(goal, techStack, fileCount, model, taskType) {
  const mem = loadMemory();

  mem.patterns.push({
    goal:      goal.slice(0, 100),
    techStack,
    fileCount,
    model,
    taskType,
    timestamp: Date.now(),
  });

  // Track model success rate per task type
  if (!mem.successRate[taskType]) mem.successRate[taskType] = {};
  if (!mem.successRate[taskType][model]) mem.successRate[taskType][model] = { wins: 0, total: 0 };
  mem.successRate[taskType][model].wins++;
  mem.successRate[taskType][model].total++;

  // Keep last 50 patterns
  mem.patterns = mem.patterns.slice(-50);
  mem.lastUpdated = Date.now();

  saveMemory(mem);
}

// Record a failure to learn from it
export function rememberFailure(goal, model, taskType, errorType) {
  const mem = loadMemory();

  mem.failures.push({ goal: goal.slice(0, 100), model, taskType, errorType, timestamp: Date.now() });
  mem.failures = mem.failures.slice(-20);

  if (!mem.successRate[taskType]) mem.successRate[taskType] = {};
  if (!mem.successRate[taskType][model]) mem.successRate[taskType][model] = { wins: 0, total: 0 };
  mem.successRate[taskType][model].total++;

  saveMemory(mem);
}

// Get best model for a task based on history
export function getBestModelForTask(taskType, availableModels, defaultModel) {
  const mem = loadMemory();
  const rates = mem.successRate[taskType];
  if (!rates) return defaultModel;

  let bestModel = defaultModel;
  let bestRate  = 0;

  for (const [model, stats] of Object.entries(rates)) {
    if (!availableModels.includes(model)) continue;
    if (stats.total < 3) continue; // Need at least 3 data points
    const rate = stats.wins / stats.total;
    if (rate > bestRate) { bestRate = rate; bestModel = model; }
  }

  return bestModel;
}

// Get relevant past patterns to inject as context
export function getRelevantContext(goal) {
  const mem = loadMemory();
  const goalLower = goal.toLowerCase();

  // Find similar successful projects
  const relevant = mem.patterns
    .filter(p => {
      const words = goalLower.split(" ");
      const patternLower = p.goal.toLowerCase();
      return words.some(w => w.length > 4 && patternLower.includes(w));
    })
    .slice(-3)
    .map(p => `Previously built: "${p.goal}" using ${p.techStack} (${p.fileCount} files, worked well)`);

  if (relevant.length === 0) return "";

  return `\nLearned from past successful builds:\n${relevant.join("\n")}\n`;
}

// Remember user preference
export function rememberPreference(key, value) {
  const mem = loadMemory();
  mem.preferences[key] = { value, timestamp: Date.now() };
  saveMemory(mem);
}

// Get a remembered preference
export function getPreference(key, defaultValue = null) {
  const mem = loadMemory();
  return mem.preferences[key]?.value ?? defaultValue;
}

// Store project-specific context (e.g., "this project uses PostgreSQL not SQLite")
export function rememberProjectFact(projectName, fact) {
  const mem = loadMemory();
  if (!mem.projectContext[projectName]) mem.projectContext[projectName] = [];
  mem.projectContext[projectName].push({ fact, timestamp: Date.now() });
  mem.projectContext[projectName] = mem.projectContext[projectName].slice(-20);
  saveMemory(mem);
}

export function getProjectFacts(projectName) {
  const mem = loadMemory();
  return (mem.projectContext[projectName] || []).map(f => f.fact);
}

// Get a summary of what the AI has learned
export function getMemorySummary() {
  const mem = loadMemory();
  return {
    totalBuilds:    mem.patterns.length,
    totalFailures:  mem.failures.length,
    preferences:    Object.keys(mem.preferences).length,
    lastUpdated:    mem.lastUpdated,
    topModels:      getTopModels(mem.successRate),
  };
}

function getTopModels(successRate) {
  const summary = {};
  for (const [task, models] of Object.entries(successRate)) {
    let best = null, bestRate = 0;
    for (const [model, stats] of Object.entries(models)) {
      if (stats.total >= 2) {
        const rate = stats.wins / stats.total;
        if (rate > bestRate) { bestRate = rate; best = model; }
      }
    }
    if (best) summary[task] = `${best} (${Math.round(bestRate * 100)}%)`;
  }
  return summary;
}
