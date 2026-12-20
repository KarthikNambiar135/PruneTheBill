# Go-To-Market Plan (`GTM.md`)

## Exact Target User
**VP of Engineering or Staff Backend Engineer at a Series A–B B2B SaaS company (15–120 employees)** running at least two production LLM features (typically customer-facing RAG/chat plus an internal background classification or summarization job) spending **$3,000–$35,000/month** across OpenAI or Anthropic APIs. They own gross-margin pressure but do not have a dedicated FinOps analyst.

## The Moment They Need PruneTheBill
Their monthly cloud/API invoice just jumped 40–100% after a launch or enterprise customer onboarded, and the CFO or founder asked in Slack: *"Why is our OpenAI bill $14k now—and can we cut it without breaking quality?"* That same afternoon they search Google or Perplexity for `"OpenAI API bill too high"`, `"LLM cost optimization calculator"`, `"prompt caching vs batch API savings"`, or `"cheaper alternative to Claude Opus for ticket tagging"`.

## Where They Spend Time Online
- **Communities:** Hacker News (`Show HN` / pricing-drop threads), Reddit (`r/LocalLLaMA`, `r/OpenAI`, `r/SaaS`, `r/ExperiencedDevs`), Indie Hackers.
- **Newsletters:** *The Pragmatic Engineer*, *Latent Space* (`ainews`), *TLDR AI*, *Ben's Bites*, *ByteByteGo*.
- **Discord / Slack:** Latent Space Discord, OpenAI Developer Community, Anthropic/Claude Developers, MLOps Community Slack (`#llmops`), and YC Bookface / founder Slack groups.
- **X Lists:** Applied-AI engineering leads, FinOps builders, and open-weight inference maintainers (Together, Groq, DeepSeek, Mistral release threads).

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–5 — Warm Audits (15 users):** Post a real anonymized teardown of our sample stack (`$9k/mo → $1.4k/mo`) inside MLOps Community Slack, Latent Space Discord, and 10 founder DMs, offering a free 10-minute review if they paste their anonymized numbers.
2. **Days 6–10 — Show HN Launch (40 users):** Ship `Show HN: PruneTheBill – Audit your LLM bill across 7 providers (zero AI in the math)`. Lead with our counter-intuitive engineering hooks: non-double-counted waterfall math, Groq's non-stacking Batch+Cache quirk, and Haiku's `>100k` cliff.
3. **Days 11–20 — Pricing-News Teardowns (25 users):** Whenever a major provider drops rates or launches a Flash tier, publish a 6-tweet X thread + `r/LocalLLaMA` comment showing exact dollar savings on a realistic workload, linking straight to a pre-saved `/r/[id]` share URL with the dynamic OG savings card.
4. **Days 21–30 — Micro-Newsletter Swaps & OSS PRs (20 users):** Pitch a short calculator blurb to *Latent Space* / *TLDR AI* free tool roundups and share the `PRICING_SOURCES.md` methodology in developer Discord channels where engineers compare model rates.

## Distribution Channel Only Meterline Can Own
**Meterline's existing routing-gateway and sales-pipeline telemetry.** Whenever a prospect asks Meterline for committed-capacity quotes, Meterline's AEs and gateway onboarding flow can send a personalized, pre-populated PruneTheBill link showing list-price waste *before* the sales call. Third-party calculators cannot replicate live gateway shadow-traffic data—turning real invoice history into instant, defensible ROI reports and viral `/r/[id]` shares inside engineering teams.

## Good Week-1 Numbers
- **300+ unique visitors** from Show HN, Slack/Discord, and X.
- **120+ completed deterministic audits** (`≥40%` visitor-to-audit completion).
- **25+ public share links created** (`≥20%` of audits).
- **18+ email captures** (`≥15%` of audits), with **4+ qualified calls booked** from `>$1,000/mo` savings workloads.
