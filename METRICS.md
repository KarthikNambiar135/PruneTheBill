# Product & Growth Metrics (`METRICS.md`)

## North Star Metric
**Weekly Qualified Savings Audits (`WQSA`)**: the number of completed audits per week with **`≥ $1,000/month` in verified recoverable savings** (excluding sample clicks and already-lean setups).

**Why not DAU?** Teams only audit their LLM bill a few times a year—when an invoice spikes, a model launches, or budgeting opens. Optimizing for Daily Active Users would incentivize noisy notifications or fake dashboards. PruneTheBill succeeds when it brings *high-spend teams* to a single decisive insight that turns into a Meterline routing call.

## 3 Input Metrics That Drive the North Star
1. **Visitor → Completed Audit Rate (Activation):** Target `≥ 40%`. Measures whether cold Hacker News / X traffic understands the pitch and successfully passes through Plain-English intake (or manual editing) to click **Calculate Savings**.
2. **Public Share Rate (Viral K-Factor Driver):** `%` of completed audits generating a `/r/[id]` link (target `≥ 20%`), plus secondary **click-through rate from `/r/[id]` back to a new audit on `/`** (target `≥ 12%`). This measures whether engineers trust the math enough to share internally in Slack or publicly on X.
3. **Qualified Lead → Call Booked Rate (Pipeline Quality):** `%` of `>$1,000/mo` audits that submit work email **and** request a Meterline walkthrough (target `≥ 18%` email capture, `≥ 25%` call-request checkbox among high-savings leads).

## What We Would Instrument First
Before adding A/B tests or heatmaps, instrument a lightweight, privacy-safe event stream (PostHog or Supabase `analytics_events` table, zero prompt text or PII):
1. `intake_submitted` / `intake_succeeded` / `intake_fallback` (tagged with fallback `code`: `TIMEOUT`, `AI_UNAVAILABLE`, `INVALID_JSON`, `DAILY_BUDGET_REACHED`)
2. `audit_calculated` (properties: `line_count`, `savings_bucket`, `total_savings_band`, `used_ai_intake: boolean`)
3. `share_link_created` and `share_page_cta_clicked`
4. `lead_submitted` (properties: `savings_bucket`, `alert_opt_in`, `meterline_call_requested`, `email_status`)

## Numbers That Would Make Us Change Direction
- **Plain-English fallback rate `> 20%`:** Indicates NVIDIA NIM latency or schema drift is hurting activation—fix prompt/provider before spending time on marketing.
- **Visitor → Completed Audit `< 20%` after 300+ visitors:** Value proposition or form friction is too high; simplify entry to a single-line quick estimator before showing full multi-line sliders.
- **Email capture on `>$1,000/mo` audits `< 6%` (with `≥ 200` high-savings audits):** Engineers are taking the DIY fixes and ignoring Meterline. Pivot the lead hook from generic "save report" to concrete implementation artifacts (e.g., ready-to-copy provider caching diffs or shadow-traffic gateway benchmark).
