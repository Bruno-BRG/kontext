export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AiGenerateOptions = {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
};

export type AiGenerateResult = {
  content: string;
  model: string;
  provider: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
  };
};

export interface AiProvider {
  readonly name: string;
  generate(options: AiGenerateOptions): Promise<AiGenerateResult>;
}
