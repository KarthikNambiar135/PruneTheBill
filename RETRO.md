# Retrospective (`RETRO.md`)

> Review and adjust question 5 self-ratings and any personal notes before final submission so they reflect your exact voice.

---

## 1. The hardest bug you hit, and how you found it

The subtlest bug was not a crash—it was a silent accuracy distortion in two places around the intake parser and React rendering, and the live integration check caught the sneakiest one. When we smoke-tested `nvidia/nemotron-3.5-lightning-30b-a3b` live via `fetch()` on Day 5, the endpoint responded in 1.7 seconds with HTTP 200 and clean, parseable JSON—no syntax errors, no exceptions—yet it returned `"repeatedPrefixPct": 0.1` and `"deferrable24hPct": 0.05`. I suspected the model was confusing `0..1` decimal probabilities with `0..100` integer percentages. In the earlier parser (`Math.min(100, Math.max(0, Math.round(value)))`), `0.1` rounded silently to `0%` and `0.7` would have rounded to `1%`, quietly zeroing out prompt-caching and batch savings for users without raising any validation error. First, I checked whether the JSON schema passed Zod (it did, because `0.1` is finite and `>= 0 && <= 100`). Next, I tightened the system prompt to explicitly demand whole integer percentages (`70`, never `0.7`) and added `normalizePercentField()` in `src/lib/intake-parser.ts` to convert `(0, 1)` decimals into integer percentages while adding those fields to `inferredFields`. That turned a silent math error into a visible, user-reviewable field with regression test coverage.

---

## 2. A decision you reversed during the week, and what changed your mind

Initially, I planned to classify every small fast model (`claude-haiku-5-5`, `gpt-6-luna`, `gemini-3.5-flash-lite`) uniformly as Tier 3 across all six task types, including `agentic_multi_step`, reasoning that if a user chose `"cheapest that works"` the engine should always return the absolute cheapest model in the catalog. While coding `src/data/models.ts` and writing the cost-engine tests on Day 1, I realized that advice contradicts how real agentic workloads fail in production. In an 8-step tool-use loop, even a small 5% per-step error increase compounds into roughly a 34% overall task failure rate, triggering retries that end up costing more tokens than a mid-tier model while degrading UX. That changed my mind: I set `agentic_multi_step: null` on small Tier-3 models so Lever 1 floors primary agent planners at Tier 2 (such as `deepseek-flash` or `gemini-4-hydrogen`), while still allowing Lever 4 Smart Routing to offload up to 40% of simple worker sub-steps to `claude-haiku-5-5` or `gpt-6-luna`. Similarly, I initially reached for a charting library mindset before switching to a custom pure SVG stacked bar plus CSS waterfall bars to protect Mobile Lighthouse Performance and avoid SSR hydration churn.

---

## 3. How your intake prompt evolved

The prompt evolved through four concrete failure modes rather than guesswork. An early draft expected exact catalog model IDs (`gpt-6.3-astra`) and asked for raw JSON without delimiters or decimal rules. The classic test input from the brief immediately exposed friction: `"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."` Early outputs broke strict validation by emitting `"modelId": "GPT-4-class"` (which failed catalog enum lookup), occasionally wrapping JSON in markdown fences or `<think>...</think>` blocks, and—in the live Nemotron 3.5 Lightning check—returning decimal fractions like `0.1` and `0.05` instead of `10` and `5`. I fixed all three systematically: wrapping user text in escaped `<user_workload>` tags with an explicit `"parseStatus": "unclear"` exit hatch against prompt injection, instructing root-level `chat_template_kwargs: { enable_thinking: false }` with automatic retry fallback on HTTP 400/422, adding `MODEL_ALIASES` to map legacy terms (`"GPT-4-class"` → `gpt-4.1-2025-04-14`) while flagging `modelId`/`provider` as `AI inferred`, tightening percentage instructions to integers `0–100`, and adding `normalizePercentField()` defensively before Zod's final strict `WorkloadInputSchema` check.

---

## 4. How you used AI coding tools

I worked with Google Antigravity across scaffolding, TypeScript boilerplate, documentation drafting, test authoring, and Supabase SQL migration scaffolding, while manually directing product scope, naming (`PruneTheBill`), provider choice (NVIDIA NIM `nemotron-3.5-lightning-30b-a3b`), commit pacing, live `.env` credentials, and final judgment calls. What I did not trust AI with unchecked: official API pricing numbers, benchmark tier links, real-world customer interviews, or unverified test assumptions. Every rate in `PRICING_SOURCES.md` was pulled from live official vendor docs rather than model memory, which caught late-2026 lineups and provider quirks (DeepSeek Peak vs. Off-Peak, Groq non-stacking Batch+Cache, Anthropic 512-token cache floor). One specific time AI-generated code and assumptions were wrong and we caught it together: during Phase 2, raw `fetch()` initially wrapped `chat_template_kwargs` inside `extra_body` (an OpenAI SDK wrapper that raw HTTP servers ignore), and in Phase 1 a hand-written test assumed `gemini-2.5-flash-lite` was the cheapest classification floor until the engine itself proved `ministral-3-3b-25-12` (`$0.10/$0.10`) beat it by `$1.50` on output tokens.

---

## 5. Self-rating (1 to 10)

- **Discipline (8/10):** I kept genuine commits spread across five consecutive days (`Dec 16–20`), logged every session honestly in `BUILD_LOG.md`, and protected a full buffer day (`Dec 21`) instead of cramming at midnight.
- **Code quality (8/10):** Strict TypeScript with `noUncheckedIndexedAccess`, zero ESLint errors, clean separation between pure deterministic math and UI/API layers, and 27 passing automated tests give the codebase real maintainability.
- **Design sense (8/10):** The dark-slate savings hero, high-contrast WCAG typography, pure SVG waterfall breakdown, and overflow-free mobile Top-3 cards feel like a crisp developer tool rather than a generic SaaS template.
- **Problem-solving (8/10):** Modeling real provider constraints (non-stacking Groq rules, cache minimums, Haiku `>100k` jump, atomic Postgres spend-cap locks) and catching the decimal-percentage NIM quirk live showed practical debugging rigor.
- **Product thinking (8/10):** Keeping AI out of the cost math, enforcing user review on `AI inferred` fields, building honest `<$50/mo` messaging, and designing `/r/[id]` OG cards as the growth loop directly serve both users and Meterline's GTM motion.
