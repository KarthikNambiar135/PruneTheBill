# Build Log — PruneTheBill

## Day 1 — 2026-12-16
**Hours worked:** 2.5
**Shipped today:** Defined product positioning and name (`PruneTheBill by Meterline`), verified live API pricing and prompt-caching/batch rules directly from official docs across 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, Groq) in `PRICING_SOURCES.md` and `MODEL_TIERS.md`, initialized the git repository, scaffolded Next.js + TypeScript + Tailwind + Vitest + GitHub Actions CI.
**Learned:** DeepSeek's API bills 2x during Peak UTC windows vs Off-Peak (giving 24h-deferrable jobs an automatic 50% off-peak path rather than a separate Batch API), and Groq explicitly does not stack Batch (50%) with Prompt Caching (50%). Encoding per-model capability flags instead of a single flat multiplier avoids inflated savings estimates.
**Stuck on:** Local `nvm4w` defaulted to Node 20 while `npm` v12 expects Node 22+/26; resolved by targeting the installed Node 26.5.0 binary (`C:\Program Files\nodejs`) and pinning Node 22+ in CI. Also verifying exact NVIDIA NIM parameters for `nvidia/nemotron-3.5-lightning-30b-a3b` (`enable_thinking: false` / JSON mode) so plain-English parsing stays fast.
**Tomorrow:** Implement the full 7-provider model catalog (`src/data/models.ts`) and the deterministic non-double-counting waterfall cost engine (`src/lib/cost-engine.ts`) with Vitest proof tests.
