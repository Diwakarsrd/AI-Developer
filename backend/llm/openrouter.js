import { BaseLLM } from "./base.js";

// OpenRouter provides unified access to 100+ models
// Get key: https://openrouter.ai
// Free models available: mistralai/mistral-7b-instruct:free, nousresearch/nous-capybara-7b:free
// Also supports: deepseek, qwen, llama3, and many more

export class OpenRouterProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "openrouter";
    this.model = config.model || "mistralai/mistral-7b-instruct:free";
    this.baseUrl = "https://openrouter.ai/api/v1/chat/completions";
    this.siteName = config.siteName || "AI Developer Platform";
  }

  async generate(prompt, systemPrompt = null) {
    const messages = this.buildMessages(prompt, systemPrompt);

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "HTTP-Referer": "https://github.com/ai-developer",
        "X-Title": this.siteName,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.2,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`OpenRouter error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
