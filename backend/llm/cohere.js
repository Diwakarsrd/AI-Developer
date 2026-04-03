import { BaseLLM } from "./base.js";

export class CohereProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "cohere";
    this.model = config.model || "command-r";
    this.baseUrl = "https://api.cohere.ai/v1/chat";
  }

  async generate(prompt, systemPrompt = null) {
    const body = {
      model: this.model,
      message: prompt,
      temperature: 0.2,
      max_tokens: 4096,
    };

    if (systemPrompt) {
      body.preamble = systemPrompt;
    }

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Cohere error: ${err.message || response.statusText}`);
    }

    const data = await response.json();
    return data.text;
  }
}
