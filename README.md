# Kontext

Learn German through **contextual comprehension**: English sentences with carefully placed German words, instant feedback, spaced repetition, and pronunciation practice.

## Product idea

Instead of isolated vocabulary lists, Kontext embeds German into familiar English sentences:

> I need to buy some **Brot** for breakfast.

You choose the meaning, then see the full translation, grammar (article/gender/plural), pronunciation, and extra examples. Reviews are scheduled with an SM-2 spaced repetition algorithm.

## Implemented

- Landing, register/login, home dashboard
- Context training with adaptive progression (A1→C1 density/difficulty)
- **Massive CEFR corpus**: ~6.4k words + ~16.7k exercises (CONTEXT, DE→EN, ARTICLE, multi-token)
- Dictionary search + word detail (article, gender, examples, favorites)
- Neural German TTS (Edge neural voices) + pronunciation lab (STT)
- Flashcards, SM-2 review queue, stats/activity, dark theme
- Admin overview (role-protected)
- AI provider abstraction (NVIDIA NIM / OpenAI / mock) + exercise validation
- Content pipeline scripts: normalize → validate → bulk import
- Health check, Prisma migrations, Vitest, GitHub Actions CI, Railway deploy

## Future roadmap

- Listen/type, word order, conjugation, dialogue modes at scale
- PT gloss enrichment (currently EN gloss mirrored into PT fields for bulk)
- Full admin CRUD + AI review queue workflows
- Achievements UI and stricter daily goal enforcement
- Richer analytics by category/mode

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js 16 (App Router) + TypeScript | Railway-friendly, SSR/API in one service |
| UI | React 19 + Tailwind CSS 4 | Fast, responsive UI without a heavy design system |
| Auth | Auth.js (NextAuth v5) credentials | Secure JWT sessions, bcrypt passwords |
| DB | PostgreSQL + Prisma 7 | Production-ready, migrations, typed models |
| AI | Provider interface → NVIDIA NIM / OpenAI / mock | Swap providers without rewriting product code |
| Voice | Web Speech API (TTS/STT) | Zero-cost MVP; cloud providers can plug into the same domain layer |
| Tests | Vitest | Fast unit tests for SRS, AI validation, voice helpers |
| Deploy | Railway + GitHub Actions | App + Postgres + migrate-on-deploy |

## Architecture

```
src/
  app/                 # Next.js routes (UI + API)
  components/          # Presentational React components
  domain/
    ai/                # Provider abstraction + validation
    study/             # Session lifecycle, scoring
    srs/               # SM-2 algorithm
    user/              # Registration + stats
    voice/             # TTS/STT helpers
  lib/                 # db, auth, env, validators, logger, utils
prisma/                # schema, migrations, seed
```

Layers stay separated:

1. **Interface** — `app/` pages and components  
2. **Business rules** — `domain/`  
3. **Persistence** — Prisma models + `lib/db.ts`  
4. **Auth** — `lib/auth.ts` + middleware  
5. **AI / voice** — swappable providers behind interfaces  

## Screen flow

1. Landing → Register / Login  
2. Home → streak, XP, due reviews, start context training  
3. Study session → question → feedback → SRS update → finish  
4. Dictionary → word detail → favorite / listen / train  
5. Review / Flashcards / Pronunciation / Stats / Profile / Settings  
6. Admin (ADMIN role) → content counters & moderation overview  

## Database (initial)

Core models: `User`, `Category`, `Word`, `WordExample`, `Exercise`, `StudySession`, `AnswerRecord`, `SrsCard`, `ActivityDay`, `AiGeneratedContent`, `FlaggedContent`, `VoiceRecording`, achievements.

Nouns are stored with article + `displayForm` (e.g. `das Brot`, `der Tisch`, `die Katze`).

## NVIDIA NIM strategy

- Default local provider: `AI_PROVIDER=mock`  
- Production option: `AI_PROVIDER=nvidia` + `NVIDIA_API_KEY`  
- Endpoint: OpenAI-compatible `https://integrate.api.nvidia.com/v1`  
- Suggested model: `meta/llama-3.3-70b-instruct` (strong multilingual German support)  
- All generated exercises pass `validateGeneratedExercise` before approval  
- Generated rows start as `PENDING_REVIEW` when AI creation paths are enabled  

## Local setup

### Prerequisites

- Node.js 22+
- PostgreSQL connection string (local, Railway, Neon, or Prisma Postgres)

### Install

```bash
npm install
cp .env.example .env
# edit DATABASE_URL and AUTH_SECRET
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts (after seed)

| Role | Email | Password |
| --- | --- | --- |
| Learner | `demo@kontext.app` | `demo1234` |
| Admin | `admin@kontext.app` | `admin1234` (or `ADMIN_BOOTSTRAP_PASSWORD`) |

### Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run test
npm run db:migrate
npm run db:seed
npm run content:normalize   # raw CEFR JSONL → normalized words/exercises
npm run content:import      # bulk load into DATABASE_URL
npm run content:build       # normalize + import
npm run db:counts           # word/exercise counts
npm run ci
```

## Railway

Live app: [https://web-production-d0c92.up.railway.app](https://web-production-d0c92.up.railway.app)

- Project: `kontext` (web + Postgres)
- Build/start via `railway.toml` (`prisma migrate deploy` + `next start`)
- Corpus import against production DB via TCP proxy + `npm run content:import`

## GitHub

Repo: [https://github.com/Bruno-BRG/kontext](https://github.com/Bruno-BRG/kontext)

CI runs lint, typecheck, tests, migrations against Postgres, and production build.

## Security notes

- Passwords hashed with bcrypt (cost 12)
- Private routes gated by Auth.js middleware
- Zod validation on inputs
- API keys server-only
- Voice retention opt-in; default expiry model in schema
- Privacy policy at `/privacy`

## Technical risks

| Risk | Mitigation |
| --- | --- |
| AI hallucinations in German content | Schema validation + admin approval queue |
| Browser STT quality varies | Clear “estimate only” copy; optional cloud STT later |
| Prisma 7 driver adapter differences | Explicit `@prisma/adapter-pg` setup documented |
| Temporary Prisma Postgres TTL | Replace with Railway Postgres for production |
| Rate abuse on AI/voice | Server-side rate limit env knobs (to be enforced on AI routes) |

## License

MIT — see [LICENSE](./LICENSE).
