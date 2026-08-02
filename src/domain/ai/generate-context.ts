import { getAiProvider } from "@/domain/ai";
import {
  validateGeneratedExercise,
  type GeneratedContextExercise,
} from "@/domain/ai/validate-exercise";
import { semanticValidateContextExercise } from "@/domain/ai/semantic-validate";
import { logger } from "@/lib/logger";

export type WordForContextGen = {
  id: string;
  lemma: string;
  article: string;
  displayForm: string;
  translationEn: string;
  translationPt: string;
  partOfSpeech: string;
  gender: string;
  cefrLevel: string;
  categorySlug?: string | null;
  exampleDe?: string | null;
  exampleEn?: string | null;
};

export type GeneratedContextBundle = {
  wordId: string;
  lemma: string;
  exercise: GeneratedContextExercise;
  model: string;
  provider: string;
};

const SYSTEM_PROMPT = `You are Kontext's exercise writer for German learners (Portuguese speakers).

Create CONTEXT comprehension items: an English carrier sentence with ONE German word embedded in <de>...</de>.
The learner chooses what that German word means.

Return ONLY valid JSON matching the schema. No markdown.

Hard rules:
1. The sentence MUST be natural English that a native would say with that meaning.
2. NEVER use shopping/buying templates for numbers, time words, abstracts, verbs, adjectives.
3. Numbers (Elf=eleven, Sechs=six): use age, clock time, counting, sports scores, floors — e.g. "She turns <de>Elf</de> next month."
4. Work/abstract nouns (Arbeit=work/job): e.g. "I have a lot of <de>Arbeit</de> today." — never "see the Arbeit over there".
5. Concrete objects may use buy/see/need when it truly fits (Brot, Tisch, Handy).
6. options: exactly 4 short English meanings (1-4 words), unique, plausible distractors same POS/topic.
7. correctIndex points to the real meaning of the German lemma.
8. germanSegments must be exactly [lemma] (same spelling as given).
9. promptHtml wraps ONLY the German lemma in <de>lemma</de> (not the whole sentence).
10. fullTranslationEn is the same sentence with German replaced by the English meaning.
11. explanationEn: one short sentence with meaning + article/gender if noun.
12. Vary wording — do not reuse the same frame for every word.`;

function buildUserPrompt(words: WordForContextGen[]): string {
  const payload = words.map((w) => ({
    lemma: w.lemma,
    displayForm: w.displayForm,
    article: w.article || null,
    translationEn: w.translationEn,
    translationPt: w.translationPt,
    partOfSpeech: w.partOfSpeech,
    gender: w.gender,
    cefrLevel: w.cefrLevel,
    category: w.categorySlug ?? null,
    exampleDe: w.exampleDe ?? null,
    exampleEn: w.exampleEn ?? null,
  }));

  return `Generate ${words.length} CONTEXT exercise(s) for these German words.

Schema for each exercise object:
{
  "lemma": string, // must match input lemma
  "promptHtml": string,
  "promptText": string,
  "fullTranslationEn": string,
  "fullTranslationPt": string,
  "explanationEn": string,
  "explanationPt": string,
  "options": [string, string, string, string],
  "correctIndex": 0|1|2|3,
  "germanSegments": [string]
}

Return JSON: { "exercises": [ ... ] }

Words:
${JSON.stringify(payload, null, 2)}`;
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("AI returned non-JSON content");
  }
}

const batchSchema = zFlexible();

function zFlexible() {
  return {
    parse(raw: unknown): { exercises: Array<Record<string, unknown>> } {
      if (!raw || typeof raw !== "object") throw new Error("Invalid AI payload");
      const obj = raw as Record<string, unknown>;
      if (Array.isArray(obj.exercises)) {
        return { exercises: obj.exercises as Array<Record<string, unknown>> };
      }
      // Single exercise object
      if (obj.promptHtml && obj.options) {
        return { exercises: [obj] };
      }
      throw new Error("AI payload missing exercises array");
    },
  };
}

export async function generateContextExercisesWithAi(
  words: WordForContextGen[],
): Promise<GeneratedContextBundle[]> {
  if (words.length === 0) return [];

  const provider = getAiProvider();
  const result = await provider.generate({
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(words) },
    ],
    temperature: 0.75,
    maxTokens: Math.min(3500, 450 * words.length + 400),
    json: true,
  });

  let parsed: { exercises: Array<Record<string, unknown>> };
  try {
    parsed = batchSchema.parse(extractJson(result.content));
  } catch (error) {
    logger.warn({ err: error, content: result.content.slice(0, 400) }, "AI context JSON parse failed");
    return [];
  }

  const byLemma = new Map(words.map((w) => [w.lemma.toLowerCase(), w]));
  const out: GeneratedContextBundle[] = [];

  for (const raw of parsed.exercises) {
    const lemmaFromField = String(raw.lemma ?? "").trim();
    const segments = Array.isArray(raw.germanSegments)
      ? raw.germanSegments.map((s) => String(s))
      : [];
    const lemma = lemmaFromField || String(segments[0] ?? "").trim();
    const word = byLemma.get(lemma.toLowerCase());
    if (!word) continue;

    const validated = validateOne(raw, word);
    if (validated) {
      out.push({
        wordId: word.id,
        lemma: word.lemma,
        exercise: validated,
        model: result.model,
        provider: result.provider,
      });
    }
  }

  return out;
}

function validateOne(
  raw: Record<string, unknown>,
  word: WordForContextGen,
): GeneratedContextExercise | null {
  const segmentsRaw = raw.germanSegments;
  const segments = Array.isArray(segmentsRaw)
    ? segmentsRaw.map((s) => String(s))
    : [word.lemma];

  const draft = {
    promptHtml: String(raw.promptHtml ?? ""),
    promptText: String(raw.promptText ?? ""),
    fullTranslationEn: String(raw.fullTranslationEn ?? ""),
    fullTranslationPt: String(raw.fullTranslationPt ?? word.translationPt ?? word.translationEn),
    explanationEn: String(raw.explanationEn ?? ""),
    explanationPt: String(raw.explanationPt ?? ""),
    options: raw.options,
    correctIndex: raw.correctIndex,
    germanSegments: segments.length ? segments : [word.lemma],
  };

  if (!draft.promptText) {
    draft.promptText = draft.promptHtml.replace(/<\/?de>/gi, "");
  }

  const validated = validateGeneratedExercise(draft);
  if (!validated.ok) {
    logger.debug({ lemma: word.lemma, errors: validated.errors }, "AI exercise schema rejected");
    return null;
  }

  const semantic = semanticValidateContextExercise(validated.data, {
    lemma: word.lemma,
    translationEn: word.translationEn,
  });
  if (!semantic.ok) {
    logger.debug({ lemma: word.lemma, errors: semantic.errors }, "AI exercise semantic rejected");
    return null;
  }

  return validated.data;
}
