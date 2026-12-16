# Model Quality Tiers & Benchmark Grounding

Recommendations in PruneTheBill are deterministic and tied to **task-specific quality tiers** rather than generic "Model X is better" heuristics. Each workload line specifies a **task type** and a **quality requirement**:

- `"must stay frontier"` → Eligible models: **Tier 1 (Frontier)** for that task type.
- `"good enough is fine"` → Eligible models: **Tier 1** and **Tier 2 (Mid-Tier / Balanced)** for that task type.
- `"cheapest that works"` → Eligible models: **Tier 1**, **Tier 2**, and **Tier 3 (Small / High-Efficiency)** — *unless a task fundamentally fails on Tier 3 (see judgment notes below)*.

---

## Primary Public Benchmark & Documentation Sources

1. **Chatbot Arena / LMArena Leaderboard (Human Preference Elo & Coding/Reasoning Arena):** https://arena.ai
2. **Artificial Analysis Model Intelligence, Speed & Price Leaderboard:** https://artificialanalysis.ai/leaderboards/models
3. **LiveBench 2.0 (Contamination-Free Reasoning, Coding, Data Analysis & Agentic Benchmarks):** https://livebench.ai/
4. **SWE-bench (Real-World Software Engineering Benchmarks):** https://www.swebench.com/
5. **DeepSeek V4.1-Flash-1214 Benchmark Release Notes (Dec 14, 2026 — Terminal Bench 4.1: 61.1, OSWorld V2.1: 83.3, THU-ResearchMath: 65.7):** https://api-docs.deepseek.com/updates
6. **Google Gemini Model Selection Guide (Carbon / Neon / Hydrogen / Flash-Lite):** https://aistudio.google.com/docs/choosing-a-model
7. **OpenAI API Pricing & Tier Matrix:** https://developers.openai.com/api/docs/pricing
8. **Anthropic Claude Model Pricing & Capabilities:** https://platform.claude.com/docs/en/about-claude/pricing
9. **Mistral Models & Capabilities Catalog:** https://docs.mistral.ai/getting-started/models/
10. **Together AI Serverless Models Spec Matrix:** https://docs.together.ai/docs/serverless-models
11. **Groq Production Models & Throughput Table:** https://console.groq.com/docs/models

---

## Quality Tiers by Task Type

### 1. `chat` (Customer Support, Conversational Assistants, General Q&A)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro`, `moonshotai/Kimi-K3` | Top Elo bracket on Arena (`arena.ai`) & Artificial Analysis Intelligence Index (`artificialanalysis.ai/leaderboards/models`) |
| **Tier 2 (Balanced)** | `gpt-6.1-terra`, `gpt-4.1-2025-04-14`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `mistral-large-4-0`, `mistral-large-3-25-12`, `deepseek-flash`, `meta-models/Muse-Spark-Open-816B-A42B`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b` | High conversational instruction adherence at <$2/1M input (`aistudio.google.com/docs/choosing-a-model`, `api-docs.deepseek.com/updates`, `console.groq.com/docs/models`) |
| **Tier 3 (Small/Fast)** | `gpt-6-luna`, `gpt-4.1-mini-2025-04-14`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`, `deepseek-v4.1-flash-spot`, `meta-models/Muse-Glimmer-30B`, `nvidia/NVIDIA-Nemotron-3.5-Super-VL`, `Qwen/Qwen3.5-9B`, `openai/gpt-oss-20b` | Strong low-latency throughput (e.g., 1,000 t/s on Groq `gpt-oss-20b`) suited for straightforward single-turn chat & FAQs (`console.groq.com/docs/models`, `docs.together.ai/docs/serverless-models`) |

### 2. `classification/extraction` (Tagging, Triage, Structured JSON Extraction)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon` | Top ceiling accuracy on complex multi-label schemas (`livebench.ai`, `artificialanalysis.ai/leaderboards/models`) |
| **Tier 2 (Balanced)** | `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-4.1-2025-04-14`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `mistral-large-4-0`, `deepseek-v4-pro`, `deepseek-flash`, `openai/gpt-oss-120b`, `meta-models/Muse-Spark-Open-816B-A42B` | Native JSON/structured output compliance verified across official model matrices (`docs.together.ai/docs/serverless-models`) |
| **Tier 3 (Small/Fast)** | `gpt-6-luna`, `gpt-4.1-mini-2025-04-14`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`, `deepseek-v4.1-flash-spot`, `meta-models/Muse-Glimmer-30B`, `nvidia/NVIDIA-Nemotron-3.5-Super-VL`, `Qwen/Qwen3.5-9B`, `openai/gpt-oss-20b` | Small models match mid-tier accuracy on narrow classification/tagging with strict JSON schemas at 10x–40x lower cost (`aistudio.google.com/docs/choosing-a-model`, `docs.mistral.ai/models/ministral-3-3b-25-12`) |

### 3. `summarisation` (Digests, Meeting Notes, Ticket Rollups)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon` | Long-context synthesis & low hallucination rates (`arena.ai`, `aistudio.google.com/docs/choosing-a-model`) |
| **Tier 2 (Balanced)** | `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-4.1-2025-04-14`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `mistral-large-4-0`, `mistral-large-3-25-12`, `deepseek-v4-pro`, `deepseek-flash`, `meta-models/Muse-Spark-Open-816B-A42B`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b` | 128k–1M context windows with strong compression fidelity (`aistudio.google.com/docs/pricing`, `docs.together.ai/docs/serverless-models`) |
| **Tier 3 (Small/Fast)** | `gpt-6-luna`, `gpt-4.1-mini-2025-04-14`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`, `mistral-small-4-0-26-03`, `deepseek-v4.1-flash-spot`, `meta-models/Muse-Glimmer-30B`, `nvidia/NVIDIA-Nemotron-3.5-Super-VL`, `openai/gpt-oss-20b` | Cost-optimal for high-volume extractive summaries (`aistudio.google.com/docs/choosing-a-model`, `console.groq.com/docs/models`) |

### 4. `code generation` (IDE Autocomplete, Code Synthesis, Refactoring, Bug Fixing)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro` | Top tier on SWE-bench / SWE-bench Pro, LiveBench Coding, and Arena Coding (`swebench.com`, `arena.ai`, `livebench.ai`) |
| **Tier 2 (Balanced)** | `gpt-6.2-sol`, `gpt-6.1-terra`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-large-4-0`, `codestral-25-08`, `deepseek-flash`, `moonshotai/Kimi-K3`, `meta-models/Muse-Spark-Open-816B-A42B`, `qwen/qwen3.8-27b` | `codestral-25-08` is purpose-built for code (`docs.mistral.ai/models/codestral-25-08`); `deepseek-flash` posts Terminal Bench 4.1: 61.1 & SWE-sweep: 13.1 (`api-docs.deepseek.com/updates`); `gemini-4-hydrogen` targets everyday coding (`aistudio.google.com/docs/choosing-a-model`) |
| **Tier 3 (Small/Fast)** | `gpt-6-luna`, `gpt-4.1-mini-2025-04-14`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `deepseek-v4.1-flash-spot`, `openai/gpt-oss-120b` | Suitable only for boilerplate snippets, unit test scaffolding, or inline FIM when user selects `"cheapest that works"` |

### 5. `RAG/Q&A` (Grounded Retrieval QA, Document Citations, Knowledge Bases)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro` | Highest grounding faithfulness & long-context needle retrieval across 1M windows (`artificialanalysis.ai/leaderboards/models`, `aistudio.google.com/docs/choosing-a-model`) |
| **Tier 2 (Balanced)** | `gpt-6.1-terra`, `gpt-4.1-2025-04-14`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `mistral-large-4-0`, `mistral-large-3-25-12`, `deepseek-flash`, `moonshotai/Kimi-K3`, `meta-models/Muse-Spark-Open-816B-A42B`, `openai/gpt-oss-120b` | 1M context window (`gemini-4-hydrogen`, `deepseek-flash`, `claude-sonnet-5-5`) with aggressive prefix caching for shared corpus chunks |
| **Tier 3 (Small/Fast)** | `gpt-6-luna`, `gpt-4.1-mini-2025-04-14`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`, `mistral-small-4-0-26-03`, `deepseek-v4.1-flash-spot`, `meta-models/Muse-Glimmer-30B`, `nvidia/NVIDIA-Nemotron-3.5-Super-VL` | Effective when retrieval chunks are pre-filtered and small (`<16k` tokens) (`aistudio.google.com/docs/choosing-a-model`) |

### 6. `agentic/multi-step` (Tool-Use Loops, Planning, Autonomous Workflows)
| Tier | Models | Evidence / Source |
| :--- | :--- | :--- |
| **Tier 1 (Frontier)** | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon`, `deepseek-v4-pro`, `magistral-medium-1-2-25-09` | Highest multi-step tool reliability and reasoning consistency (`livebench.ai`, `artificialanalysis.ai/leaderboards/models`, `aistudio.google.com/docs/choosing-a-model`) |
| **Tier 2 (Balanced)** | `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `mistral-large-4-0`, `deepseek-flash`, `moonshotai/Kimi-K3`, `meta-models/Muse-Spark-Open-816B-A42B` | `DeepSeek-V4.1-Flash-1214` explicitly enhanced for long-horizon agentic tasks (OSWorld V2.1: 83.3, Terminal Bench 4.1: 61.1 — `api-docs.deepseek.com/updates`); `gemini-4-hydrogen` targets agentic workflows (`aistudio.google.com/docs/choosing-a-model`) |
| **Tier 3 (Small/Fast)** | **Gated / Excluded by policy** *(fallback floor is Tier 2)* — except constrained sub-agent routing steps (`claude-haiku-5-5`, `gpt-6-luna`, `gemini-3.5-flash-lite`) only when explicitly forced, never promoted as primary agent planner | See Judgment Note #1 below |

---

## Where Engineering Judgment Was Applied

1. **Preventing Unsafe Downgrades on `agentic/multi-step` and `code generation`:**
   Even if a user selects `"cheapest that works"` on an `agentic/multi-step` workload, we do **not** recommend ultra-tiny 3B–9B edge models (`ministral-3-3b-25-12`, `Qwen3.5-9B`, `gemini-2.5-flash-lite`) as the primary agent model. Multi-step tool loops compound a 5% per-step failure rate across 8 steps into a 34% overall task failure rate, driving retries that *increase* token spend. Instead, the lowest eligible floor for `agentic/multi-step` is **Tier 2 / capable fast reasoning** (`deepseek-flash`, `claude-haiku-5-5` / `gpt-6-luna` only as lightweight worker nodes).
2. **DeepSeek Peak vs. Off-Peak Normalization:**
   DeepSeek bills 2x during Peak UTC business hours (`01:00–04:00` and `06:00–10:00 UTC` Mon–Fri) and 50% less Off-Peak. Rather than misleadingly showing Off-Peak prices as the baseline for real-time US/global daytime apps, our catalog anchors **Peak** rates as synchronous baseline and models **50% Off-Peak** savings under the **24h-deferrable / Batch** lever.
3. **Provider-Specific Caching & Batch Non-Stacking:**
   - **Groq** explicitly states Batch (50% off) does *not* stack with Prompt Caching (`console.groq.com/docs/batch`).
   - **Together AI** serverless Batch discounts apply only to selected models (`docs.together.ai/docs/inference/batch/overview`), not all text models.
   - **OpenAI** requires `>= 1,024` tokens of static prefix (`developers.openai.com/api/docs/guides/prompt-caching`).
   - **Ministral 3B** and **Qwen 3.5 9B** do not expose cached input billing.
   Our deterministic engine encodes these exact boolean capabilities per model rather than blindly multiplying every line by `0.5 × 0.1`.
4. **Routing Split Assumption (`60% small / 40% primary`):**
   When a user chooses `"must stay frontier"` (so Lever 1 cannot replace their frontier model) or retains a Tier-1/Tier-2 model for complex tasks (`chat`, `RAG/Q&A`, `code generation`, `agentic/multi-step`), our Routing lever models a conservative **60% easy-query offload** to a fast small tier model (and `0%` on `classification/extraction` or when Lever 1 already moved 100% of traffic to the cheapest model tier). That 60/40 split is stated transparently in the UI and derived from typical production support/coding query distributions (routine lookups vs. complex edge cases).
