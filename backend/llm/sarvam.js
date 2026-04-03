import { BaseLLM } from "./base.js";

// Sarvam AI - Indian LLM focused on Indian languages and context
// Get key: https://www.sarvam.ai
// Supports: Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Marathi, Punjabi, Odia

export class SarvamProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "sarvam";
    this.model = config.model || "sarvam-2b-v0.5";
    this.baseUrl = "https://api.sarvam.ai/v1/chat/completions";
  }

  async generate(prompt, systemPrompt = null) {
    const messages = this.buildMessages(prompt, systemPrompt);

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        "api-subscription-key": this.apiKey,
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
      throw new Error(`Sarvam error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
