import { BaseLLM } from "./base.js";

// Groq offers free tier with very fast inference using open-source models
// Get key: https://console.groq.com
// Free models: llama3-8b-8192, llama3-70b-8192, mixtral-8x7b-32768

export class GroqProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "groq";
    this.model = config.model || "llama3-70b-8192";
    this.baseUrl = "https://api.groq.com/openai/v1/chat/completions";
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
      throw new Error(`Groq error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
