# Kontext

Learn German through **contextual comprehension**: English sentences with carefully placed German words, instant feedback, spaced repetition, and pronunciation practice.

## Product idea

Instead of isolated vocabulary lists, Kontext embeds German into familiar English sentences:

> I need to buy some **Brot** for breakfast.

You choose the meaning, then see the full translation, grammar (article/gender/plural), pronunciation, and extra examples. Reviews are scheduled with an SM-2 spaced repetition algorithm.

## MVP (implemented)

- Landing, register/login, home dashboard
- Context training sessions with scoring and XP
- Dictionary search + word detail (article, plural, examples, favorites)
- Browser Text-to-Speech controls (speed, German-only vs full sentence)
- Pronunciation lab (Speech-to-Text + similarity estimate)
- Flashcards, review queue, stats/activity
- Admin overview (role-protected)
- SM-2 SRS updates after each answer
- AI provider abstraction (NVIDIA NIM / OpenAI-compatible / mock) + exercise validation
- Health check, Prisma migrations, Vitest unit tests, GitHub Actions CI
- Railway-oriented `railway.toml`

## Future roadmap

- Extra exercise modes (listen/type, word order, articles, conjugation, dialogues)
- Full admin CRUD + AI review queue workflows
- Cloud TTS/STT providers and optional audio retention
- Adaptive difficulty engine driven by performance
- Achievements UI and daily goal enforcement
- Richer analytics by category/mode
- Content flagging end-to-end from learner UI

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
npm run ci
```

## Railway deployment (planned — not created yet)

Before creating any Railway resources, confirm with the operator. Intended setup:

1. Create a **new** Railway project (do not modify existing projects)
2. Add PostgreSQL plugin
3. Deploy this repo as a web service
4. Set env vars from `.env.example`
5. Deploy uses `railway.toml`:
   - build: `prisma generate` + `next build`
   - start: `prisma migrate deploy` + `next start`
   - health check: `/api/health`

Rollback: redeploy previous Railway deployment; database rollbacks require a careful migration strategy (forward-fix preferred).

## GitHub

Create a **new** empty repository and push this codebase. CI runs lint, typecheck, tests, migrations against Postgres service, and production build.

Do not force-push over unrelated repositories.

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
