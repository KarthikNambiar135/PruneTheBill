# Automated Test Inventory (`TESTS.md`)

PruneTheBill uses **Vitest v5** (`vitest.config.mts`) and runs **27 automated tests across 4 files** on every push to `main` via GitHub Actions (`.github/workflows/ci.yml`).

## How to Run
```bash
npm test          # Single CI run (vitest run)
npm run test:watch # Watch mode
npm run lint      # ESLint
npm run typecheck # TypeScript strict check (tsc --noEmit)
npm run build     # Next.js production build
```

---

## Test Suite Breakdown

### 1. `tests/cost-engine.test.ts` (9 tests — Deterministic Cost Engine & Catalog)
- **Catalog completeness:** Verifies all `7` providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `together`, `groq`) exist with `flagship`, `mid-tier`, and `smallest` models (`33` total).
- **Exact baseline & Haiku `>100k` cliff:** Verifies exact token spend math on `gpt-6.3-astra` and Anthropic Haiku 5.5's 5x rate jump when input tokens exceed `100,000`.
- **Non-double-counting waterfall proof:** Runs a multi-line workload with downgrade, caching, batch, routing, and Meterline 20% active simultaneously; proves exact algebraic reconciliation (`downgrade + caching + batch + routing === selfServeMonthlySavings`, `current - selfServe === optimized`, `optimized - 20% === final`) and proves caching is computed strictly on the *downgraded* model rather than the original expensive model.
- **Gemini `4,096`-token minimum cache floor & unsupported caching:** Verifies `$0` caching savings below threshold on `gemini-4-carbon`, positive savings above `4,096`, and `$0` on `Qwen/Qwen3.5-9B`.
- **Groq non-stacking Batch + Caching proof:** Proves `openai/gpt-oss-120b` (`batchStacksWithCache: false`) never stacks 50% Batch on top of 50% Prompt Caching (`finalAfterBatch === baseCost * 0.5`).
- **`agentic_multi_step` Tier-2 safety floor & context-window guard:** Ensures ultra-small 3B/9B models are never recommended as primary agent planners even on `cheapest_that_works`, excludes `128k`/`131k` models on `220k` total token requests, and caps agentic routing offload at `40%`.
- **Routing policy enforcement:** Disables complexity routing on `classification_extraction` (`$0`) and applies `60%` offload when `must_stay_frontier` keeps a Tier-1 model on `chat`.
- **Honesty thresholds & Top-3 metadata:** Triggers `high_meterline` (`>$1,000/mo`), triggers `already_efficient` (`<$50/mo`, `$0` self-serve on `ministral-3-3b-25-12`), and verifies `topThreeOptions` and `oneSentenceReason`.
- **Schema cross-reference validation:** Verifies `WorkloadInputSchema` rejects unknown `modelId`s and provider/model mismatches.

### 2. `tests/intake.test.ts` (9 tests — LLM Intake Parsing, Validation & Guardrails)
- **Clean multi-line extraction:** Parses structured JSON and preserves `inferredFields`.
- **`<think>` & markdown fence stripping:** Verifies `extractJsonString` removes reasoning tags, ```` ```json ```` fences, and surrounding prose.
- **Informal alias normalization:** Maps `"GPT-4-class"` → `gpt-4.1-2025-04-14` and flags `modelId` / `provider` as `AI inferred`.
- **Decimal percentage normalization:** Converts `(0, 1)` decimals (e.g., `0.7` / `0.05` emitted by open-weight models in live testing) into whole percentages (`70` / `5`) and tags them `inferred`.
- **Provider prefix stripping & null tolerance:** Strips accidental `openai:` prefixes from `modelId` and safely handles `null` optional fields (`reason`, `inferredFields`, `repeatedPrefixPct`) emitted in JSON mode.
- **Invalid JSON / enum / prompt-injection rejection:** Rejects non-JSON, invalid `taskType` enums, `parseStatus: "unclear"`, and escapes `</user_workload>` tag-breakout attempts.
- **Missing `NVIDIA_API_KEY` fallback:** Returns HTTP `503` with `fallbackToManual: true` and `AI_UNAVAILABLE`.
- **Upstream timeout fallback:** Mocks `TimeoutError` and verifies HTTP `504` with `fallbackToManual: true` without throwing.
- **Rate limit & `<$5/day` spend ceiling:** Verifies misconfigured `LLM_DAILY_BUDGET_USD=10.00` is still clamped `< $5.00`, blocks the 2nd request once budget is exhausted, and blocks the 11th request from a single IP.

### 3. `tests/chart-data.test.ts` (3 tests — Visualization Helpers)
- **Proportional segment shares & SVG rect geometry:** Verifies lever percentages sum to `100%`, dollars reconcile to `totalMonthlySavings`, and `buildStackedSvgRects` spans `[0, 1000]`.
- **Monotonic waterfall stages:** Proves all 6 stages step monotonically down from `currentMonthlySpend` through `selfServeOptimizedMonthlySpend` to `finalMonthlySpendWithMeterline`.
- **Zero-savings safety & tier badges:** Prevents `NaN` / divide-by-zero on `$0` savings workloads and verifies Tier 1/2/3 badge labels.

### 4. `tests/reports-leads.test.ts` (6 tests — Storage, Privacy, Email & Rate Limits)
- **`LeadSubmissionSchema` validation:** Accepts valid lead payload; rejects malformed emails and path-traversal `reportId`s.
- **Strict PII isolation on `GET /api/reports/[id]`:** Submits email, company name, role, and `inferredFields` via `POST /api/leads`, then verifies none of those strings exist anywhere in the public report JSON.
- **`404` handling:** Returns `404` on invalid and non-existent report IDs.
- **Honeypot spam filter:** Silently drops bot payloads filling the hidden `website` input without creating reports.
- **Lead IP rate limit (`5 req / hr`):** Allows 5 submissions, rejects the 6th with HTTP `429` and `Retry-After`.
- **HTML XSS escaping & graceful Resend skip:** Verifies `<script>` inside workload names is escaped to `&lt;script&gt;` in transactional emails and returns `"skipped_unconfigured"` when `RESEND_API_KEY` is absent.
