import { BaseLLM } from "./base.js";

export class GeminiProvider extends BaseLLM {
  constructor(apiKey, config = {}) {
    super(apiKey, config);
    this.name = "gemini";
    this.model = config.model || "gemini-1.5-flash";
    this.baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
  }

  async generate(prompt, systemPrompt = null) {
    const parts = [];
    if (systemPrompt) parts.push({ text: systemPrompt + "\n\n" });
    parts.push({ text: prompt });

    const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 4096,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Gemini error: ${err.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }
}
