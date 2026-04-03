import { BaseLLM } from "./base.js";

// Together AI provides access to open-source models
// Get key: https://api.together.xyz
// Free credits on signup
// Models: meta-llama/Llama-3-70b-chat-hf, deepseek-ai/deepseek-coder-33b-instruct

export class TogetherProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "together";
    this.model = config.model || "meta-llama/Llama-3-70b-chat-hf";
    this.baseUrl = "https://api.together.xyz/v1/chat/completions";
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
      throw new Error(`Together error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
