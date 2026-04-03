// Smart context compression and selection
// Prevents hitting token limits while keeping the most useful context

const MODEL_TOKEN_LIMITS = {
  "gpt-4o":              128_000,
  "gpt-4o-mini":          128_000,
  "gpt-4-turbo":         128_000,
  "claude-3-opus":       200_000,
  "claude-3-sonnet":     200_000,
  "claude-3-haiku":      200_000,
  "gemini-1.5-pro":    1_000_000,
  "gemini-1.5-flash":  1_000_000,
  "llama3-70b-8192":       8_192,
  "llama3-8b-8192":        8_192,
  "mixtral-8x7b-32768":   32_768,
  "deepseek-coder":       32_768,
  "mistral-large":        32_768,
  "default":              16_000,
};

// Rough token estimator — 4 chars per token is the accepted rule of thumb
export function estimateTokens(text) {
  return Math.ceil((text || "").length / 4);
}

// Get safe context budget for a model (leave 4K for the response)
export function getContextBudget(modelName) {
  const limit = MODEL_TOKEN_LIMITS[modelName] || MODEL_TOKEN_LIMITS.default;
  return Math.floor(limit * 0.75); // Use 75% for safety
}

// Build an optimally sized context for a prompt
// Ensures system prompt + context + user prompt fits within the model's limit
export function buildOptimalContext({
  systemPrompt = "",
  previousFiles = [],
  relevantContext = "",
  userPrompt = "",
  modelName = "default",
  prioritizeRecent = true,
}) {
  const budget = getContextBudget(modelName);
  const reservedForPrompt = estimateTokens(systemPrompt) + estimateTokens(userPrompt) + 500;
  let remainingBudget = budget - reservedForPrompt;

  if (remainingBudget <= 0) {
    // Prompt itself is too large — truncate the user prompt
    return { context: "", truncated: true };
  }

  // Add relevant context first (RAG results)
  let context = "";
  if (relevantContext) {
    const ragTokens = estimateTokens(relevantContext);
    if (ragTokens <= remainingBudget * 0.3) {
      context += relevantContext + "\n\n";
      remainingBudget -= ragTokens;
    } else {
      // Truncate RAG context
      const maxChars = remainingBudget * 0.3 * 4;
      context += relevantContext.slice(0, maxChars) + "\n\n";
      remainingBudget -= estimateTokens(context);
    }
  }

  // Add previous files with smart truncation
  const files = prioritizeRecent ? [...previousFiles].reverse() : previousFiles;
  const includedFiles = [];
  let fileContext = "";

  for (const file of files) {
    const fileStr = `// ${file.path}\n${file.content}`;
    const fileTokens = estimateTokens(fileStr);

    if (fileTokens <= remainingBudget) {
      includedFiles.push(file.path);
      fileContext = fileStr + "\n\n---\n\n" + fileContext;
      remainingBudget -= fileTokens;
    } else if (remainingBudget > 200) {
      // Include a truncated version
      const maxChars = remainingBudget * 4;
      const truncated = file.content.slice(0, maxChars);
      fileContext = `// ${file.path} (truncated)\n${truncated}\n\n---\n\n` + fileContext;
      remainingBudget = 0;
      break;
    }
  }

  context += fileContext;

  return {
    context: context.trim(),
    includedFiles,
    tokenEstimate: estimateTokens(context),
    truncated: files.length > includedFiles.length,
  };
}

// Progressively summarize a large file to fit in context
export function summarizeLargeFile(content, targetTokens = 500) {
  const lines = content.split("\n");
  if (estimateTokens(content) <= targetTokens) return content;

  // Keep: imports, exports, function signatures, class definitions, comments
  const important = lines.filter(line => {
    const t = line.trim();
    return (
      t.startsWith("import ")     ||
      t.startsWith("export ")     ||
      t.startsWith("module.")     ||
      t.startsWith("const ")      ||
      t.startsWith("function ")   ||
      t.startsWith("class ")      ||
      t.startsWith("async ")      ||
      t.startsWith("//")          ||
      t.startsWith("/*")          ||
      t.startsWith(" *")          ||
      t.includes("=>")            ||
      t.endsWith("{")
    );
  });

  return important.join("\n") + "\n// ... (body omitted for brevity)";
}
