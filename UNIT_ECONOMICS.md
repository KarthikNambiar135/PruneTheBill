# Unit Economics (`UNIT_ECONOMICS.md`)

## Customer Lifetime Value (LTV) to Meterline
Meterline earns revenue from committed-use LLM API capacity resold at a **20% discount off provider list price** (procured via wholesale/volume commitments) plus its smart routing gateway platform fee.

**Assumptions (stated conservatively for Series A–B ICP):**
- Average converted customer post-optimization API spend: **$10,000/month** (`$120,000/year` throughput).
- Gross margin on wholesale capacity spread + routing SaaS layer: **18%** (blended after cloud/gateway infra and payment fees).
- Monthly gross profit per customer: `$10,000 × 0.18 =` **$1,800/month** (`$21,600/year` gross profit).
- Average retention / payback horizon: **24 months** (logo churn ~3.5%/mo, net-dollar expansion offsets part of churn via rising token volume).
- **Customer LTV (gross profit basis):** `$1,800 × 24 =` **$43,200** (conservative annual contract value / gross-profit equivalent: **$21,600/yr**).

*(Note: On an ARR basis recognizing Meterline's net gateway fee + net capacity spread rather than pass-through token spend, assume average net ARR per customer = **$24,000/yr** ($2,000/mo) — used below for the $1M ARR math.)*

## Customer Acquisition Cost (CAC) by GTM Channel
- **Infrastructure & LLM cost per visitor:** NVIDIA NIM intake costs `~$0.0005` per parse (hard-capped `<$4.90/day` → max `$147/month`), Supabase + Resend + Vercel start on free/low tiers (`~$45/month` total fixed tool cost).
- **Show HN & Organic Community Posts:** `$0` ad spend + ~12 hrs founder/eng time (`$900` imputed) for ~400 visitors → **~$2.25/visitor**, assuming 0.7% visitor-to-customer ≈ **$320 CAC** (pure cash CAC ≈ **$20**).
- **X Pricing Teardowns & Newsletters:** `$0` cash + ~6 hrs/month content time (`$450` imputed) for ~300 visitors → **$1.50/visitor**, at 0.5% conversion ≈ **$300 CAC**.
- **Meterline Outbound / Pre-Call AE Links:** Sales-assisted cycle (~3 hrs AE/SE time + tooling ≈ `$600` per qualified lead, ~20% close rate) ≈ **$3,000 CAC**.
- **Blended tool-led CAC (cash + sales closing time):** **~$1,200–$1,800** per closed customer → **LTV:CAC ≈ 24×–36×** (payback in **< 1.5 months**).

## Conversion Rates Required to Break Even
Per **1,000 unique visitors** (~`$1,800` blended creator/infra/AE cost at early stage):
- Suppose **35%** complete an audit → **350 reports**.
- **15%** of reports save email (`high_meterline` + standard) → **52 emails**.
- **15%** of emails book a Meterline call → **7.8 calls booked** (~2.2% of completed audits).
- **15%** of calls close into paying customers → **1.17 customers**.
- Gross profit earned: `1.17 × $21,600/yr =` **$25,272** year-1 gross profit against `$1,800` cost.
- **Break-even floor:** Just **0.08% visitor-to-customer** (i.e. **1 customer per 1,200 visitors**, or `15% email × 6% call × 10% close` on 1,000 reports) covers direct hosting, LLM key spend, and AE time.

## Path to $1M ARR in 18 Months
Target: **$1,000,000 net ARR** ÷ **$24,000 average net ARR/customer** = **42 paying customers** in 18 months (~**2.3 new customers/month**, or ~3.5/month accounting for 12% annual logo churn → **~50 total wins**).

Working backward from 50 won customers at realistic B2B tool-led rates:
- `50 customers ÷ 20% close rate` = **250 qualified sales calls** (~14 calls/month).
- `250 calls ÷ 12% email-to-call rate` = **2,083 qualified email leads** (~116 leads/month, prioritizing `>$1,000/mo` savings audits).
- `2,083 leads ÷ 15% report-to-email rate` = **~13,900 completed audits** (~770/month).
- `13,900 audits ÷ 40% visitor-to-audit rate` = **~34,750 total visitors** over 18 months (~**1,930/month**).

**What must be true:**
1. **Repeatability beyond one Show HN spike:** Every major model launch/price cut must trigger a fresh `/r/[id]` share wave delivering ~1,500–2,000 monthly visitors.
2. **High-savings qualification holds:** At least **35%** of submitted emails must come from teams spending `>$3,000/mo` so AE call close rates stay near 20%.
3. **Trust converts to routing adoption:** Engineering leads trust the non-double-counted waterfall math enough to book a call instead of only copying DIY advice.
