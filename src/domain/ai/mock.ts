import type { AiGenerateOptions, AiGenerateResult, AiProvider } from "./types";

/**
 * Deterministic mock provider for local/dev without API keys.
 * Builds word-aware CONTEXT JSON when the user prompt includes a words payload.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock";

  async generate(options: AiGenerateOptions): Promise<AiGenerateResult> {
    const lastUser = [...options.messages].reverse().find((m) => m.role === "user")?.content ?? "";

    if (options.json) {
      const words = extractWords(lastUser);
      if (words.length > 0) {
        return {
          content: JSON.stringify({
            exercises: words.map((word) => buildExercise(word)),
          }),
          model: "mock-1",
          provider: this.name,
        };
      }

      return {
        content: JSON.stringify({
          exercises: [buildExercise({ lemma: "Brot", translationEn: "bread", partOfSpeech: "NOUN" })],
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

type MockWord = {
  lemma: string;
  translationEn: string;
  partOfSpeech?: string;
  displayForm?: string;
};

function extractWords(prompt: string): MockWord[] {
  const marker = "Words:";
  const idx = prompt.indexOf(marker);
  if (idx < 0) return [];
  const jsonPart = prompt.slice(idx + marker.length).trim();
  try {
    const parsed = JSON.parse(jsonPart) as Array<Record<string, unknown>>;
    return parsed
      .map((row) => ({
        lemma: String(row.lemma ?? ""),
        translationEn: String(row.translationEn ?? "meaning"),
        partOfSpeech: String(row.partOfSpeech ?? "OTHER"),
        displayForm: String(row.displayForm ?? row.lemma ?? ""),
      }))
      .filter((w) => w.lemma);
  } catch {
    return [];
  }
}

function buildExercise(word: MockWord) {
  const lemma = word.lemma;
  const meaning = word.translationEn;
  const pos = (word.partOfSpeech ?? "").toUpperCase();
  const lower = meaning.toLowerCase();

  const numberLike = /^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)$/i.test(
    lower,
  );

  let promptHtml: string;
  let fullTranslationEn: string;
  let fullTranslationPt: string;

  if (numberLike) {
    promptHtml = `My sister turns <de>${lemma}</de> years old in May.`;
    fullTranslationEn = `My sister turns ${meaning} years old in May.`;
    fullTranslationPt = `Minha irmã faz ${meaning} anos em maio.`;
  } else if (pos === "VERB") {
    promptHtml = `I want to <de>${lemma}</de> after lunch.`;
    fullTranslationEn = `I want to ${meaning} after lunch.`;
    fullTranslationPt = `Eu quero ${meaning} depois do almoço.`;
  } else if (pos === "ADJECTIVE") {
    promptHtml = `That idea sounds very <de>${lemma}</de>.`;
    fullTranslationEn = `That idea sounds very ${meaning}.`;
    fullTranslationPt = `Essa ideia parece muito ${meaning}.`;
  } else if (/work|job/i.test(lower) || lemma.toLowerCase() === "arbeit") {
    promptHtml = `I still have a lot of <de>${lemma}</de> to finish today.`;
    fullTranslationEn = `I still have a lot of ${meaning} to finish today.`;
    fullTranslationPt = `Ainda tenho muito ${meaning} para terminar hoje.`;
  } else {
    promptHtml = `In this sentence, pay attention to <de>${lemma}</de>.`;
    fullTranslationEn = `In this sentence, pay attention to ${meaning}.`;
    fullTranslationPt = `Nesta frase, preste atenção em ${meaning}.`;
  }

  const distractors =
    pos === "VERB"
      ? ["run", "sleep", "write"]
      : pos === "ADJECTIVE"
        ? ["loud", "empty", "rare"]
        : numberLike
          ? ["seven", "nine", "twelve"]
          : ["house", "water", "idea"];

  const options = [capitalize(meaning), ...distractors.map(capitalize)].slice(0, 4);

  return {
    lemma,
    promptHtml,
    promptText: promptHtml.replace(/<\/?de>/gi, ""),
    fullTranslationEn,
    fullTranslationPt,
    explanationEn: `${word.displayForm ?? lemma} means "${meaning}".`,
    explanationPt: `${word.displayForm ?? lemma} significa "${meaning}".`,
    options,
    correctIndex: 0,
    germanSegments: [lemma],
  };
}

function capitalize(s: string) {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
