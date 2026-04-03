import { BaseLLM } from "./base.js";

// Krutrim AI - Indian LLM by Ola
// Get key: https://cloud.olakrutrim.com
// Multilingual model trained on Indian data
// Supports Indian languages and regional context

export class KrutrimProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "krutrim";
    this.model = config.model || "Krutrim-spectre-v2";
    this.baseUrl = "https://cloud.olakrutrim.com/v1/chat/completions";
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
      throw new Error(`Krutrim error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
