// LLM provider stub — ready to activate when an LLM API key is configured.
// Switch the active provider in AIProviderRegistry by setting AI_PROVIDER=claude.
// Install: npm install @anthropic-ai/sdk
import type { IAIProvider, AIPrompt, AICompletionResult } from "../types";

export class LLMProvider implements IAIProvider {
  readonly providerName: string;

  constructor(providerName = "llm") {
    this.providerName = providerName;
  }

  async complete(_prompt: AIPrompt): Promise<AICompletionResult> {
    const apiKey = process.env["AI_API_KEY"];
    if (!apiKey) {
      throw new Error(`LLM provider requires AI_API_KEY environment variable`);
    }

    // Production: wire actual SDK call here.
    // Example (Anthropic Claude):
    // const Anthropic = (await import("@anthropic-ai/sdk")).default;
    // const client = new Anthropic({ apiKey });
    // const msg = await client.messages.create({
    //   model: "claude-opus-4-7",
    //   max_tokens: prompt.maxTokens ?? 1024,
    //   system: prompt.systemContext,
    //   messages: [{ role: "user", content: prompt.userMessage }],
    // });
    // return { text: msg.content[0].type === "text" ? msg.content[0].text : "", confidence: 0.85, provider: this.providerName };

    throw new Error("LLM provider not yet configured. Set AI_PROVIDER=rule-based or configure LLM SDK.");
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(process.env["AI_API_KEY"]);
  }
}
