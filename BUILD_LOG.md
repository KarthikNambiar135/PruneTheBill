# Build Log — PruneTheBill

## Day 1 — 2026-12-16
**Hours worked:** 4.5
**Shipped today:** Named the tool PruneTheBill (by Meterline), checked official pricing and caching/batch docs across 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, Groq), and documented sources in `PRICING_SOURCES.md` and `MODEL_TIERS.md`. Set up the GitHub repo, scaffolded Next.js 16 + TypeScript + Tailwind v4 + Vitest + GitHub Actions CI, and knocked out Phase 1 early: the 33-model catalog (`src/data/models.ts`), Zod schemas (`src/lib/schemas.ts`), deterministic waterfall engine (`src/lib/cost-engine.ts`), and 9 unit tests (`tests/cost-engine.test.ts`).
**Learned:** Provider pricing has way more quirks than a flat discount multiplier. DeepSeek splits Peak vs Off-Peak UTC (50% cheaper off-peak), Claude Haiku 5.5 jumps 5x past 100k input tokens, Gemini 4 needs 4,096 tokens to trigger caching, and Groq doesn't stack Batch with Prompt Caching.
**Stuck on:** `nvm` on my machine defaulted to Node 20 while npm v12 wanted Node 22+, so I switched commands to my Node 26 binary and pinned Node 22 in CI. Also realized ranking Haiku 5.5 / GPT-6 Luna as Tier 3 on `agentic_multi_step` would downgrade primary agent planners too aggressively, so I set their primary agent rank to `null` (keeping them only as 40% routing sub-steps).
**Tomorrow:** Build the multi-line workload form (`localStorage`) and the `/api/intake` route using NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`), plus validation tests and `PROMPTS.md`.

## Day 2 — 2026-12-17
**Hours worked:** 3.5
**Shipped today:** Built the Plain-English intake parser (`src/lib/intake-parser.ts`) with `<user_workload>` tags, fence/`<think>` stripping, legacy alias mapping (`MODEL_ALIASES`), and `inferredFields` badges. Added `/api/intake` with a 10s timeout, IP rate limiting, and a `<$5/day` spend ceiling (`src/lib/rate-limit.ts`). Built `PlainEnglishIntake.tsx` and `WorkloadBuilder.tsx` with `localStorage` persistence and a mandatory review step before calculating costs. Wrote 7 tests in `tests/intake.test.ts` and documented the prompt in `PROMPTS.md`.
**Learned:** With raw `fetch()`, `chat_template_kwargs` has to sit at the root of the JSON payload (not inside `extra_body`, which is just SDK sugar). Added a fallback retry on 400/422 in case an endpoint rejects it. Also switched `localStorage` hydration in `WorkloadBuilder` to `useSyncExternalStore` because React 19 ESLint flagged calling `setState` inside `useEffect`.
**Stuck on:** Don't have my NVIDIA, Supabase, or Resend keys set up yet, so everything for AI intake is tested with mocked `fetch` calls and fallback paths for now.
**Tomorrow:** Build the Results Dashboard with Top-3 model comparisons, a lever breakdown chart, and the `>$1,000/mo` vs `<$50/mo` callouts.

## Day 3 — 2026-12-18
**Hours worked:** 3.0
**Shipped today:** Built `ResultsDashboard.tsx`, `LeverContributionChart.tsx`, and pure geometry helpers in `src/lib/chart-data.ts`. Added Top-3 model comparisons (table on desktop, stacked cards on mobile so nothing overflows at 360px), clipboard summary export, honest `>$1,000/mo` Meterline and `<$50/mo` lean-stack banners, and WCAG contrast fixes. Added 3 tests in `tests/chart-data.test.ts`.
**Learned:** A plain SVG stacked bar and CSS waterfall bars load way faster than pulling in Recharts/Chart.js and avoid SSR hydration bugs. Passing `leadCaptureSlot` and `isPublicShare` into `ResultsDashboard` keeps it reusable for the public `/r/[id]` share page.
**Stuck on:** ESLint caught mutating `runningX` inside `.map()` in `LeverContributionChart.tsx` (`react-hooks/immutability`), so I moved that calculation into a pure `reduce()` helper in `chart-data.ts`. Still need to set up Supabase and Resend tomorrow for persistence and emails.
**Tomorrow:** Create the Supabase project, add tables + RLS + rate-limit/spend RPCs, wire Resend emails, build `/api/reports` and `/api/leads`, and ship `/r/[id]` with dynamic OG images.

## Day 4 — 2026-12-19
**Hours worked:** 3.5
**Shipped today:** Created the `prunethebill` Supabase project (`ap-south-1`) and ran `supabase/migrations/20261219000000_init_prunethebill.sql` for `reports`, `leads`, `rate_limits`, and `daily_llm_spend`, plus atomic RPCs for rate limiting and the daily spend cap. Added `supabase-admin.ts`, `email.ts` (Resend, HTML-escaped), `report-store.ts`, `/api/reports`, `/api/reports/[id]`, `/api/leads` (5/hr IP cap + honeypot), `LeadCaptureCard.tsx`, `/r/[id]/page.tsx`, and `opengraph-image.tsx`. Added 6 tests in `tests/reports-leads.test.ts`.
**Learned:** Keeping RLS enabled with zero anon/authenticated policies and revoking RPC `EXECUTE` from public roles keeps PII and spend counters strictly server-side (`service_role`). Also keyed `LeadCaptureCard` on `savingsBucket` and savings amount so recalculating a different workload resets checkboxes and clears any old share URL.
**Stuck on:** Need to grab my `service_role` key, Resend key, and NVIDIA key into `.env` before I can test live emails and real NIM responses.
**Tomorrow:** Fill in `.env`, run live integration checks, deploy on Vercel, and write the remaining docs (`README.md`, `ARCHITECTURE.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`, `RETRO.md`).

## Day 5 — 2026-12-20
**Hours worked:** 4.0
**Shipped today:** Configured `.env` keys and deployed live to `https://prune-the-bill.vercel.app/`. Ran live checks against Supabase RPCs, NVIDIA NIM, `/api/reports`, `/r/[id]`, and the `1200x630` dynamic OG PNG. Caught and fixed three real live issues: (1) Nemotron returned decimal fractions (`0.1` / `0.05`) instead of whole percentages, fixed in the prompt + `normalizePercentField()`; (2) Nemotron prefixed `openai:` onto `modelId` and skipped the second nightly-tagging line on the first prod test, fixed with a multi-line rule, prefix stripping, and `.nullish()` optional fields; (3) `og:image` defaulted to `http://localhost:3000` in prod until adding `VERCEL_PROJECT_PRODUCTION_URL` fallback. Also simplified the UI hierarchy (removed sparkle icons, repeated brand pills, and duplicate waterfall text; unified the teal-slate palette) and trimmed redundant PII disclaimer lines from the public UI, OG card, and email template. Verified live Resend inbox delivery from `reports@karthiknambiar.in` (`XmNwCCIFXPjV`), Mobile Lighthouse thresholds, and green GitHub Actions CI on `main`. Finished the core root docs, synced `PRICING_SOURCES.md` (`mistral-large-3-25-12`), `PROMPTS.md`, and `RETRO.md` (`27` tests), and added 4 live screenshots to `README.md`.
**Learned:** Unit tests with mocked JSON don't catch how a real open-weight model actually formats percentages, prefixes, or `null` fields. Testing the live Vercel deployment immediately after shipping saved me from broken `og:image` links and a silent 422 on the main demo prompt.
**Stuck on:** Didn't get the 3 real user interviews done during the build window, and skipped recording a demo video.
**Tomorrow:** Buffer day (Dec 21) — add the Day 6 entry, double-check CI green and the live URL, and submit the form.

## Day 6 — 2026-12-21
**Hours worked:** 0.75
**Shipped today:** Added `DEVLOG.md` to match the submission checklist, recorded a live walkthrough demo video and added its link to `README.md`, verified all 14 required root markdown files plus `.github/workflows/ci.yml`, confirmed live URL and CI checks, and wrapped up final submission.
**Learned:** Double-checking the submission form checklist separately from the PDF caught `DEVLOG.md` before hitting submit.
**Stuck on:** None.
**Tomorrow:** Done — awaiting review.
