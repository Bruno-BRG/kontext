import type { Cefr, Gender, Pos, RawCorpusEntry } from "./corpus-types";

const CEFR_DIFFICULTY: Record<Cefr, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

const CATEGORY_RULES: { slug: string; patterns: RegExp[] }[] = [
  {
    slug: "food",
    patterns: [
      /\b(bread|milk|food|eat|drink|coffee|tea|fruit|meal|kitchen|hunger|thirst|cheese|meat|fish|water|beer|wine|apple|egg|sugar|salt|butter|restaurant|cook)\b/i,
      /\b(Brot|Milch|Essen|trinken|Kaffee|Tee|Obst|Hunger|Käse|Fleisch|Fisch|Wasser|Bier|Wein|Apfel|Ei|Zucker|Salz|Butter)\b/,
    ],
  },
  {
    slug: "home",
    patterns: [
      /\b(house|home|room|door|window|table|chair|bed|kitchen|bathroom|apartment|garden|furniture|wall|floor)\b/i,
      /\b(Haus|Wohnung|Zimmer|Tür|Fenster|Tisch|Stuhl|Bett|Küche|Bad|Garten|Möbel|Wand|Boden)\b/,
    ],
  },
  {
    slug: "work",
    patterns: [
      /\b(work|job|office|boss|colleague|meeting|salary|company|business|career|employee|manager)\b/i,
      /\b(Arbeit|Beruf|Büro|Chef|Kollege|Meeting|Gehalt|Firma|Unternehmen|Karriere)\b/,
    ],
  },
  {
    slug: "travel",
    patterns: [
      /\b(travel|trip|train|bus|airport|ticket|hotel|map|city|country|passport|luggage|flight|station)\b/i,
      /\b(Reise|Zug|Bus|Flughafen|Ticket|Hotel|Stadt|Land|Pass|Gepäck|Flug|Bahnhof)\b/,
    ],
  },
  {
    slug: "tech",
    patterns: [
      /\b(computer|phone|internet|app|software|email|screen|keyboard|battery|wifi|digital|data)\b/i,
      /\b(Computer|Handy|Internet|App|Software|E-Mail|Bildschirm|Tastatur|Akku|Daten)\b/,
    ],
  },
  {
    slug: "emotions",
    patterns: [
      /\b(happy|sad|angry|fear|love|hate|feel|emotion|joy|worry|stress|hope|proud|lonely)\b/i,
      /\b(glücklich|traurig|wütend|Angst|Liebe|fühlen|Freude|Sorge|Stress|Hoffnung|stolz|einsam)\b/,
    ],
  },
  {
    slug: "people",
    patterns: [
      /\b(friend|family|mother|father|child|man|woman|people|person|brother|sister|name)\b/i,
      /\b(Freund|Familie|Mutter|Vater|Kind|Mann|Frau|Leute|Person|Bruder|Schwester|Name)\b/,
    ],
  },
  {
    slug: "time",
    patterns: [
      /\b(time|day|week|month|year|hour|minute|today|tomorrow|yesterday|morning|evening|night|clock)\b/i,
      /\b(Zeit|Tag|Woche|Monat|Jahr|Stunde|Minute|heute|morgen|gestern|Morgen|Abend|Nacht|Uhr)\b/,
    ],
  },
  {
    slug: "nature",
    patterns: [
      /\b(tree|forest|river|mountain|weather|sun|rain|animal|plant|flower|sea|sky|earth|nature)\b/i,
      /\b(Baum|Wald|Fluss|Berg|Wetter|Sonne|Regen|Tier|Pflanze|Blume|Meer|Himmel|Erde|Natur)\b/,
    ],
  },
  {
    slug: "body",
    patterns: [
      /\b(body|hand|head|eye|ear|leg|foot|heart|health|doctor|pain|blood|face|hair)\b/i,
      /\b(Körper|Hand|Kopf|Auge|Ohr|Bein|Fuß|Herz|Gesundheit|Arzt|Schmerz|Blut|Gesicht|Haar)\b/,
    ],
  },
  {
    slug: "education",
    patterns: [
      /\b(school|student|teacher|learn|study|book|university|exam|lesson|class|homework)\b/i,
      /\b(Schule|Schüler|Lehrer|lernen|studieren|Buch|Universität|Prüfung|Stunde|Hausaufgabe)\b/,
    ],
  },
  {
    slug: "conversation",
    patterns: [
      /\b(hello|please|thank|sorry|yes|no|question|answer|speak|say|talk|language|word)\b/i,
      /\b(Hallo|bitte|danke|Entschuldigung|ja|nein|Frage|Antwort|sprechen|sagen|Sprache|Wort)\b/,
    ],
  },
  {
    slug: "society",
    patterns: [
      /\b(law|government|politics|society|culture|news|rights|citizen|public|vote|war|peace)\b/i,
      /\b(Gesetz|Regierung|Politik|Gesellschaft|Kultur|Nachrichten|Recht|Bürger|öffentlich|Krieg|Frieden)\b/,
    ],
  },
];

export const ALL_CATEGORIES = [
  { slug: "food", nameEn: "Food", namePt: "Alimentos", sortOrder: 1 },
  { slug: "home", nameEn: "Home", namePt: "Casa", sortOrder: 2 },
  { slug: "work", nameEn: "Work", namePt: "Trabalho", sortOrder: 3 },
  { slug: "travel", nameEn: "Travel", namePt: "Viagens", sortOrder: 4 },
  { slug: "tech", nameEn: "Technology", namePt: "Tecnologia", sortOrder: 5 },
  { slug: "emotions", nameEn: "Emotions", namePt: "Emoções", sortOrder: 6 },
  { slug: "conversation", nameEn: "Conversation", namePt: "Conversação", sortOrder: 7 },
  { slug: "people", nameEn: "People", namePt: "Pessoas", sortOrder: 8 },
  { slug: "time", nameEn: "Time", namePt: "Tempo", sortOrder: 9 },
  { slug: "nature", nameEn: "Nature", namePt: "Natureza", sortOrder: 10 },
  { slug: "body", nameEn: "Body & Health", namePt: "Corpo e Saúde", sortOrder: 11 },
  { slug: "education", nameEn: "Education", namePt: "Educação", sortOrder: 12 },
  { slug: "society", nameEn: "Society", namePt: "Sociedade", sortOrder: 13 },
  { slug: "abstract", nameEn: "Abstract", namePt: "Abstrato", sortOrder: 14 },
  { slug: "general", nameEn: "General", namePt: "Geral", sortOrder: 15 },
] as const;

export function mapPos(raw?: string): Pos {
  const p = (raw ?? "").toLowerCase().trim();
  if (p.includes("noun") || p === "n") return "NOUN";
  if (p.includes("verb") || p === "v") return "VERB";
  if (p.includes("adj")) return "ADJECTIVE";
  if (p.includes("adv")) return "ADVERB";
  if (p.includes("prep")) return "PREPOSITION";
  if (p.includes("conj")) return "CONJUNCTION";
  if (p.includes("pron")) return "PRONOUN";
  if (p.includes("article") || p.includes("determiner")) return "ARTICLE";
  if (p.includes("interj")) return "INTERJECTION";
  if (p.includes("phrase") || p.includes("idiom")) return "PHRASE";
  return "OTHER";
}

export function mapGender(raw?: string): { gender: Gender; article: string } {
  const g = (raw ?? "").toLowerCase().trim();
  if (g === "der" || g === "m" || g === "masculine") return { gender: "MASCULINE", article: "der" };
  if (g === "die" || g === "f" || g === "feminine") return { gender: "FEMININE", article: "die" };
  if (g === "das" || g === "n" || g === "neuter") return { gender: "NEUTER", article: "das" };
  return { gender: "NONE", article: "" };
}

export function cleanGloss(english: string): string {
  let s = english.trim();
  // Drop long parenthetical explanations
  s = s.replace(/\([^)]{40,}\)/g, "").trim();
  // Take first sense before semicolon or long comma list
  const first = s.split(/[;|]/)[0] ?? s;
  const senses = first.split(",").map((x) => x.trim()).filter(Boolean);
  const pick = senses[0] ?? first;
  return pick.replace(/\s+/g, " ").trim().slice(0, 80);
}

export function capitalizeGloss(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function inferCategory(lemma: string, gloss: string): string {
  const hay = `${lemma} ${gloss}`;
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((re) => re.test(hay))) return rule.slug;
  }
  // Higher CEFR abstract words often land here
  if (/\b(concept|idea|system|process|theory|analysis|issue|effect|result|value)\b/i.test(gloss)) {
    return "abstract";
  }
  return "general";
}

export function difficultyFor(cefr: Cefr): number {
  return CEFR_DIFFICULTY[cefr];
}

export function isUsableLemma(lemma: string): boolean {
  const t = lemma.trim();
  if (t.length < 1 || t.length > 48) return false;
  if (/[\[\]\{\}\|\\\/]/.test(t)) return false;
  if (/^\d+$/.test(t)) return false;
  // Prefer real German orthography (allow umlauts, ß, hyphen, apostrophe)
  if (!/^[A-Za-zÄÖÜäöüßÉéÈèÊêÂâÎîÔôÛûŸÿ\-'.]+$/.test(t)) return false;
  return true;
}

export function isUsableExample(de?: string, en?: string): boolean {
  if (!de || !en) return false;
  if (de.length < 8 || de.length > 180) return false;
  if (en.length < 5 || en.length > 200) return false;
  if (de.includes("[...") || de.includes("[= ") || de.includes("Heil.")) return false;
  return true;
}

export function shouldKeepEntry(entry: RawCorpusEntry): boolean {
  if (!isUsableLemma(entry.german ?? "")) return false;
  const gloss = cleanGloss(entry.english ?? entry.all_translations ?? "");
  if (gloss.length < 1) return false;
  // Drop meta/dictionary dump glosses
  if (gloss.length > 70 && gloss.includes("(")) return false;
  return true;
}
