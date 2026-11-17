# TrustEdu: adaptive maths learning

A working prototype of the TrustEdu web app: students solve maths tasks with hints, explainer videos and a Socratic AI tutor; a learner model estimates hidden learner states from *how* they work; teachers see who struggles **and why**.

> Every student struggles differently. One is missing knowledge, another is anxious, another doesn't notice their own mistakes. The same wrong answer needs a different response.

**Live demo:** https://trustedu.vercel.app · **Design system:** https://trustedu.vercel.app/design-system

## Try it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # learner-model + answer-checking tests
npm run build      # type-check + production build
```

**Demo tip:** open `/student` in one tab and `/teacher/classes/class-7b` in another. As you practise, your own row (“Alex · live”) in the teacher view updates in real time, recomputed by the learner model from your raw interaction events.

## What's inside

| | |
|---|---|
| **Student app** | Adaptive 6-task sessions · LaTeX-rendered tasks · graded hints · generated step-by-step explainer “videos” · Socratic AI tutor that never gives away the answer · misconception-specific feedback · calm mode for anxious learners · self-check prompts for careless slips · “Why this task?” transparency |
| **Teacher view** | Class KPIs · “who needs you now”, sorted by urgency · learner-state distribution · student cards with per-skill mastery · skill heatmap · per-student detail: evidence behind every estimate, suggested next step, state history, response-time chart, tutor messages flagged for stress |
| **Learner model** | Bayesian Knowledge Tracing for mastery + interpretable indicators for *knowledge gap*, *anxiety* and *carelessness*, each with human-readable evidence |
| **Quality** | TypeScript strict · type-checked i18n (DE/EN) · light/dark · mobile-first (phones, tablets, laptops) · keyboard & screen-reader friendly · reduced motion · no UI framework lock-in |

## Architecture

```
┌──────────────────────────── Browser (React + TS) ────────────────────────────┐
│  features/student   features/teacher   features/landing                       │
│        │                   │                                                 │
│        ▼                   ▼                                                 │
│  services/hooks.ts  (useStudentInsights, useClassInsights)                   │
│        │                                                                     │
│  ┌─────┴──────────────┬───────────────────────┬──────────────────────┐       │
│  │ InteractionRepository │ LearnerModel        │ TutorService         │  ◄── interfaces
│  ├──────────────────────┼─────────────────────┼──────────────────────┤       │
│  │ LocalRepository (demo)│ LocalLearnerModel   │ LocalTutor (Socratic)│       │
│  │ SupabaseRepository    │ HttpLearnerModel ───┼─► research model API │       │
│  └──────────┬───────────┴─────────────────────┴ HttpTutor ──► LLM proxy       │
└─────────────┼─────────────────────────────────────────────────────────────────┘
              ▼
   Supabase / PostgreSQL (RLS)   supabase/migrations/0001_init.sql
```

Everything is wired in one place, `src/services/ServicesProvider.tsx` (the composition root), and selected via environment variables (see `.env.example`):

| Variable | Effect |
|---|---|
| `VITE_DATA_BACKEND=supabase` + URL/key | store events in PostgreSQL instead of the browser |
| `VITE_LEARNER_MODEL_URL` | send events to the research team's model (`POST /estimate`), with automatic fallback to the local model |
| `VITE_TUTOR_URL` | use an LLM-backed tutor through a backend proxy (`POST /reply`); API keys never reach the browser |

### The learner-model contract

```http
POST {VITE_LEARNER_MODEL_URL}/estimate
{ "studentId": "…", "events": InteractionEvent[] }
→ LearnerSnapshot  (mastery per skill, state levels + evidence, recommendation, timeline)
```

Types: `src/domain/types.ts`. The research model can be a Python service (FastAPI, PyTorch, …); the website does not change.

### Data captured per interaction

`task_shown` · `answer_submitted` (answer, correctness, response time, time to first keystroke, number of edits, matched misconception) · `hint_requested` (level) · `explanation_viewed` · `tutor_message` · `task_skipped`

## Project structure

```
src/
  app/            shell, routing (code-split), preferences
  domain/         types shared by every layer
  content/        skills + task bank (DE/EN, hints, worked steps, misconceptions)
  services/
    repository/   storage interface, local + Supabase implementations, demo class simulation
    learner-model/  BKT + state estimation, task selection policy, remote client
    tutor/        Socratic tutor + remote LLM client
  features/       landing · student · teacher · shared (charts, visuals, state chips)
  ui/             design-system primitives (Button, Badge, Ring, Dialog, Icon, MathText…)
  styles/         design tokens (light/dark), base styles, component styles
  i18n/           typed dictionaries (en is the source of truth, de must match)
supabase/         SQL schema with row-level security and retention
```

## Design system

Tokens live in `src/styles/tokens.css` and map 1:1 to Figma variables:

- **Color:** neutral grey surfaces with white cards, a single teal brand colour; one color per learner state used consistently across student and teacher views (gap = blue, anxiety = violet, carelessness = amber, on track = green).
- **Type:** Inter for everything (headings and UI); tabular numbers for data.
- **Shape and motion:** 10–28 px radii, soft elevation, 120–420 ms ease-out; all motion respects `prefers-reduced-motion`.
- **Components:** Button (primary/accent/soft/ghost × sm/md/lg), Badge (8 tones), Card, Ring, ProgressBar, Avatar, Segmented, Dialog, Icon set.

## Privacy & ethics (GDPR)

- Pseudonymous IDs; profiles hold a display name only.
- Append-only event log; students can only write their own events; teachers can only read their own classes (row-level security).
- Retention function for raw events (`purge_old_events`).
- Transparency for students: the UI explains why a task was chosen and that teachers can see tutor messages.
- Estimates are framed as *signals for a conversation*, never grades, and always show their evidence and confidence.

## Next steps

1. Supabase Auth (school accounts / SSO) and a teacher-owned class setup flow
2. Plug in the research team's learner model via `HttpLearnerModel`
3. LLM tutor behind a server-side proxy with guardrails (no answer leaking, age-appropriate tone)
4. Usability tests with students and teachers (tasks, think-aloud, SUS), then iterate
5. Offline support (PWA) for classrooms with weak Wi-Fi
