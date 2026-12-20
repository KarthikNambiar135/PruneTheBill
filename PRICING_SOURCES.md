# Pricing Sources

All per-token rates below are in **USD per 1,000,000 (1M) tokens** and were verified directly from official vendor documentation on **2026-12-16**. Any pricing change should update both this file and `src/data/models.ts`.

---

## OpenAI

- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write (30m TTL) $10.00 (12h TTL $20.00) / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $4.00 / output $20.00 / cached read $0.20 per 1M tokens (50% off standard) — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write (30m TTL) $2.50 / read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $1.00 / output $5.00 / cached read $0.05 per 1M tokens (50% off standard) — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6.1-terra`: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write (30m TTL) $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $0.50 / output $2.50 / cached read $0.025 per 1M tokens (50% off standard) — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write (30m TTL) $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $0.05 / output $0.25 / cached read $0.005 per 1M tokens (50% off standard) — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-4.1-2025-04-14` (Legacy / Deprecated baseline): input $3.00 / output $12.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write $3.00 (no write surcharge) / read $0.75 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $1.50 / output $6.00 / cached read $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- `gpt-4.1-mini-2025-04-14` (Legacy / Deprecated baseline): input $0.80 / output $3.20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.80 (no write surcharge) / read $0.20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
  - Batch API: input $0.40 / output $1.60 / cached read $0.10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching minimum threshold note: automatic caching applies to prompt prefixes >= 1,024 tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16

---

## Anthropic

- `claude-fable-5-2` (Claude Fable 5.2): input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write (5m TTL) $10.00 (1h TTL $16.00) / read $0.20 per 1M tokens (0.025x) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API: input $4.00 / output $20.00 per 1M tokens (50% off; stacks with caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-opus-5-5` (Claude Opus 5.5): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write (5m TTL) $5.00 (1h TTL $8.00) / read $0.20 per 1M tokens (0.05x) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API: input $2.00 / output $10.00 per 1M tokens (50% off) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-sonnet-5-5` (Claude Sonnet 5.5): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write (5m TTL) $2.50 (1h TTL $4.00) / read $0.10 per 1M tokens (0.05x) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API: input $1.00 / output $5.00 per 1M tokens (50% off) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- `claude-haiku-5-5` (Claude Haiku 5.5, prompts <= 100k tokens): input $0.10 / output $0.50 per 1M tokens (>100k prompts: $0.50 input / $2.50 output) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Prompt caching: write (5m TTL) $0.125 (1h TTL $0.20) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
  - Batch API: input $0.05 / output $0.25 per 1M tokens (50% off) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

---

## Google (Gemini)

- `gemini-4-carbon`: input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: implicit caching only; write $4.00 (no surcharge before Jan 12, 2027) / read $0.20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $2.00 / output $10.00 / cached read $0.10 per 1M tokens (50% off) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-4-neon`: input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: implicit caching only; write $3.00 / read $0.15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $1.50 / output $7.50 / cached read $0.075 per 1M tokens (50% off) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-4-hydrogen`: input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: implicit caching only; write $1.50 / read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $0.75 / output $3.75 / cached read $0.0375 per 1M tokens (50% off) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.8-flash`: input $0.75 / output $3.75 per 1M tokens (introductory rate through Dec 31, 2026; $1.50/$7.50 starting Jan 1, 2027) — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.75 / read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $0.375 / output $1.875 / cached read $0.0375 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-3.5-flash-lite`: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.30 / read $0.03 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $0.15 / output $1.25 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Prompt caching: write $0.10 / read $0.01 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
  - Batch API: input $0.05 / output $0.20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16

---

## Mistral

- `mistral-large-4-0` (Mistral Large 4): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/models/mistral-large-4-0 — checked 2026-12-16
  - Prompt caching: write $0.70 / read $0.07 per 1M tokens (10% of base input) — https://docs.mistral.ai/models/mistral-large-4-0 & https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount on input and output ($0.35 / $1.05 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16
- `magistral-medium-1-2-25-09` (Magistral Medium): input $2.00 / output $5.00 per 1M tokens — https://docs.mistral.ai/models/magistral-medium-1-2-25-09 — checked 2026-12-16
  - Prompt caching: read $0.20 per 1M tokens (10% of base input policy) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount ($1.00 / $2.50 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16
- `mistral-large-3-25-12` (Mistral Large 3, deprecated Oct 31, 2026 — retained as legacy baseline): input $0.50 / output $1.50 per 1M tokens — https://docs.mistral.ai/models/mistral-large-3-25-12 — checked 2026-12-20
  - Prompt caching: write $0.50 / read $0.05 per 1M tokens (10% of base input policy) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20
  - Batch API: 50% discount ($0.25 / $0.75 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-20
- `codestral-25-08` (Codestral 25.08): input $0.30 / output $0.90 per 1M tokens — https://docs.mistral.ai/models/codestral-25-08 — checked 2026-12-16
  - Prompt caching: read $0.03 per 1M tokens (10% of base input policy) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount ($0.15 / $0.45 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16
- `mistral-small-4-0-26-03` (Mistral Small 4): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/models/mistral-small-4-0-26-03 — checked 2026-12-16
  - Prompt caching: read $0.015 per 1M tokens (10% of base input policy) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount ($0.075 / $0.30 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16
- `ministral-3-3b-25-12` (Ministral 3 3B): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/models/ministral-3-3b-25-12 — checked 2026-12-16
  - Prompt caching: not enabled on edge 3B tier (engine applies $0 caching savings) — https://docs.mistral.ai/models/ministral-3-3b-25-12 — checked 2026-12-16
  - Batch API: 50% discount ($0.05 / $0.05 per 1M tokens) — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16

---

## DeepSeek

> Note: DeepSeek's first-party API uses two active model endpoints (`deepseek-v4-pro` and `deepseek-flash`, which serves `DeepSeek-V4.1-Flash-1214`) billed on **Peak** (01:00–04:00 and 06:00–10:00 UTC Mon–Fri) vs **Off-Peak** (50% discount during all other hours, weekends, and Chinese public holidays). In our cost engine, synchronous real-time traffic uses Peak rates as a conservative baseline, and 24-hour deferrable ("batch-eligible") traffic uses DeepSeek's 50% Off-Peak window. We also include the open-weight hosted spot variant on Together AI for completeness.

- `deepseek-v4-pro` (DeepSeek-V4-Pro-0813): Peak input $1.32 / output $3.96 per 1M tokens (Off-Peak: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Prompt caching: write (cache miss) $1.32 / read (cache hit) $0.044 Peak ($0.022 Off-Peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ & https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-16
  - Batch / 24h-deferrable (Off-Peak scheduling): 50% discount ($0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- `deepseek-flash` (DeepSeek-V4.1-Flash-1214): Peak input $0.30 / output $1.20 per 1M tokens (Off-Peak: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing/ & https://api-docs.deepseek.com/updates — checked 2026-12-16
  - Prompt caching: write (cache miss) $0.30 / read (cache hit) $0.006 Peak ($0.003 Off-Peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
  - Batch / 24h-deferrable (Off-Peak scheduling): 50% discount ($0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-16
- `deepseek-v4.1-flash-spot` (DeepSeek V4.1 Flash 1017 Spot via Together AI — smallest-cost DeepSeek tier): input $0.20 / output $0.80 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: read $0.004 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16

---

## Hosted Open-Weight: Together AI

- `moonshotai/Kimi-K3` (Flagship Open-Weight): input $3.00 / output $15.00 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: write $3.00 / read $0.30 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `meta-models/Muse-Spark-Open-816B-A42B` (Meta Flagship Open-Weight): input $1.25 / output $4.25 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: write $1.25 / read $0.15 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `meta-models/Muse-Glimmer-30B` (Meta Mid-tier Open-Weight): input $0.35 / output $1.50 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: write $0.35 / read $0.04 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `nvidia/NVIDIA-Nemotron-3.5-Super-VL` (Small/Fast Open-Weight): input $0.15 / output $0.50 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: write $0.15 / read $0.02 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- `Qwen/Qwen3.5-9B` (Smallest Open-Weight): input $0.17 / output $0.25 per 1M tokens — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
  - Prompt caching: not offered (`-` on Together serverless table; engine applies $0 caching savings) — https://docs.together.ai/docs/serverless-models — checked 2026-12-16
- Batch API note: Together AI Batch API offers discounts only on explicitly selected models (not blanket 50% across all text serverless endpoints), so the engine conservatively sets Together text batch discount to `0%` — https://docs.together.ai/docs/inference/batch/overview — checked 2026-12-16

---

## Hosted Open-Weight: Groq

- `qwen/qwen3.8-27b` (Groq Flagship/Mid LPU): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: not listed on Groq pricing/cache tier — https://console.groq.com/docs/models — checked 2026-12-16
  - Batch API: 50% discount ($0.40 / $2.00 per 1M tokens) — https://console.groq.com/docs/batch — checked 2026-12-16
- `openai/gpt-oss-120b` (Groq High-Speed Mid-tier, 500 t/s): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: 50% discount on cached input ($0.165 per 1M tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount ($0.165 / $0.355 per 1M tokens; **does not stack with prompt caching**) — https://console.groq.com/docs/batch — checked 2026-12-16
- `openai/gpt-oss-20b` (Groq Smallest / Ultra-Fast LPU, 1,000 t/s): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
  - Prompt caching: 50% discount on cached input ($0.085 per 1M tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
  - Batch API: 50% discount ($0.085 / $0.18 per 1M tokens; **does not stack with prompt caching**) — https://console.groq.com/docs/batch — checked 2026-12-16
