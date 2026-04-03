import { BaseLLM } from "./base.js";

// DeepSeek - excellent coding model, very cost-effective
// Get key: https://platform.deepseek.com
// deepseek-coder is specifically optimized for code generation

export class DeepSeekProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "deepseek";
    this.model = config.model || "deepseek-coder";
    this.baseUrl = "https://api.deepseek.com/v1/chat/completions";
  }

  async generate(prompt, systemPrompt = null) {
    const messages = this.buildMessages(prompt, systemPrompt);

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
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
      throw new Error(`DeepSeek error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
