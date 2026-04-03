import { BaseLLM } from "./base.js";

export class ClaudeProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "claude";
    this.model = config.model || "claude-3-haiku-20240307";
    this.baseUrl = "https://api.anthropic.com/v1/messages";
  }

  async generate(prompt, systemPrompt = null) {
    const body = {
      model: this.model,
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    };

    if (systemPrompt) {
      body.system = systemPrompt;
    }

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Claude error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }
}
