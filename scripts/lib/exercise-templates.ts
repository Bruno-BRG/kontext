import { validateGeneratedExercise } from "../../src/domain/ai/validate-exercise";
import type { NormalizedExercise, NormalizedWord } from "./corpus-types";
import { wordKey } from "./corpus-types";
import { capitalizeGloss, difficultyFor } from "./normalize";

type Template = {
  promptHtml: (de: string) => string;
  fullEn: (en: string) => string;
  fullPt: (en: string) => string;
};

const NOUN_TEMPLATES: Template[] = []; // replaced by semantic buckets below

const VERB_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `I want to <de>${de}</de> tomorrow morning.`,
    fullEn: (en) => `I want to ${en} tomorrow morning.`,
    fullPt: (en) => `Eu quero ${en} amanhã de manhã.`,
  },
  {
    promptHtml: (de) => `They often <de>${de}</de> after work.`,
    fullEn: (en) => `They often ${en} after work.`,
    fullPt: (en) => `Eles frequentemente ${en} depois do trabalho.`,
  },
  {
    promptHtml: (de) => `Did you <de>${de}</de> already?`,
    fullEn: (en) => `Did you ${en} already?`,
    fullPt: (en) => `Você já ${en}?`,
  },
  {
    promptHtml: (de) => `We should <de>${de}</de> before it gets late.`,
    fullEn: (en) => `We should ${en} before it gets late.`,
    fullPt: (en) => `Devemos ${en} antes que fique tarde.`,
  },
];

const ADJ_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `The answer is surprisingly <de>${de}</de>.`,
    fullEn: (en) => `The answer is surprisingly ${en}.`,
    fullPt: (en) => `A resposta é surpreendentemente ${en}.`,
  },
  {
    promptHtml: (de) => `That feels very <de>${de}</de> to me.`,
    fullEn: (en) => `That feels very ${en} to me.`,
    fullPt: (en) => `Isso me parece muito ${en}.`,
  },
  {
    promptHtml: (de) => `She remained calm and <de>${de}</de>.`,
    fullEn: (en) => `She remained calm and ${en}.`,
    fullPt: (en) => `Ela permaneceu calma e ${en}.`,
  },
];

const ADV_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `Please speak <de>${de}</de>.`,
    fullEn: (en) => `Please speak ${en}.`,
    fullPt: (en) => `Por favor, fale ${en}.`,
  },
  {
    promptHtml: (de) => `He arrived <de>${de}</de> today.`,
    fullEn: (en) => `He arrived ${en} today.`,
    fullPt: (en) => `Ele chegou ${en} hoje.`,
  },
];

const GENERIC_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `Remember this word: <de>${de}</de>.`,
    fullEn: (en) => `Remember this word: ${en}.`,
    fullPt: (en) => `Lembre-se desta palavra: ${en}.`,
  },
  {
    promptHtml: (de) => `In this context, <de>${de}</de> fits best.`,
    fullEn: (en) => `In this context, ${en} fits best.`,
    fullPt: (en) => `Neste contexto, ${en} encaixa melhor.`,
  },
  {
    promptHtml: (de) => `What does <de>${de}</de> mean here?`,
    fullEn: (en) => `What does ${en} mean here?`,
    fullPt: (en) => `O que ${en} significa aqui?`,
  },
];

const MULTI_TEMPLATES: {
  promptHtml: (a: string, b: string) => string;
  fullEn: (a: string, b: string) => string;
  fullPt: (a: string, b: string) => string;
}[] = [
  {
    promptHtml: (a, b) => `I left my <de>${a}</de> on the <de>${b}</de>.`,
    fullEn: (a, b) => `I left my ${a} on the ${b}.`,
    fullPt: (a, b) => `Eu deixei meu/minha ${a} no/na ${b}.`,
  },
  {
    promptHtml: (a, b) => `Without <de>${a}</de>, there is no real <de>${b}</de>.`,
    fullEn: (a, b) => `Without ${a}, there is no real ${b}.`,
    fullPt: (a, b) => `Sem ${a}, não há ${b} de verdade.`,
  },
  {
    promptHtml: (a, b) => `She combined <de>${a}</de> with careful <de>${b}</de>.`,
    fullEn: (a, b) => `She combined ${a} with careful ${b}.`,
    fullPt: (a, b) => `Ela combinou ${a} com ${b} cuidadoso(a).`,
  },
];

const NUMBER_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `My brother turns <de>${de}</de> next spring.`,
    fullEn: (en) => `My brother turns ${en} next spring.`,
    fullPt: (en) => `Meu irmão faz ${en} na próxima primavera.`,
  },
  {
    promptHtml: (de) => `The meeting starts at <de>${de}</de> o'clock.`,
    fullEn: (en) => `The meeting starts at ${en} o'clock.`,
    fullPt: (en) => `A reunião começa às ${en} horas.`,
  },
  {
    promptHtml: (de) => `Please count to <de>${de}</de> slowly.`,
    fullEn: (en) => `Please count to ${en} slowly.`,
    fullPt: (en) => `Por favor, conte até ${en} devagar.`,
  },
];

const ABSTRACT_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `I still have a lot of <de>${de}</de> to finish today.`,
    fullEn: (en) => `I still have a lot of ${en} to finish today.`,
    fullPt: (en) => `Ainda tenho muito ${en} para terminar hoje.`,
  },
  {
    promptHtml: (de) => `Without enough <de>${de}</de>, progress is slow.`,
    fullEn: (en) => `Without enough ${en}, progress is slow.`,
    fullPt: (en) => `Sem ${en} suficiente, o progresso é lento.`,
  },
  {
    promptHtml: (de) => `This project needs more <de>${de}</de>.`,
    fullEn: (en) => `This project needs more ${en}.`,
    fullPt: (en) => `Este projeto precisa de mais ${en}.`,
  },
];

const CONCRETE_NOUN_TEMPLATES: Template[] = [
  {
    promptHtml: (de) => `I need a <de>${de}</de> for tomorrow.`,
    fullEn: (en) => `I need a ${en} for tomorrow.`,
    fullPt: (en) => `Eu preciso de um(a) ${en} para amanhã.`,
  },
  {
    promptHtml: (de) => `She bought a <de>${de}</de> yesterday.`,
    fullEn: (en) => `She bought a ${en} yesterday.`,
    fullPt: (en) => `Ela comprou um(a) ${en} ontem.`,
  },
  {
    promptHtml: (de) => `Can you see the <de>${de}</de> over there?`,
    fullEn: (en) => `Can you see the ${en} over there?`,
    fullPt: (en) => `Você consegue ver o/a ${en} ali?`,
  },
];

function isNumberGloss(gloss: string, lemma: string): boolean {
  const g = gloss.toLowerCase().trim();
  const numberWords =
    /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|\d+)$/;
  if (numberWords.test(g)) return true;
  return /^(null|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)$/i.test(lemma);
}

function isAbstractNoun(word: NormalizedWord): boolean {
  if (word.categorySlug === "abstract" || word.categorySlug === "work" || word.categorySlug === "emotions") {
    return true;
  }
  return /\b(work|job|love|time|freedom|idea|problem|system|process|hope|fear|stress)\b/i.test(
    word.translationEn,
  );
}

function templatesFor(word: NormalizedWord): Template[] {
  switch (word.partOfSpeech) {
    case "NOUN":
      if (isNumberGloss(word.translationEn, word.lemma)) return NUMBER_TEMPLATES;
      if (isAbstractNoun(word)) return ABSTRACT_TEMPLATES;
      return CONCRETE_NOUN_TEMPLATES;
    case "VERB":
      return VERB_TEMPLATES;
    case "ADJECTIVE":
      return ADJ_TEMPLATES;
    case "ADVERB":
      return ADV_TEMPLATES;
    default:
      return GENERIC_TEMPLATES;
  }
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickIndex(seed: string, n: number): number {
  return hashSeed(seed) % Math.max(n, 1);
}

function shuffleWithSeed<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let s = hashSeed(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function uniqueOptions(correct: string, distractors: string[]): string[] | null {
  const pool = [correct, ...distractors]
    .map((x) => capitalizeGloss(x.trim()))
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const o of pool) {
    const key = o.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(o);
    if (out.length === 4) break;
  }
  return out.length === 4 ? out : null;
}

function fallbackDistractors(correct: string, pos: string): string[] {
  const byPos: Record<string, string[]> = {
    NOUN: ["Idea", "System", "Problem", "Result", "Object", "Person", "Place", "Moment"],
    VERB: ["Begin", "Create", "Decide", "Explain", "Follow", "Happen", "Include", "Remain"],
    ADJECTIVE: ["Clear", "Simple", "Strong", "Useful", "Modern", "Direct", "Open", "Quiet"],
    ADVERB: ["Often", "Almost", "Quickly", "Clearly", "Usually", "Perhaps", "Already", "Still"],
  };
  const base = byPos[pos] ?? ["Option", "Meaning", "Concept", "Detail", "Answer", "Choice", "Sense", "Form"];
  return base.filter((x) => x.toLowerCase() !== correct.toLowerCase());
}

export function generateContextExercise(
  word: NormalizedWord,
  distractorGlosses: string[],
): NormalizedExercise | null {
  const templates = templatesFor(word);
  const tpl = templates[pickIndex(`${word.lemma}|ctx`, templates.length)]!;
  const correct = capitalizeGloss(word.translationEn);
  const distractors =
    distractorGlosses.length >= 3
      ? distractorGlosses
      : [...distractorGlosses, ...fallbackDistractors(correct, word.partOfSpeech)];

  const options = uniqueOptions(correct, distractors);
  if (!options) return null;

  const shuffled = shuffleWithSeed(options, `${word.lemma}|opts`);
  const correctIndex = shuffled.findIndex((o) => o.toLowerCase() === correct.toLowerCase());
  if (correctIndex < 0) return null;

  const promptHtml = tpl.promptHtml(word.lemma);
  const promptText = promptHtml.replace(/<\/?de>/gi, "");
  const fullTranslationEn = tpl.fullEn(word.translationEn);
  const fullTranslationPt = tpl.fullPt(word.translationPt || word.translationEn);
  const explanationEn = `${word.displayForm} means "${word.translationEn}". CEFR ${word.cefrLevel}.`;
  const explanationPt = `${word.displayForm} significa "${word.translationPt || word.translationEn}". Nível ${word.cefrLevel}.`;

  const draft = {
    promptHtml,
    promptText,
    fullTranslationEn,
    fullTranslationPt,
    explanationEn,
    explanationPt,
    options: shuffled,
    correctIndex,
    germanSegments: [word.lemma],
  };

  const validated = validateGeneratedExercise(draft);
  if (!validated.ok) return null;

  return {
    mode: "CONTEXT",
    ...validated.data,
    fullTranslationPt: validated.data.fullTranslationPt ?? fullTranslationPt,
    explanationPt: validated.data.explanationPt ?? explanationPt,
    cefrLevel: word.cefrLevel,
    difficulty: difficultyFor(word.cefrLevel),
    categorySlug: word.categorySlug,
    wordKeys: [wordKey(word.article, word.lemma)],
  };
}

export function generateDeToEnExercise(
  word: NormalizedWord,
  distractorGlosses: string[],
): NormalizedExercise | null {
  const correct = capitalizeGloss(word.translationEn);
  const distractors =
    distractorGlosses.length >= 3
      ? distractorGlosses
      : [...distractorGlosses, ...fallbackDistractors(correct, word.partOfSpeech)];
  const options = uniqueOptions(correct, distractors);
  if (!options) return null;
  const shuffled = shuffleWithSeed(options, `${word.lemma}|deen`);
  const correctIndex = shuffled.findIndex((o) => o.toLowerCase() === correct.toLowerCase());
  if (correctIndex < 0) return null;

  const promptHtml = `What does <de>${word.lemma}</de> mean?`;
  const promptText = `What does ${word.lemma} mean?`;
  const draft = {
    promptHtml,
    promptText,
    fullTranslationEn: `${word.displayForm} means ${word.translationEn}.`,
    fullTranslationPt: `${word.displayForm} significa ${word.translationPt || word.translationEn}.`,
    explanationEn: `${word.displayForm} = ${word.translationEn} (${word.partOfSpeech}, ${word.cefrLevel}).`,
    explanationPt: `${word.displayForm} = ${word.translationPt || word.translationEn} (${word.partOfSpeech}, ${word.cefrLevel}).`,
    options: shuffled,
    correctIndex,
    germanSegments: [word.lemma],
  };
  const validated = validateGeneratedExercise(draft);
  if (!validated.ok) return null;

  return {
    mode: "DE_TO_EN",
    ...validated.data,
    fullTranslationPt: validated.data.fullTranslationPt ?? draft.fullTranslationPt,
    explanationPt: validated.data.explanationPt ?? draft.explanationPt,
    cefrLevel: word.cefrLevel,
    difficulty: difficultyFor(word.cefrLevel),
    categorySlug: word.categorySlug,
    wordKeys: [wordKey(word.article, word.lemma)],
  };
}

export function generateArticleExercise(word: NormalizedWord): NormalizedExercise | null {
  if (word.partOfSpeech !== "NOUN" || !word.article) return null;
  const options = shuffleWithSeed(["der", "die", "das", "kein"], `${word.lemma}|art`);
  // ensure der/die/das/kein unique set of 4 - already are
  const correctIndex = options.indexOf(word.article);
  if (correctIndex < 0) return null;

  const promptHtml = `Choose the article for <de>${word.lemma}</de>.`;
  const promptText = `Choose the article for ${word.lemma}.`;
  const draft = {
    promptHtml,
    promptText,
    fullTranslationEn: `The correct form is ${word.displayForm} (${word.translationEn}).`,
    fullTranslationPt: `A forma correta é ${word.displayForm} (${word.translationPt || word.translationEn}).`,
    explanationEn: `${word.lemma} is ${word.gender.toLowerCase()}. Article: ${word.article}.`,
    explanationPt: `${word.lemma} é ${word.gender.toLowerCase()}. Artigo: ${word.article}.`,
    options,
    correctIndex,
    germanSegments: [word.lemma],
  };
  const validated = validateGeneratedExercise(draft);
  if (!validated.ok) return null;

  return {
    mode: "ARTICLE",
    ...validated.data,
    fullTranslationPt: validated.data.fullTranslationPt ?? draft.fullTranslationPt,
    explanationPt: validated.data.explanationPt ?? draft.explanationPt,
    cefrLevel: word.cefrLevel,
    difficulty: Math.max(1, difficultyFor(word.cefrLevel) - 0),
    categorySlug: word.categorySlug,
    wordKeys: [wordKey(word.article, word.lemma)],
  };
}

export function generateMultiWordExercise(
  a: NormalizedWord,
  b: NormalizedWord,
): NormalizedExercise | null {
  const tpl = MULTI_TEMPLATES[pickIndex(`${a.lemma}|${b.lemma}|multi`, MULTI_TEMPLATES.length)]!;
  const correct = capitalizeGloss(`${a.translationEn} / ${b.translationEn}`);
  const distractors = [
    capitalizeGloss(`${b.translationEn} / ${a.translationEn}`),
    capitalizeGloss(`${a.translationEn} / idea`),
    capitalizeGloss(`system / ${b.translationEn}`),
    capitalizeGloss("problem / result"),
    capitalizeGloss("moment / place"),
  ];
  const options = uniqueOptions(correct, distractors);
  if (!options) return null;
  const shuffled = shuffleWithSeed(options, `${a.lemma}|${b.lemma}|mopts`);
  const correctIndex = shuffled.findIndex((o) => o.toLowerCase() === correct.toLowerCase());
  if (correctIndex < 0) return null;

  const promptHtml = tpl.promptHtml(a.lemma, b.lemma);
  const promptText = promptHtml.replace(/<\/?de>/gi, "");
  const fullTranslationEn = tpl.fullEn(a.translationEn, b.translationEn);
  const fullTranslationPt = tpl.fullPt(
    a.translationPt || a.translationEn,
    b.translationPt || b.translationEn,
  );
  const cefrLevel =
    difficultyFor(a.cefrLevel) >= difficultyFor(b.cefrLevel) ? a.cefrLevel : b.cefrLevel;

  const draft = {
    promptHtml,
    promptText,
    fullTranslationEn,
    fullTranslationPt,
    explanationEn: `${a.displayForm} = ${a.translationEn}; ${b.displayForm} = ${b.translationEn}.`,
    explanationPt: `${a.displayForm} = ${a.translationPt || a.translationEn}; ${b.displayForm} = ${b.translationPt || b.translationEn}.`,
    options: shuffled,
    correctIndex,
    germanSegments: [a.lemma, b.lemma],
  };
  const validated = validateGeneratedExercise(draft);
  if (!validated.ok) return null;

  return {
    mode: "CONTEXT",
    ...validated.data,
    fullTranslationPt: validated.data.fullTranslationPt ?? fullTranslationPt,
    explanationPt: validated.data.explanationPt ?? draft.explanationPt,
    cefrLevel,
    difficulty: Math.min(6, difficultyFor(cefrLevel) + 1),
    categorySlug: a.categorySlug === b.categorySlug ? a.categorySlug : "general",
    wordKeys: [wordKey(a.article, a.lemma), wordKey(b.article, b.lemma)],
  };
}
