import { getEnv } from "@/lib/env";
import { MockAiProvider } from "./mock";
import { OpenAiCompatibleProvider } from "./openai-compatible";
import type { AiProvider } from "./types";

let cached: AiProvider | null = null;

export function getAiProvider(): AiProvider {
  if (cached) return cached;

  const env = getEnv();

  if (env.AI_PROVIDER === "mock" || (!env.NVIDIA_API_KEY && !env.OPENAI_API_KEY)) {
    cached = new MockAiProvider();
    return cached;
  }

  if (env.AI_PROVIDER === "nvidia" || env.NVIDIA_API_KEY) {
    if (!env.NVIDIA_API_KEY) {
      cached = new MockAiProvider();
      return cached;
    }
    cached = new OpenAiCompatibleProvider({
      name: "nvidia-nim",
      apiKey: env.NVIDIA_API_KEY,
      baseURL: env.NVIDIA_BASE_URL,
      model: env.NVIDIA_MODEL,
    });
    return cached;
  }

  if (!env.OPENAI_API_KEY) {
    cached = new MockAiProvider();
    return cached;
  }

  cached = new OpenAiCompatibleProvider({
    name: "openai",
    apiKey: env.OPENAI_API_KEY,
    baseURL: env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
    model: env.OPENAI_MODEL ?? "gpt-4o-mini",
  });
  return cached;
}

export function resetAiProviderCache() {
  cached = null;
}

export { generateContextExercisesWithAi } from "./generate-context";
export { validateGeneratedExercise } from "./validate-exercise";
export { semanticValidateContextExercise } from "./semantic-validate";
