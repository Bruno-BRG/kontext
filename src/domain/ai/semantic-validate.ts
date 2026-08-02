import { z } from "zod";
import { generatedContextExerciseSchema } from "./validate-exercise";

/** Extra quality gates beyond schema shape. */
export function semanticValidateContextExercise(
  data: z.infer<typeof generatedContextExerciseSchema>,
  expected: {
    lemma: string;
    translationEn: string;
  },
) {
  const errors: string[] = [];
  const lemma = expected.lemma.trim();
  const gloss = expected.translationEn.trim().toLowerCase();

  const segments = [...data.promptHtml.matchAll(/<de>(.*?)<\/de>/gi)].map((m) => m[1].trim());
  if (!segments.some((s) => s.toLowerCase() === lemma.toLowerCase())) {
    errors.push(`German lemma "${lemma}" must appear inside <de>...</de>`);
  }

  const correct = data.options[data.correctIndex]?.trim().toLowerCase() ?? "";
  if (!correct) {
    errors.push("Missing correct option");
  } else {
    const glossTokens = gloss.split(/\s+/).filter(Boolean);
    const overlaps =
      correct === gloss ||
      gloss.includes(correct) ||
      correct.includes(gloss) ||
      glossTokens.some((t) => t.length > 2 && correct.includes(t));
    if (!overlaps) {
      errors.push(`Correct option "${data.options[data.correctIndex]}" does not match gloss "${expected.translationEn}"`);
    }
  }

  // Block classic nonsense patterns from bad templates / lazy models
  const hay = `${data.promptText}\n${data.fullTranslationEn}`.toLowerCase();
  const nonsense = [
    /bought an? \d/,
    /bought an? (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/,
    /bought an? (null|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)\b/,
    /see the (work|job|love|time|freedom|happiness|arbeit) over there/,
    /need an? (eleven|twelve|six|seven|work|job|elf|sechs) for tomorrow/,
  ];
  for (const re of nonsense) {
    if (re.test(hay)) {
      errors.push(`Nonsensical carrier sentence: ${data.promptText}`);
      break;
    }
  }

  // Options must look like short meanings, not grammar dumps
  for (const opt of data.options) {
    if (opt.length > 48) errors.push(`Option too long: ${opt}`);
    if (/nominative|accusative|pronoun\)|determiner/i.test(opt)) {
      errors.push(`Grammar-dump option: ${opt}`);
    }
  }

  if (errors.length) return { ok: false as const, errors };
  return { ok: true as const };
}
