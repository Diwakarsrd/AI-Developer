import { BaseLLM } from "./base.js";

// Ollama runs locally - no API key needed
// Install: https://ollama.ai
// Run: ollama serve
// Pull model: ollama pull llama3

export class OllamaProvider extends BaseLLM {
  constructor(config = {}) {
    super(null, config);
    this.name = "ollama";
    this.model = config.model || "llama3";
    this.baseUrl = config.baseUrl || "http://localhost:11434";
  }

  async generate(prompt, systemPrompt = null) {
    const body = {
      model: this.model,
      prompt: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt,
      stream: false,
      options: {
        temperature: 0.2,
        num_predict: 4096,
      },
    };

    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.statusText}. Is Ollama running locally?`);
    }

    const data = await response.json();
    return data.response;
  }
}
