import OpenAI from "openai";
import type { AiGenerateOptions, AiGenerateResult, AiProvider } from "./types";

export class OpenAiCompatibleProvider implements AiProvider {
  readonly name: string;
  private client: OpenAI;
  private model: string;

  constructor(params: {
    name: string;
    apiKey: string;
    baseURL: string;
    model: string;
  }) {
    this.name = params.name;
    this.model = params.model;
    this.client = new OpenAI({
      apiKey: params.apiKey,
      baseURL: params.baseURL,
    });
  }

  async generate(options: AiGenerateOptions): Promise<AiGenerateResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 800,
      ...(options.json ? { response_format: { type: "json_object" as const } } : {}),
    });

    const content = response.choices[0]?.message?.content ?? "";
    return {
      content,
      model: response.model ?? this.model,
      provider: this.name,
      usage: {
        promptTokens: response.usage?.prompt_tokens,
        completionTokens: response.usage?.completion_tokens,
      },
    };
  }
}
