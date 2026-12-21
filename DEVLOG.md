# Development Log (`DEVLOG.md`)

Chronological engineering log mapped directly to commits on `main` (`2026-12-16` → `2026-12-21`). For the daily `Hours / Shipped / Learned / Stuck on / Tomorrow` format, see [BUILD_LOG.md](./BUILD_LOG.md).

## 2026-12-16 — Foundation & Deterministic Cost Engine
- `249963f` — Scaffolded Next.js 16 + TypeScript + Tailwind v4 + Vitest, added `.github/workflows/ci.yml`, and documented verified pricing/tier sources (`PRICING_SOURCES.md`, `MODEL_TIERS.md`).
- `d290dba` — Added the 33-model, 7-provider catalog (`src/data/models.ts`), Zod schemas (`src/lib/schemas.ts`), and sequential non-double-counting waterfall cost engine (`src/lib/cost-engine.ts`).
- `060a7f1` — Added 9 cost-engine unit tests (`tests/cost-engine.test.ts`), including non-double-counting, Groq non-stacking, cache-floor, and Haiku `>100k` cliff proofs, plus Day 1 build log.

## 2026-12-17 — Workload Builder & Plain-English AI Intake
- `b27b421` — Built the `localStorage`-backed multi-line `WorkloadBuilder` (`useSyncExternalStore`) and `/api/intake` using NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`) with XML delimiting, alias mapping, timeout fallback, IP rate limiting, and `<$5/day` spend capping.
- `6758776` — Added intake validation and fallback tests (`tests/intake.test.ts`), `PROMPTS.md`, and Day 2 build log.

## 2026-12-18 — Results Dashboard & Lever Visualizations
- `0292446` — Built `ResultsDashboard.tsx`, custom pure SVG/CSS `LeverContributionChart.tsx`, pure geometry helpers (`src/lib/chart-data.ts`), Top-3 comparisons, and honest `>$1,000/mo` vs. `<$50/mo` callouts.
- `eb55bda` — Added chart/waterfall tests (`tests/chart-data.test.ts`) and Day 3 build log.

## 2026-12-19 — Persistence, Emails, Security & Shareable OG Routes
- `d7483b3` — Provisioned `prunethebill` Supabase Postgres schema with strict RLS + atomic rate-limit and spend-cap RPCs, Resend HTML-escaped emails, `/api/reports`, `/api/leads`, `LeadCaptureCard.tsx`, `/r/[id]`, and dynamic `1200×630` `opengraph-image.tsx`.
- `6a4d44c` — Added PII-isolation, lead validation, honeypot, and email tests (`tests/reports-leads.test.ts`) plus Day 4 build log.

## 2026-12-20 — Live Integration, UI Simplification & Docs
- `73ec693` — Normalized `(0, 1)` decimal percentages emitted by live NVIDIA NIM calls into integer `0–100` percentages and tagged them `AI inferred`.
- `0c0a965` — Added `ARCHITECTURE.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`, `RETRO.md`, and Day 5 build log.
- `04318c5` — Hardened live multi-line NIM extraction (`provider:` prefix stripping, `.nullish()` optional fields) and added `VERCEL_PROJECT_PRODUCTION_URL` fallback for production `og:image`.
- `7d405df` — Tightened `BUILD_LOG.md` in first-person voice with Vercel deploy fixes.
- `0728c93` — Simplified UI hierarchy (removed sparkle icons, repeated brand pills, and duplicate waterfall text; unified teal-slate palette).
- `086cb79` — Removed redundant PII/stripped disclaimer lines from the public UI, OG card, and email template.
- `ba61dfc` — Captured and embedded 4 live screenshots in `README.md`; synced `PRICING_SOURCES.md` (`mistral-large-3-25-12`, 33/33 models), `PROMPTS.md`, `RETRO.md` (`27` tests), and Day 5 build log.
- `28b6864` — Marked omitted demo video and customer interviews honestly and removed draft review banner from `RETRO.md`.

## 2026-12-21 — Final Checklist, Demo Video & Submission
- `54a070a` — Added `DEVLOG.md` to satisfy the submission checklist alongside `BUILD_LOG.md` and appended the Day 6 entry to `BUILD_LOG.md`.
- Added the live walkthrough demo video link to `README.md`, updated Day 6 notes, and ran the final root-file and distinct-commit-days check.
