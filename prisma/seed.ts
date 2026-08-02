import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const categories = [
  { slug: "food", nameEn: "Food", namePt: "Alimentos", sortOrder: 1 },
  { slug: "home", nameEn: "Home", namePt: "Casa", sortOrder: 2 },
  { slug: "work", nameEn: "Work", namePt: "Trabalho", sortOrder: 3 },
  { slug: "travel", nameEn: "Travel", namePt: "Viagens", sortOrder: 4 },
  { slug: "tech", nameEn: "Technology", namePt: "Tecnologia", sortOrder: 5 },
  { slug: "emotions", nameEn: "Emotions", namePt: "Emoções", sortOrder: 6 },
  { slug: "conversation", nameEn: "Conversation", namePt: "Conversação", sortOrder: 7 },
];

type SeedWord = {
  lemma: string;
  article?: string;
  displayForm: string;
  translationEn: string;
  translationPt: string;
  partOfSpeech: "NOUN" | "VERB" | "ADJECTIVE" | "ADVERB" | "PHRASE";
  gender?: "MASCULINE" | "FEMININE" | "NEUTER" | "NONE";
  plural?: string;
  ipa?: string;
  category: string;
  examples: { de: string; en: string; pt: string }[];
  exercise: {
    promptHtml: string;
    promptText: string;
    fullTranslationEn: string;
    fullTranslationPt: string;
    explanationEn: string;
    explanationPt: string;
    options: string[];
    correctIndex: number;
  };
};

const words: SeedWord[] = [
  {
    lemma: "Brot",
    article: "das",
    displayForm: "das Brot",
    translationEn: "bread",
    translationPt: "pão",
    partOfSpeech: "NOUN",
    gender: "NEUTER",
    plural: "die Brote",
    ipa: "/bʁoːt/",
    category: "food",
    examples: [
      { de: "Ich kaufe frisches Brot.", en: "I buy fresh bread.", pt: "Eu compro pão fresco." },
      { de: "Das Brot schmeckt gut.", en: "The bread tastes good.", pt: "O pão está gostoso." },
    ],
    exercise: {
      promptHtml: "I need to buy some <de>Brot</de> for breakfast.",
      promptText: "I need to buy some Brot for breakfast.",
      fullTranslationEn: "I need to buy some bread for breakfast.",
      fullTranslationPt: "Eu preciso comprar um pouco de pão para o café da manhã.",
      explanationEn: "Brot means bread. Neuter noun: das Brot. Plural: die Brote.",
      explanationPt: "Brot significa pão. Substantivo neutro: das Brot. Plural: die Brote.",
      options: ["Bread", "Milk", "Coffee", "Cheese"],
      correctIndex: 0,
    },
  },
  {
    lemma: "Milch",
    article: "die",
    displayForm: "die Milch",
    translationEn: "milk",
    translationPt: "leite",
    partOfSpeech: "NOUN",
    gender: "FEMININE",
    plural: "die Milchen",
    ipa: "/mɪlç/",
    category: "food",
    examples: [
      { de: "Die Milch ist kalt.", en: "The milk is cold.", pt: "O leite está frio." },
      { de: "Möchtest du Milch im Kaffee?", en: "Would you like milk in your coffee?", pt: "Você quer leite no café?" },
    ],
    exercise: {
      promptHtml: "Please put the <de>Milch</de> in the fridge.",
      promptText: "Please put the Milch in the fridge.",
      fullTranslationEn: "Please put the milk in the fridge.",
      fullTranslationPt: "Por favor, coloque o leite na geladeira.",
      explanationEn: "Milch means milk. Feminine noun: die Milch.",
      explanationPt: "Milch significa leite. Substantivo feminino: die Milch.",
      options: ["Water", "Milk", "Juice", "Butter"],
      correctIndex: 1,
    },
  },
  {
    lemma: "Haus",
    article: "das",
    displayForm: "das Haus",
    translationEn: "house",
    translationPt: "casa",
    partOfSpeech: "NOUN",
    gender: "NEUTER",
    plural: "die Häuser",
    ipa: "/haʊs/",
    category: "home",
    examples: [
      { de: "Unser Haus ist alt.", en: "Our house is old.", pt: "Nossa casa é antiga." },
      { de: "Sie verkaufen das Haus.", en: "They are selling the house.", pt: "Eles estão vendendo a casa." },
    ],
    exercise: {
      promptHtml: "They live in a small <de>Haus</de> near the park.",
      promptText: "They live in a small Haus near the park.",
      fullTranslationEn: "They live in a small house near the park.",
      fullTranslationPt: "Eles moram em uma casa pequena perto do parque.",
      explanationEn: "Haus means house. Neuter: das Haus. Plural: die Häuser.",
      explanationPt: "Haus significa casa. Neutro: das Haus. Plural: die Häuser.",
      options: ["Car", "House", "Office", "Garden"],
      correctIndex: 1,
    },
  },
  {
    lemma: "Tisch",
    article: "der",
    displayForm: "der Tisch",
    translationEn: "table",
    translationPt: "mesa",
    partOfSpeech: "NOUN",
    gender: "MASCULINE",
    plural: "die Tische",
    ipa: "/tɪʃ/",
    category: "home",
    examples: [
      { de: "Der Tisch ist aus Holz.", en: "The table is made of wood.", pt: "A mesa é de madeira." },
      { de: "Bitte deck den Tisch.", en: "Please set the table.", pt: "Por favor, arrume a mesa." },
    ],
    exercise: {
      promptHtml: "The keys are on the <de>Tisch</de>.",
      promptText: "The keys are on the Tisch.",
      fullTranslationEn: "The keys are on the table.",
      fullTranslationPt: "As chaves estão sobre a mesa.",
      explanationEn: "Tisch means table. Masculine: der Tisch. Plural: die Tische.",
      explanationPt: "Tisch significa mesa. Masculino: der Tisch. Plural: die Tische.",
      options: ["Chair", "Door", "Table", "Window"],
      correctIndex: 2,
    },
  },
  {
    lemma: "Arbeit",
    article: "die",
    displayForm: "die Arbeit",
    translationEn: "work / job",
    translationPt: "trabalho",
    partOfSpeech: "NOUN",
    gender: "FEMININE",
    plural: "die Arbeiten",
    ipa: "/ˈaʁbaɪt/",
    category: "work",
    examples: [
      { de: "Die Arbeit beginnt um neun.", en: "Work starts at nine.", pt: "O trabalho começa às nove." },
      { de: "Ich habe viel Arbeit.", en: "I have a lot of work.", pt: "Eu tenho muito trabalho." },
    ],
    exercise: {
      promptHtml: "She finishes her <de>Arbeit</de> before lunch.",
      promptText: "She finishes her Arbeit before lunch.",
      fullTranslationEn: "She finishes her work before lunch.",
      fullTranslationPt: "Ela termina o trabalho antes do almoço.",
      explanationEn: "Arbeit means work or job. Feminine: die Arbeit.",
      explanationPt: "Arbeit significa trabalho. Feminino: die Arbeit.",
      options: ["Break", "Work", "Meeting", "Email"],
      correctIndex: 1,
    },
  },
  {
    lemma: "Zug",
    article: "der",
    displayForm: "der Zug",
    translationEn: "train",
    translationPt: "trem",
    partOfSpeech: "NOUN",
    gender: "MASCULINE",
    plural: "die Züge",
    ipa: "/tsuːk/",
    category: "travel",
    examples: [
      { de: "Der Zug kommt pünktlich.", en: "The train arrives on time.", pt: "O trem chega no horário." },
      { de: "Wir nehmen den Zug nach Berlin.", en: "We take the train to Berlin.", pt: "Nós pegamos o trem para Berlim." },
    ],
    exercise: {
      promptHtml: "Our <de>Zug</de> leaves in ten minutes.",
      promptText: "Our Zug leaves in ten minutes.",
      fullTranslationEn: "Our train leaves in ten minutes.",
      fullTranslationPt: "Nosso trem sai em dez minutos.",
      explanationEn: "Zug means train. Masculine: der Zug. Plural: die Züge.",
      explanationPt: "Zug significa trem. Masculino: der Zug. Plural: die Züge.",
      options: ["Bus", "Plane", "Train", "Taxi"],
      correctIndex: 2,
    },
  },
  {
    lemma: "Computer",
    article: "der",
    displayForm: "der Computer",
    translationEn: "computer",
    translationPt: "computador",
    partOfSpeech: "NOUN",
    gender: "MASCULINE",
    plural: "die Computer",
    ipa: "/kɔmˈpjuːtɐ/",
    category: "tech",
    examples: [
      { de: "Mein Computer ist neu.", en: "My computer is new.", pt: "Meu computador é novo." },
      { de: "Schalte bitte den Computer aus.", en: "Please turn off the computer.", pt: "Por favor, desligue o computador." },
    ],
    exercise: {
      promptHtml: "I left my <de>Computer</de> at the office.",
      promptText: "I left my Computer at the office.",
      fullTranslationEn: "I left my computer at the office.",
      fullTranslationPt: "Eu deixei meu computador no escritório.",
      explanationEn: "Computer means computer. Masculine: der Computer. Plural is the same.",
      explanationPt: "Computer significa computador. Masculino: der Computer. O plural é igual.",
      options: ["Phone", "Computer", "Keyboard", "Monitor"],
      correctIndex: 1,
    },
  },
  {
    lemma: "glücklich",
    displayForm: "glücklich",
    translationEn: "happy",
    translationPt: "feliz",
    partOfSpeech: "ADJECTIVE",
    gender: "NONE",
    ipa: "/ˈɡlʏklɪç/",
    category: "emotions",
    examples: [
      { de: "Ich bin heute glücklich.", en: "I am happy today.", pt: "Eu estou feliz hoje." },
      { de: "Sie sieht glücklich aus.", en: "She looks happy.", pt: "Ela parece feliz." },
    ],
    exercise: {
      promptHtml: "After the good news, he felt very <de>glücklich</de>.",
      promptText: "After the good news, he felt very glücklich.",
      fullTranslationEn: "After the good news, he felt very happy.",
      fullTranslationPt: "Depois da boa notícia, ele se sentiu muito feliz.",
      explanationEn: "glücklich means happy. It is an adjective and takes no article.",
      explanationPt: "glücklich significa feliz. É um adjetivo e não tem artigo.",
      options: ["Tired", "Angry", "Happy", "Busy"],
      correctIndex: 2,
    },
  },
  {
    lemma: "danke",
    displayForm: "danke",
    translationEn: "thank you",
    translationPt: "obrigado",
    partOfSpeech: "PHRASE",
    gender: "NONE",
    ipa: "/ˈdaŋkə/",
    category: "conversation",
    examples: [
      { de: "Danke für deine Hilfe.", en: "Thank you for your help.", pt: "Obrigado pela sua ajuda." },
      { de: "Nein, danke.", en: "No, thank you.", pt: "Não, obrigado." },
    ],
    exercise: {
      promptHtml: "She smiled and said <de>danke</de> to the waiter.",
      promptText: "She smiled and said danke to the waiter.",
      fullTranslationEn: "She smiled and said thank you to the waiter.",
      fullTranslationPt: "Ela sorriu e disse obrigado ao garçom.",
      explanationEn: "danke means thank you. A core conversational phrase.",
      explanationPt: "danke significa obrigado. Frase essencial de conversação.",
      options: ["Please", "Sorry", "Thank you", "Goodbye"],
      correctIndex: 2,
    },
  },
  {
    lemma: "Fenster",
    article: "das",
    displayForm: "das Fenster",
    translationEn: "window",
    translationPt: "janela",
    partOfSpeech: "NOUN",
    gender: "NEUTER",
    plural: "die Fenster",
    ipa: "/ˈfɛnstɐ/",
    category: "home",
    examples: [
      { de: "Das Fenster ist offen.", en: "The window is open.", pt: "A janela está aberta." },
      { de: "Bitte schließ das Fenster.", en: "Please close the window.", pt: "Por favor, feche a janela." },
    ],
    exercise: {
      promptHtml: "Can you open the <de>Fenster</de>? It is warm in here.",
      promptText: "Can you open the Fenster? It is warm in here.",
      fullTranslationEn: "Can you open the window? It is warm in here.",
      fullTranslationPt: "Você pode abrir a janela? Está quente aqui.",
      explanationEn: "Fenster means window. Neuter: das Fenster. Plural: die Fenster.",
      explanationPt: "Fenster significa janela. Neutro: das Fenster. Plural: die Fenster.",
      options: ["Door", "Window", "Curtain", "Wall"],
      correctIndex: 1,
    },
  },
  {
    lemma: "Käse",
    article: "der",
    displayForm: "der Käse",
    translationEn: "cheese",
    translationPt: "queijo",
    partOfSpeech: "NOUN",
    gender: "MASCULINE",
    plural: "die Käse",
    ipa: "/ˈkɛːzə/",
    category: "food",
    examples: [
      { de: "Der Käse ist lecker.", en: "The cheese is delicious.", pt: "O queijo está delicioso." },
      { de: "Ich esse Käse zum Frühstück.", en: "I eat cheese for breakfast.", pt: "Eu como queijo no café da manhã." },
    ],
    exercise: {
      promptHtml: "Would you like bread with <de>Käse</de>?",
      promptText: "Would you like bread with Käse?",
      fullTranslationEn: "Would you like bread with cheese?",
      fullTranslationPt: "Você gostaria de pão com queijo?",
      explanationEn: "Käse means cheese. Masculine: der Käse.",
      explanationPt: "Käse significa queijo. Masculino: der Käse.",
      options: ["Cheese", "Ham", "Salad", "Soup"],
      correctIndex: 0,
    },
  },
  {
    lemma: "Flughafen",
    article: "der",
    displayForm: "der Flughafen",
    translationEn: "airport",
    translationPt: "aeroporto",
    partOfSpeech: "NOUN",
    gender: "MASCULINE",
    plural: "die Flughäfen",
    ipa: "/ˈfluːkˌhaːfn̩/",
    category: "travel",
    examples: [
      { de: "Wir sind am Flughafen.", en: "We are at the airport.", pt: "Estamos no aeroporto." },
      { de: "Der Flughafen ist groß.", en: "The airport is big.", pt: "O aeroporto é grande." },
    ],
    exercise: {
      promptHtml: "We should leave early for the <de>Flughafen</de>.",
      promptText: "We should leave early for the Flughafen.",
      fullTranslationEn: "We should leave early for the airport.",
      fullTranslationPt: "Devemos sair cedo para o aeroporto.",
      explanationEn: "Flughafen means airport. Masculine: der Flughafen. Plural: die Flughäfen.",
      explanationPt: "Flughafen significa aeroporto. Masculino: der Flughafen. Plural: die Flughäfen.",
      options: ["Station", "Hotel", "Airport", "Harbor"],
      correctIndex: 2,
    },
  },
];

async function main() {
  console.log("Seeding Kontext...");

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category,
    });
  }

  const categoryMap = Object.fromEntries(
    (await prisma.category.findMany()).map((c) => [c.slug, c.id]),
  );

  for (const item of words) {
    const word = await prisma.word.upsert({
      where: {
        lemma_article: {
          lemma: item.lemma,
          article: item.article ?? "",
        },
      },
      update: {
        displayForm: item.displayForm,
        translationEn: item.translationEn,
        translationPt: item.translationPt,
        partOfSpeech: item.partOfSpeech,
        gender: item.gender ?? "NONE",
        plural: item.plural,
        ipa: item.ipa,
        categoryId: categoryMap[item.category],
        status: "APPROVED",
      },
      create: {
        lemma: item.lemma,
        article: item.article ?? "",
        displayForm: item.displayForm,
        translationEn: item.translationEn,
        translationPt: item.translationPt,
        partOfSpeech: item.partOfSpeech,
        gender: item.gender ?? "NONE",
        plural: item.plural,
        ipa: item.ipa,
        categoryId: categoryMap[item.category],
        status: "APPROVED",
        examples: {
          create: item.examples.map((ex) => ({
            sentenceDe: ex.de,
            sentenceEn: ex.en,
            sentencePt: ex.pt,
          })),
        },
      },
    });

    const existingExercise = await prisma.exercise.findFirst({
      where: {
        mode: "CONTEXT",
        germanSegments: { has: item.lemma },
      },
    });

    if (!existingExercise) {
      await prisma.exercise.create({
        data: {
          mode: "CONTEXT",
          promptHtml: item.exercise.promptHtml,
          promptText: item.exercise.promptText,
          fullTranslationEn: item.exercise.fullTranslationEn,
          fullTranslationPt: item.exercise.fullTranslationPt,
          explanationEn: item.exercise.explanationEn,
          explanationPt: item.exercise.explanationPt,
          options: item.exercise.options,
          correctIndex: item.exercise.correctIndex,
          germanSegments: [item.lemma],
          cefrLevel: "A1",
          difficulty: 1,
          status: "APPROVED",
          categoryId: categoryMap[item.category],
          words: { create: [{ wordId: word.id }] },
        },
      });
    } else {
      await prisma.exercise.update({
        where: { id: existingExercise.id },
        data: {
          difficulty: Math.max(existingExercise.difficulty, 1),
          status: "APPROVED",
        },
      });
    }
  }

  const progressiveExercises = [
    {
      key: "Brot+Milch",
      lemmas: ["Brot", "Milch"],
      category: "food",
      cefrLevel: "A1" as const,
      difficulty: 2,
      promptHtml: "Please buy <de>Brot</de> and cold <de>Milch</de> for breakfast.",
      promptText: "Please buy Brot and cold Milch for breakfast.",
      fullTranslationEn: "Please buy bread and cold milk for breakfast.",
      fullTranslationPt: "Por favor, compre pão e leite frio para o café da manhã.",
      explanationEn: "Two nouns: das Brot (bread) and die Milch (milk).",
      explanationPt: "Dois substantivos: das Brot (pão) e die Milch (leite).",
      options: ["Bread and milk", "Cheese and water", "Coffee and tea", "Butter and juice"],
      correctIndex: 0,
    },
    {
      key: "Tisch+Fenster",
      lemmas: ["Tisch", "Fenster"],
      category: "home",
      cefrLevel: "A1" as const,
      difficulty: 2,
      promptHtml: "Put the lamp on the <de>Tisch</de> near the <de>Fenster</de>.",
      promptText: "Put the lamp on the Tisch near the Fenster.",
      fullTranslationEn: "Put the lamp on the table near the window.",
      fullTranslationPt: "Coloque a lâmpada sobre a mesa perto da janela.",
      explanationEn: "der Tisch (table) + das Fenster (window).",
      explanationPt: "der Tisch (mesa) + das Fenster (janela).",
      options: ["Table and window", "Chair and door", "Bed and wall", "Shelf and roof"],
      correctIndex: 0,
    },
    {
      key: "Zug+Flughafen",
      lemmas: ["Zug", "Flughafen"],
      category: "travel",
      cefrLevel: "A2" as const,
      difficulty: 3,
      promptHtml: "We take the <de>Zug</de> to the <de>Flughafen</de> early tomorrow.",
      promptText: "We take the Zug to the Flughafen early tomorrow.",
      fullTranslationEn: "We take the train to the airport early tomorrow.",
      fullTranslationPt: "Nós pegamos o trem para o aeroporto amanhã cedo.",
      explanationEn: "der Zug (train) + der Flughafen (airport).",
      explanationPt: "der Zug (trem) + der Flughafen (aeroporto).",
      options: ["Train and airport", "Bus and hotel", "Taxi and station", "Plane and harbor"],
      correctIndex: 0,
    },
    {
      key: "Arbeit+Computer",
      lemmas: ["Arbeit", "Computer"],
      category: "work",
      cefrLevel: "A2" as const,
      difficulty: 3,
      promptHtml: "After <de>Arbeit</de>, she shuts down her <de>Computer</de>.",
      promptText: "After Arbeit, she shuts down her Computer.",
      fullTranslationEn: "After work, she shuts down her computer.",
      fullTranslationPt: "Depois do trabalho, ela desliga o computador.",
      explanationEn: "die Arbeit (work) + der Computer (computer).",
      explanationPt: "die Arbeit (trabalho) + der Computer (computador).",
      options: ["Work and computer", "Break and phone", "Meeting and printer", "Office and mouse"],
      correctIndex: 0,
    },
    {
      key: "Haus+glücklich+danke",
      lemmas: ["Haus", "glücklich", "danke"],
      category: "conversation",
      cefrLevel: "A2" as const,
      difficulty: 4,
      promptHtml:
        "In their new <de>Haus</de> they feel <de>glücklich</de>, so they say <de>danke</de>.",
      promptText: "In their new Haus they feel glücklich, so they say danke.",
      fullTranslationEn: "In their new house they feel happy, so they say thank you.",
      fullTranslationPt: "Na casa nova eles se sentem felizes, então dizem obrigado.",
      explanationEn: "das Haus + glücklich + danke — three contextual German tokens.",
      explanationPt: "das Haus + glücklich + danke — três tokens alemães no contexto.",
      options: [
        "House, happy, thank you",
        "Car, tired, please",
        "Office, angry, goodbye",
        "Garden, busy, sorry",
      ],
      correctIndex: 0,
    },
    {
      key: "Käse+Brot+Milch",
      lemmas: ["Käse", "Brot", "Milch"],
      category: "food",
      cefrLevel: "A2" as const,
      difficulty: 4,
      promptHtml: "Breakfast is <de>Käse</de> on <de>Brot</de> with <de>Milch</de>.",
      promptText: "Breakfast is Käse on Brot with Milch.",
      fullTranslationEn: "Breakfast is cheese on bread with milk.",
      fullTranslationPt: "O café da manhã é queijo no pão com leite.",
      explanationEn: "der Käse, das Brot, die Milch — denser food vocabulary.",
      explanationPt: "der Käse, das Brot, die Milch — vocabulário alimentar mais denso.",
      options: [
        "Cheese, bread, milk",
        "Ham, rice, juice",
        "Soup, pasta, water",
        "Butter, cake, tea",
      ],
      correctIndex: 0,
    },
  ];

  for (const item of progressiveExercises) {
    const existing = await prisma.exercise.findFirst({
      where: { promptText: item.promptText, mode: "CONTEXT" },
    });
    if (existing) {
      await prisma.exercise.update({
        where: { id: existing.id },
        data: {
          difficulty: item.difficulty,
          cefrLevel: item.cefrLevel,
          germanSegments: item.lemmas,
          status: "APPROVED",
        },
      });
      continue;
    }

    const linkedWords = await prisma.word.findMany({
      where: { lemma: { in: item.lemmas } },
    });

    await prisma.exercise.create({
      data: {
        mode: "CONTEXT",
        promptHtml: item.promptHtml,
        promptText: item.promptText,
        fullTranslationEn: item.fullTranslationEn,
        fullTranslationPt: item.fullTranslationPt,
        explanationEn: item.explanationEn,
        explanationPt: item.explanationPt,
        options: item.options,
        correctIndex: item.correctIndex,
        germanSegments: item.lemmas,
        cefrLevel: item.cefrLevel,
        difficulty: item.difficulty,
        status: "APPROVED",
        categoryId: categoryMap[item.category],
        words: {
          create: linkedWords.map((word) => ({ wordId: word.id })),
        },
      },
    });
  }

  const demoPassword = await hash("demo1234", 12);
  await prisma.user.upsert({
    where: { email: "demo@kontext.app" },
    update: {},
    create: {
      email: "demo@kontext.app",
      name: "Demo Learner",
      passwordHash: demoPassword,
      role: "USER",
      cefrLevel: "A1",
    },
  });

  const adminEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.toLowerCase() ?? "admin@kontext.app";
  const adminPassword = await hash(process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "admin1234", 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      email: adminEmail,
      name: "Kontext Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
      cefrLevel: "A1",
    },
  });

  await prisma.achievement.upsert({
    where: { code: "FIRST_SESSION" },
    update: {},
    create: {
      code: "FIRST_SESSION",
      nameEn: "First Steps",
      namePt: "Primeiros Passos",
      descriptionEn: "Complete your first study session.",
      descriptionPt: "Conclua sua primeira sessão de estudo.",
      threshold: 1,
    },
  });

  console.log("Seed complete.");
  console.log("Demo user: demo@kontext.app / demo1234");
  console.log(`Admin user: ${adminEmail} / (see ADMIN_BOOTSTRAP_PASSWORD or admin1234)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
