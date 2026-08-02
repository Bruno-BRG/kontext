import type { AiGenerateOptions, AiGenerateResult, AiProvider } from "./types";

/**
 * Deterministic mock provider for local/dev without API keys.
 * Returns structured JSON templates when json=true.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock";

  async generate(options: AiGenerateOptions): Promise<AiGenerateResult> {
    const lastUser = [...options.messages].reverse().find((m) => m.role === "user")?.content ?? "";

    if (options.json) {
      return {
        content: JSON.stringify({
          promptHtml: "I need to buy some <de>Brot</de> for breakfast.",
          promptText: "I need to buy some Brot for breakfast.",
          fullTranslationEn: "I need to buy some bread for breakfast.",
          fullTranslationPt: "Eu preciso comprar um pouco de pão para o café da manhã.",
          explanationEn: "Brot means bread. It is a neuter noun: das Brot, plural: die Brote.",
          explanationPt: "Brot significa pão. É um substantivo neutro: das Brot, plural: die Brote.",
          options: ["Bread", "Milk", "Coffee", "Cheese"],
          correctIndex: 0,
          germanSegments: ["Brot"],
          note: `Mock response for: ${lastUser.slice(0, 80)}`,
        }),
        model: "mock-1",
        provider: this.name,
      };
    }

    return {
      content: `Mock explanation based on: ${lastUser.slice(0, 120)}`,
      model: "mock-1",
      provider: this.name,
    };
  }
}
