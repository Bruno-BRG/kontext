import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { ALL_CATEGORIES } from "../scripts/lib/normalize";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

/**
 * Bootstrap seed: categories, demo/admin users, achievements.
 * Massive A1–C1 corpus is loaded via `npm run content:import`.
 */
async function main() {
  for (const cat of ALL_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nameEn: cat.nameEn, namePt: cat.namePt, sortOrder: cat.sortOrder },
      create: {
        slug: cat.slug,
        nameEn: cat.nameEn,
        namePt: cat.namePt,
        sortOrder: cat.sortOrder,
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

  const achievements = [
    {
      code: "FIRST_SESSION",
      nameEn: "First Steps",
      namePt: "Primeiros Passos",
      descriptionEn: "Complete your first study session.",
      descriptionPt: "Conclua sua primeira sessão de estudo.",
      threshold: 1,
    },
    {
      code: "STREAK_7",
      nameEn: "Week Warrior",
      namePt: "Guerreiro da Semana",
      descriptionEn: "Maintain a 7-day study streak.",
      descriptionPt: "Mantenha uma sequência de 7 dias de estudo.",
      threshold: 7,
    },
    {
      code: "WORDS_100",
      nameEn: "Century Club",
      namePt: "Clube dos 100",
      descriptionEn: "Study 100 different words.",
      descriptionPt: "Estude 100 palavras diferentes.",
      threshold: 100,
    },
    {
      code: "WORDS_1000",
      nameEn: "Vocabulary Titan",
      namePt: "Titã do Vocabulário",
      descriptionEn: "Study 1000 different words.",
      descriptionPt: "Estude 1000 palavras diferentes.",
      threshold: 1000,
    },
    {
      code: "C1_UNLOCK",
      nameEn: "C1 Horizon",
      namePt: "Horizonte C1",
      descriptionEn: "Reach CEFR C1 on your profile.",
      descriptionPt: "Alcance o nível CEFR C1 no seu perfil.",
      threshold: 1,
    },
  ];

  for (const a of achievements) {
    await prisma.achievement.upsert({
      where: { code: a.code },
      update: {
        nameEn: a.nameEn,
        namePt: a.namePt,
        descriptionEn: a.descriptionEn,
        descriptionPt: a.descriptionPt,
        threshold: a.threshold,
      },
      create: a,
    });
  }

  console.log("Bootstrap seed complete.");
  console.log("Demo user: demo@kontext.app / demo1234");
  console.log(`Admin user: ${adminEmail}`);
  console.log("Next: npm run content:normalize && npm run content:import");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
