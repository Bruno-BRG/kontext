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

1. Seeded curated exercises (approved)
2. Optional AI generation → validation → `PENDING_REVIEW`
3. Admin approval → `APPROVED`
4. Learners only see approved content

## Auth model

- Credentials provider
- JWT sessions
- `USER` / `ADMIN` roles
- Middleware protects app routes; `/admin` requires `ADMIN`
