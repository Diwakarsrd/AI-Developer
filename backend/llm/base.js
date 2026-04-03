// Base class for all LLM providers
// Every provider must extend this and implement generate()

export class BaseLLM {
  constructor(apiKey = null, config = {}) {
    this.apiKey = apiKey;
    this.config = config;
    this.name = "base";
  }

  async generate(prompt, systemPrompt = null) {
    throw new Error(`Provider "${this.name}" must implement generate()`);
  }

  buildMessages(prompt, systemPrompt) {
    const messages = [];
    if (systemPrompt) {
      messages.push({ role: "system", content: systemPrompt });
    }
    messages.push({ role: "user", content: prompt });
    return messages;
  }
}
