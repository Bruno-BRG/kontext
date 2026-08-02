# Architecture

## Goals

- Modular, maintainable German learning platform
- Context-first learning loop as the core product
- Provider-agnostic AI and voice integrations
- Safe production path on Railway

## Runtime view

```mermaid
flowchart LR
  Browser --> NextApp
  NextApp --> Auth
  NextApp --> StudyDomain
  NextApp --> Dictionary
  StudyDomain --> Postgres
  Dictionary --> Postgres
  StudyDomain --> SRS
  NextApp --> AiLayer
  AiLayer --> NvidiaNIM
  AiLayer --> OpenAI
  AiLayer --> Mock
  Browser --> WebSpeech
```

## Domain modules

| Module | Responsibility |
| --- | --- |
| `domain/study` | Start session, grade answers, XP, activity |
| `domain/srs` | SM-2 scheduling |
| `domain/ai` | Provider interface, NIM/OpenAI adapters, validators |
| `domain/voice` | Browser TTS/STT helpers and similarity estimate |
| `domain/user` | Registration and aggregate stats |

## Content pipeline

1. Open CEFR vocab JSONL (`prisma/data/raw/a1.jsonl` … `c1.jsonl`)
2. `npm run content:normalize` → words + validated template exercises (`prisma/data/normalized/`)
3. `npm run content:import` → bulk upsert into Postgres (Railway production included)
4. Bootstrap `npm run db:seed` → categories, demo/admin, achievements
5. **Live study sessions** call NVIDIA NIM to generate fresh CONTEXT sentences per word batch → schema + semantic validation → persist as `APPROVED` + `createdByAi`
6. If AI is rate-limited or fails, session fills from the bank (preferring prior AI items)
7. Learners only see `APPROVED` content

### AI exercise loop

```mermaid
flowchart LR
  StartSession --> PickWords
  PickWords --> NvidiaNIM
  NvidiaNIM --> Validate
  Validate -->|ok| PersistExercise
  Validate -->|reject| BankFallback
  PersistExercise --> StudyUI
  BankFallback --> StudyUI
```

### Production coverage (loaded)

| CEFR | Words (approx.) |
| --- | ---: |
| A1 | ~500 |
| A2 | ~1,100 |
| B1 | ~1,600 |
| B2 | ~1,600 |
| C1 | ~1,700 |
| **Total** | **~6,400 words** |
| Bank exercises | **~16,700** (templates; live AI adds more every session) |

## Auth model

- Credentials provider
- JWT sessions
- `USER` / `ADMIN` roles
- Middleware protects app routes; `/admin` requires `ADMIN`
