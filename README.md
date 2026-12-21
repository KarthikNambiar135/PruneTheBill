# PruneTheBill by Meterline

PruneTheBill is a free, zero-login web app that audits a team's monthly LLM API bill across 33 verified models from 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, and Groq). It is built for startup CTOs, founders, and staff engineers who want deterministic, non-double-counted savings across model downgrades, prompt caching, 24-hour batch/off-peak pricing, complexity routing, and Meterline's 20% committed-capacity discount—without guessing token math.

**Live Deployed URL:** https://prune-the-bill.vercel.app/  
**Demo Video:** https://drive.google.com/file/d/1JrRUF7hbRa589dYvwb97EBUA4SVK0HtX/view?usp=sharing  
**Note on `CUSTOMER_CONVERSATIONS.md`:** Real user interviews were not completed within the build window and are intentionally left empty rather than fabricated.

---

## Screenshots

Captured from the live deployment at `https://prune-the-bill.vercel.app/` (1440×900):

### 1. Plain-English intake & persistent multi-line workload builder
![PruneTheBill plain-English intake and multi-line workload builder](./docs/screenshots/01-intake-builder.png)

### 2. Savings summary card & sequential lever breakdown chart
![PruneTheBill estimated savings summary card and SVG lever breakdown chart](./docs/screenshots/02-results-breakdown.png)

### 3. Per-workload Top-3 model comparisons & share/email card
![PruneTheBill Top-3 model comparison tables for Support Chatbot and Nightly Ticket Tagging](./docs/screenshots/03-top3-comparison.png)

### 4. Anonymized public share page (`/r/[id]`)
![PruneTheBill public shareable report page at /r/XmNwCCIFXPjV](./docs/screenshots/04-public-share-report.png)

---

## Quick Start

### Prerequisites
- Node.js `>= 20.9` (Node 22 LTS recommended; CI runs Node 22)
- npm

### 1. Install & Run Locally
```bash
npm install
cp .env.example .env
# Fill in server-side keys in .env (optional for offline manual mode)
npm run dev
```

Open `http://localhost:3000`. Even with **zero API keys set**, the manual workload builder, deterministic cost engine, Top-3 comparisons, and SVG waterfall chart work end-to-end.

### 2. Environment Variables

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `NVIDIA_API_KEY` | Optional (AI intake) | Server-side key for NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`). Falls back gracefully to manual form if missing. |
| `NVIDIA_MODEL` | Optional | Defaults to `nvidia/nemotron-3.5-lightning-30b-a3b`. |
| `NVIDIA_BASE_URL` | Optional | Defaults to `https://integrate.api.nvidia.com/v1`. |
| `LLM_DAILY_BUDGET_USD` | Optional | Hard daily cap for intake calls (default `4.00`, strictly clamped `< $4.90/day`). |
| `LLM_DAILY_MAX_REQUESTS` | Optional | Daily request cap (default `1500`). |
| `SUPABASE_URL` | For persistence | Supabase project URL (`https://ttziyoebafvkwburawtr.supabase.co`). |
| `SUPABASE_SERVICE_ROLE_KEY` | For persistence | Server-only `service_role` / secret key. Never expose with `NEXT_PUBLIC_`. |
| `RESEND_API_KEY` | For email delivery | Resend API key (`re_...`). If unset, reports still save cleanly with `emailStatus: "skipped_unconfigured"`. |
| `RESEND_FROM_EMAIL` | For email delivery | Sender address (`PruneTheBill <onboarding@resend.dev>` for testing, or verified domain). |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public base URL (`https://prune-the-bill.vercel.app`) for canonical OG/Twitter card links. |

### 3. Deploy to Vercel
1. Go to `https://vercel.com/new` and import `KarthikNambiar135/PruneTheBill`.
2. Add the environment variables above in **Project Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your deployed `https://...vercel.app` URL).
3. Click **Deploy**. Every push to `main` triggers automatic Vercel deployments and GitHub Actions CI (`.github/workflows/ci.yml`).
4. Run the SQL migration in `supabase/migrations/20261219000000_init_prunethebill.sql` on your Supabase project (already applied to `ttziyoebafvkwburawtr`).

### 4. Verification Commands
```bash
npm run lint       # ESLint (Next.js 16 + React 19 + TS rules)
npm run typecheck  # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm test           # Vitest suite (27 tests across 4 files)
npm run build      # Production Next.js Turbopack build
```

---

## Decisions (5 Key Trade-Offs)

1. **Zero AI inside the cost engine (deterministic waterfall only).**
   - *Trade-off:* Users must review/adjust inferred token counts instead of getting a magic one-click essay from an LLM.
   - *Why:* Engineers managing real API budgets will not trust hallucinated savings. Keeping the LLM strictly inside `/api/intake`—and enforcing `Downgrade → Caching → Batch → Routing → Meterline 20%` in pure TypeScript—makes every dollar auditable and unit-testable.
2. **Custom SVG stacked bar & CSS waterfall bars instead of Recharts / Chart.js.**
   - *Trade-off:* Fewer out-of-the-box hover tooltips and animation presets.
   - *Why:* Avoids ~150KB+ of client-side charting JS that hurts Mobile Lighthouse Performance (`>= 85`) and prevents SSR hydration quirks. Pure SVG + semantic HTML lists render instantaneously at Retina crispness and score cleanly on Accessibility (`>= 90`).
3. **Server-only Supabase RLS (`service_role`) instead of direct client-side Supabase queries.**
   - *Trade-off:* Slightly more Next.js API route boilerplate (`/api/reports`, `/api/leads`).
   - *Why:* Guarantees complete PII isolation (`leads` cannot be read or joined publicly, `reports` cannot be scraped or enumerated) and keeps atomic rate-limit and `<$5/day` spend-cap RPCs unbypassable by callers.
4. **Encoding real provider billing quirks instead of flat 50%/90% multipliers.**
   - *Trade-off:* Larger catalog schema and more edge-case tests (`src/data/models.ts`).
   - *Why:* Naive calculators overstate savings. Modeling DeepSeek Peak vs. Off-Peak (50%), Groq non-stacking Batch+Caching, Anthropic Haiku 5.5's `>100k` 5x cliff, Gemini 4's `4,096`-token cache floor, and excluding ultra-small edge models from primary `agentic_multi_step` planning earns engineering trust.
5. **Defensive `MODEL_ALIASES` + decimal-percent normalization on NVIDIA NIM intake.**
   - *Trade-off:* Slightly looser initial parsing before strict Zod validation.
   - *Why:* Live tests with `nvidia/nemotron-3.5-lightning-30b-a3b` showed fast ~1.7s structured extraction, yet open-weight models occasionally emit `"GPT-4-class"` or `0.1` instead of `10`. Normalizing known aliases/decimals—and explicitly flagging them with `AI inferred` badges—keeps intake resilient while preserving user transparency.

---

## Supporting Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System diagram, data flow, stack justification, cost bounds, and 10k/day scaling plan
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Official pricing URLs and check dates for all 33 models
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Public benchmark links, task quality tiers, and engineering judgment notes
- [PROMPTS.md](./PROMPTS.md) — Full intake prompts, schema, and prompt-iteration lessons
- [TESTS.md](./TESTS.md) — Complete automated test inventory
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log matched to git history
- [RETRO.md](./RETRO.md) — Reflection, hardest bugs, reversed decisions, and AI tool disclosure
- [GTM.md](./GTM.md) · [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) · [METRICS.md](./METRICS.md) · [LANDING_COPY.md](./LANDING_COPY.md) · [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md)
