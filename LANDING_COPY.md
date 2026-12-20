# Landing Page Copy (`LANDING_COPY.md`)

## Hero Headline _(9 words)_
**See where your LLM API bill is leaking.**

## Subheadline _(23 words)_
Compare 33 verified models across 7 providers to uncover safe downgrades, prompt caching, batch pricing, and routing savings with zero AI guesswork.

## Primary CTA Copy
- **Primary action:** `Calculate Savings →`
- **Intake helper action:** `Fill form with AI`
- **High-savings CTA (`>$1,000/mo`):** `Save report & book call`
- **Already-lean CTA (`<$50/mo`):** `Notify me on price drops`

---

## Social Proof Block _(MOCKED — for layout/copy preview only)_

> **Disclaimer:** All testimonials and usage figures below are **mocked placeholder copy** created for the fictional company Meterline. They are not real customer endorsements.

- **[MOCKED]** *"We were routing 200k nightly ticket-tagging jobs through a frontier model because nobody wanted to do the spreadsheet math. PruneTheBill paid for our quarter in five minutes."* — **S.R., VP Engineering at FinchOps (Series A, mocked)**
- **[MOCKED]** *"The first LLM calculator that actually respects minimum cache-token floors and Groq's non-stacking batch rules instead of slapping 50% off everything."* — **M.K., Staff Backend Engineer at RelayGrid (Series B, mocked)**
- **[MOCKED]** *`1,400+` anonymous audits run · `$1.8M` annualized waste flagged across 7 providers (mocked figures).*

---

## Frequently Asked Questions (5 Real Questions)

1. **Is my data stored?**  
   Your workload inputs stay in your browser (`localStorage`) unless you explicitly click **Get share link without email** or **Email me this report**. Saved public reports (`/r/[id]`) store only anonymized workload numbers, models, and cost totals—your email, company name, and role live in a locked-down separate table and never appear in the public URL or preview image. We never store your product's actual prompts.

2. **How accurate is this?**  
   Every token price, cache multiplier, minimum cache-prefix floor, and batch discount comes directly from official vendor documentation verified on `2026-12-16` (listed in `PRICING_SOURCES.md`). Levers run sequentially (`Downgrade → Caching → Batch → Routing → Meterline 20%`) so savings never double-count. Output token counts and traffic splits (`60%` easy-query routing, `40%` for agentic tasks) are transparent estimates you should validate against your own staging evals.

3. **Do you use AI to calculate my savings?**  
   No. The optional plain-English box uses an LLM *only* to pre-fill the structured form, and every AI-estimated field is flagged with an `AI inferred` badge for you to review or edit first. All cost calculations, model rankings, and recommendations are 100% deterministic TypeScript math.

4. **Why doesn't the calculator recommend tiny 3B models for my coding agent?**  
   Cheap models lose money if a 5% per-step tool failure causes retry loops across an 8-step agent run. Our `agentic_multi_step` policy floors primary planners at capable Tier-2 models and caps cheap worker sub-step routing at 40% (`MODEL_TIERS.md`).

5. **What if my setup is already efficient?**  
   We tell you honestly. If recoverable savings fall under `$50/month`, we skip fake recommendations and offer a simple price-drop alert so you only hear from us when providers cut rates on the models you already use.
