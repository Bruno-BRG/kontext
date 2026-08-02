export type Cefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type Pos =
  | "NOUN"
  | "VERB"
  | "ADJECTIVE"
  | "ADVERB"
  | "PREPOSITION"
  | "CONJUNCTION"
  | "PRONOUN"
  | "ARTICLE"
  | "INTERJECTION"
  | "PHRASE"
  | "OTHER";

export type Gender = "MASCULINE" | "FEMININE" | "NEUTER" | "NONE";

export type RawCorpusEntry = {
  german: string;
  english: string;
  all_translations?: string;
  gender?: string;
  pos?: string;
  frequency_rank?: number;
  example_de?: string;
  example_en?: string;
};

export type NormalizedWord = {
  lemma: string;
  article: string;
  displayForm: string;
  translationEn: string;
  translationPt: string;
  partOfSpeech: Pos;
  gender: Gender;
  plural?: string;
  cefrLevel: Cefr;
  difficulty: number;
  categorySlug: string;
  frequencyRank: number;
  examples: { de: string; en: string; pt?: string }[];
};

export type NormalizedExercise = {
  mode: "CONTEXT" | "DE_TO_EN" | "ARTICLE";
  promptHtml: string;
  promptText: string;
  fullTranslationEn: string;
  fullTranslationPt: string;
  explanationEn: string;
  explanationPt: string;
  options: string[];
  correctIndex: number;
  germanSegments: string[];
  cefrLevel: Cefr;
  difficulty: number;
  categorySlug: string;
  wordKeys: string[]; // `${article}|${lemma}`
};

export function wordKey(article: string, lemma: string): string {
  return `${article}|${lemma}`;
}
