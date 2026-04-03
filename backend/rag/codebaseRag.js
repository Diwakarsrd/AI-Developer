// Lightweight RAG (Retrieval Augmented Generation) for codebase context
// No vector DB needed — uses TF-IDF style similarity for zero-dependency matching
// For production: swap the similarity fn with an embedding API call

// Index a set of files for semantic search
export function buildIndex(files) {
  const index = [];

  for (const file of files) {
    if (!file.content || file.content.length < 20) continue;

    // Extract meaningful tokens from the file
    const tokens = tokenize(file.content);
    const functions = extractFunctions(file.content);
    const imports = extractImports(file.content);
    const comments = extractComments(file.content);

    index.push({
      path:        file.path,
      content:     file.content,
      tokens,
      functions,
      imports,
      comments,
      // Create a short summary for context injection
      summary:     summarizeFile(file),
    });
  }

  return index;
}

// Find the most relevant files for a given query
export function searchIndex(index, query, topK = 5) {
  if (!index || index.length === 0) return [];

  const queryTokens = tokenize(query);

  const scored = index.map(entry => ({
    ...entry,
    score: computeSimilarity(queryTokens, entry.tokens, entry.functions, query),
  }));

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter(e => e.score > 0);
}

// Build a context string from relevant files to inject into prompts
export function buildContext(index, query, maxTokens = 3000) {
  const relevant = searchIndex(index, query);
  if (relevant.length === 0) return "";

  let context = "EXISTING CODEBASE CONTEXT (use this for consistency):\n\n";
  let tokensUsed = 0;

  for (const file of relevant) {
    // Estimate token count (rough: 4 chars per token)
    const fileTokens = Math.ceil(file.content.length / 4);

    if (tokensUsed + fileTokens > maxTokens) {
      // Add just the summary if full content won't fit
      context += `// ${file.path} (summary): ${file.summary}\n`;
      continue;
    }

    context += `// === ${file.path} ===\n${file.content}\n\n`;
    tokensUsed += fileTokens;
  }

  return context;
}

// Smart context compression — extract only the most relevant parts of large files
export function compressFile(file, query, maxLines = 80) {
  const lines = file.content.split("\n");
  if (lines.length <= maxLines) return file.content;

  const queryTokens = new Set(tokenize(query));

  // Score each line by relevance to query
  const scoredLines = lines.map((line, i) => ({
    line, i,
    score: [...tokenize(line)].filter(t => queryTokens.has(t)).length,
  }));

  // Always include first 10 lines (imports, setup)
  const important = new Set(lines.slice(0, 10).map((_, i) => i));

  // Add high-scoring lines
  scoredLines
    .sort((a, b) => b.score - a.score)
    .slice(0, maxLines - 10)
    .forEach(({ i }) => important.add(i));

  const sorted = [...important].sort((a, b) => a - b);

  // Build compressed version with elipsis markers
  let result = "";
  let prev = -1;
  for (const idx of sorted) {
    if (idx > prev + 1) result += `\n// ... (${idx - prev - 1} lines omitted)\n`;
    result += lines[idx] + "\n";
    prev = idx;
  }

  return result;
}

// --- Helpers ---

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(t => t.length > 3 && !STOPWORDS.has(t));
}

function extractFunctions(content) {
  const matches = content.matchAll(/(?:function\s+(\w+)|const\s+(\w+)\s*=\s*(?:async\s*)?\(|(\w+)\s*\(.*\)\s*\{)/g);
  return [...matches].map(m => m[1] || m[2] || m[3]).filter(Boolean);
}

function extractImports(content) {
  const matches = content.matchAll(/(?:import|require)\s*.*?['"](.*?)['"]/g);
  return [...matches].map(m => m[1]).filter(Boolean);
}

function extractComments(content) {
  const matches = content.matchAll(/\/\/\s*(.+)|\/\*\*([\s\S]*?)\*\//g);
  return [...matches].map(m => (m[1] || m[2] || "").trim().slice(0, 100));
}

function summarizeFile(file) {
  const lines = file.content.split("\n").slice(0, 5).join(" ");
  const funcs = extractFunctions(file.content).slice(0, 5).join(", ");
  return `${file.path}: ${funcs ? `exports ${funcs}` : lines.slice(0, 100)}`;
}

function computeSimilarity(queryTokens, fileTokens, functions, rawQuery) {
  const querySet  = new Set(queryTokens);
  const fileSet   = new Set(fileTokens);
  const funcSet   = new Set(functions.map(f => f.toLowerCase()));

  // Token overlap score
  let score = 0;
  for (const t of querySet) {
    if (fileSet.has(t))  score += 1;
    if (funcSet.has(t))  score += 3; // Function name match is more valuable
  }

  // Bonus for filename match
  const queryWords = rawQuery.toLowerCase().split(/\s+/);
  // (file path not available in this scope, handled in caller)

  return score;
}

const STOPWORDS = new Set([
  "the","and","for","are","but","not","you","all","can","has","have",
  "this","that","with","from","they","been","were","will","when","what",
  "which","there","their","about","would","could","should","than","then",
  "into","your","also","more","some","just","over","only","both","each",
  "function","const","return","import","export","class","async","await",
  "true","false","null","undefined","new","let","var",
]);
