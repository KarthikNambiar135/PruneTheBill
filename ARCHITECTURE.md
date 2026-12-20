# Architecture — PruneTheBill

## System Diagram

```mermaid
flowchart TD
  U["Visitor (Mobile / Desktop Browser)"] -->|"1. Plain-English text (optional)"| UI["Next.js App Router UI (/)"]
  UI -->|"POST /api/intake"| INTAKE["Intake Route Handler"]
  INTAKE -->|"Check IP rate limit & <$5/day cap"| RPC["Supabase Postgres RPCs (rate_limits, daily_llm_spend)"]
  INTAKE -->|"JSON mode, enable_thinking=false, 10s timeout"| NIM["NVIDIA NIM (nemotron-3.5-lightning-30b-a3b)"]
  NIM -->|"Raw JSON"| PARSE["intake-parser.ts (Fence Strip + Aliases + Zod)"]
  PARSE -->|"Editable lines + inferredFields"| UI
  INTAKE -.->|"Timeout / invalid / cap / no key"| UI

  U -->|"2. Review/Edit lines (localStorage via useSyncExternalStore)"| UI
  U -->|"3. Click Calculate Savings"| ENGINE["Deterministic Waterfall Engine (src/lib/cost-engine.ts)"]
  ENGINE -->|"AuditSummary (Zero AI)"| DASH["ResultsDashboard + SVG Lever Chart"]

  U -->|"4a. Get share link (no email)"| REP["POST /api/reports"]
  U -->|"4b. Email report / Book call / Alert"| LEAD["POST /api/leads (5/hr IP limit + honeypot)"]
  REP -->|"Recompute server-side & insert"| DB_REP[("public.reports (Zero PII)")]
  LEAD -->|"Link/create report"| DB_REP
  LEAD -->|"Store PII isolated"| DB_LEAD[("public.leads (RLS server-only)")]
  LEAD -->|"Transactional email"| RESEND["Resend API"]

  SHARE["Social / HN / Slack Visitor"] -->|"GET /r/[id]"| PUB["Public Report Server Component (/r/[id])"]
  PUB -->|"Select non-PII cols only"| DB_REP
  PUB -->|"Dynamic 1200x630 PNG"| OG["/r/[id]/opengraph-image.tsx (next/og)"]
```

---

## End-to-End Data Flow

1. **Optional Plain-English Intake (`POST /api/intake`):**
   - Browser sends `{ description }` (`8–1,500` chars).
   - Server checks per-IP sliding bucket (`10 req / 15 min`) and atomic global daily spend cap (`< $4.90/day`) via Supabase RPCs.
   - Server calls NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`) with `<user_workload>` XML delimiters, `max_tokens: 900`, `temperature: 0.1`, `response_format: { type: "json_object" }`, and root `chat_template_kwargs: { enable_thinking: false }` (auto-retrying once without `chat_template_kwargs` if an endpoint rejects it).
   - `parseAndValidateIntakeResponse` strips `<think>` blocks and markdown fences, maps legacy aliases (`"GPT-4-class"` → `gpt-4.1-2025-04-14`), normalizes accidental `(0,1)` decimal percentages to `0–100`, validates strictly with `WorkloadInputSchema`, and tags estimated fields in `inferredFields`.
   - On any failure, timeout (`10s`), missing key, or cap exhaustion, `/api/intake` returns `{ fallbackToManual: true }` and the manual form continues uninterrupted.
2. **Review & Persistence (Client):**
   - Extracted lines populate `WorkloadBuilder` **without running cost math**. Amber `AI inferred` badges highlight estimated fields and clear when edited.
   - Form state persists across page reloads via `useSyncExternalStore` backed by `localStorage` (`prunethebill:workload:v1`) with an in-memory fallback for strict private browsing.
3. **Deterministic Waterfall Calculation (`src/lib/cost-engine.ts`):**
   - Clicking **Calculate Savings** runs pure TypeScript math across all 33 catalog models (`src/data/models.ts`):
     1. **Model Downgrade** (eligible task quality tier + `contextWindow >= input + output`)
     2. **Prompt Caching** (computed strictly on the *recommended* model, honoring min prefix floors and cache hit/write ratios)
     3. **Batch / Off-Peak Pricing** (computed on post-cache cost; handles Groq non-stacking rule and DeepSeek 50% Off-Peak window)
     4. **Complexity Routing** (`60%` easy offload, `40%` for `agentic_multi_step`, `0%` for `classification_extraction`, evaluated post-cache/batch so nothing double-counts)
     5. **Meterline Committed Capacity** (flat `20%` off remaining spend)
4. **Lead Capture, Isolated Persistence & Public Share (`/api/reports`, `/api/leads`, `/r/[id]`):**
   - Both `/api/reports` and `/api/leads` **recompute `calculateAudit(lines)` server-side** rather than trusting client numbers.
   - Public `reports` stores zero PII (`inferredFields` stripped too). `leads` holds email/company/role/spend band in an isolated table with RLS enabled and zero public policies.
   - `/api/leads` triggers Resend HTML/plain-text email delivery (HTML-escaped to prevent XSS) with the `/r/[id]` link.
   - `/r/[id]` renders the anonymized `ResultsDashboard` alongside Open Graph / Twitter Card metadata and a dynamically generated `1200×630` PNG from `next/og`.

---

## Why This Stack

- **Next.js 16 (App Router) + React 19 + TypeScript (`strict`, `noUncheckedIndexedAccess`):** Single repo for fast SSR/static pages (great Mobile Lighthouse), isolated server Route Handlers keeping all secrets off the client, and built-in `next/og` `ImageResponse` without running a separate headless-Chrome OG service.
- **Tailwind CSS v4 + Custom SVG Charts:** Zero prebuilt dashboard templates and zero heavy charting bundles (`recharts`/`chart.js`), keeping client JS minimal and WCAG contrast/accessibility tight.
- **Zod v4:** One shared schema contract validating form inputs, `localStorage` hydration, LLM outputs, and API payloads.
- **Supabase Postgres (server-side `service_role` only):** Reliable persistence for reports, isolated leads, and atomic Postgres RPCs (`FOR UPDATE` row locking) for cross-instance serverless rate limits and spend caps—without adding a separate Redis vendor.
- **NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`):** Fast (~1.7s observed) OpenAI-compatible hybrid MoE endpoint with native JSON mode and switchable thinking budget.
- **Resend:** Clean TypeScript SDK with 3,000 free transactional emails/month.
- **Vitest + GitHub Actions:** Sub-second unit/route testing on every push to `main`.

---

## Bounding LLM Cost & Latency

| Guardrail | Enforcement | Result When Hit |
| :--- | :--- | :--- |
| Hard daily spend ceiling | Atomic Postgres RPC `reserve_daily_llm_budget` (`FOR UPDATE` row lock) hard-clamped at `<= $4.90/day` (default `$4.00/day`) | Returns HTTP `429` with `fallbackToManual: true`; zero further upstream calls |
| Daily request ceiling | `LLM_DAILY_MAX_REQUESTS` (default `1,500/day`) | Returns HTTP `429` with manual fallback |
| Per-IP rate limit | `10 req / 15 min` on `/api/intake`, `5 req / hr` on `/api/leads`, `20 req / 15 min` on `/api/reports` | Returns HTTP `429` + `Retry-After` header |
| Input & output bounds | Input capped at `1,500` chars; `max_tokens: 900`; `enable_thinking: false` | Prevents prompt stuffing & token blowups |
| Upstream latency cap | `AbortSignal.timeout(10_000)` | Aborts after 10s; returns HTTP `504` + manual fallback |
| Spend reconciliation | `reconcile_daily_llm_spend` replaces reserved `$0.0025` estimate with measured `usage.prompt_tokens` / `completion_tokens` | Keeps daily spend counter accurate |

---

## What Changes at 10,000 Reports / Day

At 10k reports/day (~0.12 req/s avg, ~2–5 req/s burst on a Hacker News spike):
1. **Move rate limiting to Redis / Upstash at the Edge:** Replace Postgres `rate_limits` row writes (and `DELETE` cleanup inside the hot RPC) with sliding-window counters in Redis/Upstash to remove write contention on Supabase.
2. **Cache dynamic OG images with CDN headers & immutable URLs:** Reports are immutable once saved, so `/r/[id]/opengraph-image` can send `Cache-Control: public, max-age=31536000, immutable` (or pre-render to object storage on save) so social crawlers never regenerate PNGs.
3. **Async email & price-alert queue:** Move Resend sends off the synchronous `/api/leads` path into a durable queue (Inngest / Trigger.dev / SQS) with retries and dead-letter monitoring.
4. **Move catalog pricing into versioned Postgres + ISR:** Store dated pricing snapshots so price-change alert jobs can diff snapshot `v(n)` vs `v(n-1)` automatically and re-run saved reports in batch.
5. **Semantic intake caching & bot defense:** Cache normalized intake descriptions by hash (e.g., identical preset clicks) and add Cloudflare Turnstile on `/api/intake` & `/api/leads` if traffic spikes draw scripted abuse.
6. **DB connection pooling & partitioning:** Use Supabase Supavisor transaction pooling and partition `leads`/`reports` retention policies + daily read-replica rollups for GTM funnel analytics.
