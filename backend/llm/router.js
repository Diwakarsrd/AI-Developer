import { OpenAIProvider } from "./openai.js";
import { GeminiProvider } from "./gemini.js";
import { ClaudeProvider } from "./claude.js";
import { MistralProvider } from "./mistral.js";
import { CohereProvider } from "./cohere.js";
import { OllamaProvider } from "./ollama.js";
import { GroqProvider } from "./groq.js";
import { TogetherProvider } from "./together.js";
import { OpenRouterProvider } from "./openrouter.js";
import { SarvamProvider } from "./sarvam.js";
import { KrutrimProvider } from "./krutrim.js";
import { DeepSeekProvider } from "./deepseek.js";

// All supported providers with metadata
export const PROVIDERS = {
  openai: {
    label: "OpenAI",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"],
    requiresKey: true,
    category: "global",
    getKey: "https://platform.openai.com/api-keys",
  },
  gemini: {
    label: "Google Gemini",
    models: ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro"],
    requiresKey: true,
    category: "global",
    getKey: "https://aistudio.google.com/app/apikey",
  },
  claude: {
    label: "Anthropic Claude",
    models: ["claude-3-haiku-20240307", "claude-3-sonnet-20240229", "claude-3-opus-20240229"],
    requiresKey: true,
    category: "global",
    getKey: "https://console.anthropic.com/settings/keys",
  },
  mistral: {
    label: "Mistral AI",
    models: ["mistral-small-latest", "mistral-medium-latest", "mistral-large-latest"],
    requiresKey: true,
    category: "global",
    getKey: "https://console.mistral.ai/api-keys/",
  },
  cohere: {
    label: "Cohere",
    models: ["command-r", "command-r-plus", "command"],
    requiresKey: true,
    category: "global",
    getKey: "https://dashboard.cohere.com/api-keys",
  },
  groq: {
    label: "Groq (Free Tier)",
    models: ["llama3-70b-8192", "llama3-8b-8192", "mixtral-8x7b-32768"],
    requiresKey: true,
    category: "global",
    getKey: "https://console.groq.com/keys",
    note: "Free tier available",
  },
  together: {
    label: "Together AI",
    models: ["meta-llama/Llama-3-70b-chat-hf", "deepseek-ai/deepseek-coder-33b-instruct", "mistralai/Mixtral-8x7B-Instruct-v0.1"],
    requiresKey: true,
    category: "global",
    getKey: "https://api.together.xyz/settings/api-keys",
    note: "Free credits on signup",
  },
  openrouter: {
    label: "OpenRouter",
    models: ["mistralai/mistral-7b-instruct:free", "nousresearch/nous-capybara-7b:free", "meta-llama/llama-3-8b-instruct:free"],
    requiresKey: true,
    category: "global",
    getKey: "https://openrouter.ai/keys",
    note: "Free models available",
  },
  deepseek: {
    label: "DeepSeek",
    models: ["deepseek-coder", "deepseek-chat"],
    requiresKey: true,
    category: "global",
    getKey: "https://platform.deepseek.com/api_keys",
    note: "Excellent for coding tasks",
  },
  sarvam: {
    label: "Sarvam AI (India)",
    models: ["sarvam-2b-v0.5"],
    requiresKey: true,
    category: "india",
    getKey: "https://www.sarvam.ai",
    note: "Indian languages: Hindi, Tamil, Telugu, Kannada and more",
  },
  krutrim: {
    label: "Krutrim AI (India)",
    models: ["Krutrim-spectre-v2"],
    requiresKey: true,
    category: "india",
    getKey: "https://cloud.olakrutrim.com",
    note: "By Ola, trained on Indian data",
  },
  ollama: {
    label: "Ollama (Local)",
    models: ["llama3", "llama3:8b", "llama3:70b", "codellama", "deepseek-coder", "mistral", "phi3"],
    requiresKey: false,
    category: "local",
    note: "Runs entirely on your machine. Install from ollama.ai",
  },
};

// Default smart routing per task type
const DEFAULT_ROUTING = {
  pm: "gemini",
  plan: "gemini",
  code: "openai",
  test: "claude",
  debug: "claude",
  review: "claude",
  devops: "gemini",
  docs: "gemini",
  security: "claude",
};

export function getLLM(provider, apiKey, config = {}) {
  switch (provider) {
    case "openai":
      return new OpenAIProvider(apiKey, config);
    case "gemini":
      return new GeminiProvider(apiKey, config);
    case "claude":
      return new ClaudeProvider(apiKey, config);
    case "mistral":
      return new MistralProvider(apiKey, config);
    case "cohere":
      return new CohereProvider(apiKey, config);
    case "groq":
      return new GroqProvider(apiKey, config);
    case "together":
      return new TogetherProvider(apiKey, config);
    case "openrouter":
      return new OpenRouterProvider(apiKey, config);
    case "deepseek":
      return new DeepSeekProvider(apiKey, config);
    case "sarvam":
      return new SarvamProvider(apiKey, config);
    case "krutrim":
      return new KrutrimProvider(apiKey, config);
    case "ollama":
      return new OllamaProvider(config);
    default:
      throw new Error(`Unknown provider: "${provider}"`);
  }
}

// Selects model for a given task respecting user config
export function getModelForTask(taskType, userConfig) {
  const { mode, manualProvider, manualApiKey, apiKeys, routing, modelConfigs } = userConfig;

  if (mode === "manual") {
    const config = modelConfigs?.[manualProvider] || {};
    return getLLM(manualProvider, manualApiKey, config);
  }

  // Auto mode - use routing table or defaults
  const routingTable = { ...DEFAULT_ROUTING, ...routing };
  const provider = routingTable[taskType] || "openai";
  const apiKey = apiKeys?.[provider] || null;
  const config = modelConfigs?.[provider] || {};

  return getLLM(provider, apiKey, config);
}

// Attempt generation with automatic fallback to next configured provider
export async function generateWithFallback(prompt, systemPrompt, taskType, userConfig, emit) {
  const { apiKeys = {}, fallbackChain = [] } = userConfig;

  // Build ordered list of providers to try
  const primaryLLM = getModelForTask(taskType, userConfig);
  const providersToTry = [primaryLLM];

  for (const fallbackProvider of fallbackChain) {
    const key = apiKeys[fallbackProvider];
    if (key || fallbackProvider === "ollama") {
      providersToTry.push(getLLM(fallbackProvider, key));
    }
  }

  for (let i = 0; i < providersToTry.length; i++) {
    const llm = providersToTry[i];
    try {
      if (i > 0 && emit) {
        emit("log", { level: "warn", message: `Switching to fallback model: ${llm.name}` });
      }
      return await llm.generate(prompt, systemPrompt);
    } catch (err) {
      if (i === providersToTry.length - 1) throw err;
      if (emit) {
        emit("log", { level: "warn", message: `${llm.name} failed: ${err.message}. Trying fallback...` });
      }
    }
  }
}
