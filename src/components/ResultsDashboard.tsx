"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  PhoneCall,
  Sparkles,
} from "lucide-react";
import { LeverContributionChart } from "@/components/LeverContributionChart";
import { getQualityTierBadge } from "@/lib/chart-data";
import { formatInt, formatUsd } from "@/lib/format";
import { QUALITY_REQUIREMENT_LABELS, TASK_TYPE_LABELS } from "@/lib/schemas";
import type { AuditSummary, LineAuditResult, WorkloadLine } from "@/lib/types";

interface ResultsDashboardProps {
  audit: AuditSummary;
  lines?: WorkloadLine[];
  needsRecalc?: boolean;
  isPublicShare?: boolean;
  leadCaptureSlot?: React.ReactNode;
}

function buildClipboardSummary(audit: AuditSummary): string {
  const header = [
    "PruneTheBill LLM Cost Audit",
    `Current Spend: ${formatUsd(audit.currentMonthlySpend)}/mo`,
    `Self-Serve Optimised: ${formatUsd(audit.selfServeOptimizedMonthlySpend)}/mo`,
    `With Meterline (-20%): ${formatUsd(audit.finalMonthlySpendWithMeterline)}/mo`,
    `Total Annual Savings: ${formatUsd(audit.totalAnnualSavings)}/yr (${Math.round(audit.percentSavedTotal)}% lower)`,
    "",
  ];
  const rows = audit.lineResults.map(
    (r) =>
      `- ${r.lineName}: ${r.currentModelName} (${formatUsd(r.currentMonthlyCost)}/mo) -> ${r.recommendedModelName} (${formatUsd(r.selfServeOptimizedCost)}/mo) | Saves ${formatUsd(r.totalMonthlySavingsWithMeterline)}/mo`,
  );
  return [...header, ...rows].join("\n");
}

function LineLeverPills({ result }: { result: LineAuditResult }) {
  const items = [
    { label: "Downgrade", value: result.levers.downgradeSavings },
    { label: "Caching", value: result.levers.cachingSavings },
    { label: "Batch / Off-Peak", value: result.levers.batchSavings },
    { label: "Routing", value: result.levers.routingSavings },
    { label: "Meterline (-20%)", value: result.levers.meterlineSavings },
  ];

  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Per-lever savings">
      {items.map((item) => (
        <span
          key={item.label}
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs tabular-nums ${
            item.value > 0
              ? "border-emerald-200 bg-emerald-50 font-medium text-emerald-900"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          {item.label}:{" "}
          {item.value > 0 ? `-${formatUsd(item.value)}` : "$0.00"}
        </span>
      ))}
    </div>
  );
}

export function ResultsDashboard({
  audit,
  lines,
  needsRecalc = false,
  isPublicShare = false,
  leadCaptureSlot,
}: ResultsDashboardProps) {
  const [copied, setCopied] = useState(false);

  const lineMap = new Map((lines ?? []).map((l) => [l.id, l]));

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(buildClipboardSummary(audit));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Screenshot-ready Hero Summary Card */}
      <section
        aria-labelledby="results-hero-heading"
        className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isPublicShare ? "Public Audit Snapshot" : "PruneTheBill Audit"}
            </span>
            {needsRecalc && (
              <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                Inputs changed — click Recalculate Savings
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Copied summary
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                Copy summary
              </>
            )}
          </button>
        </div>

        <h2 id="results-hero-heading" className="sr-only">
          Monthly and Annual LLM Cost Savings Summary
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Current Monthly Spend
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
              {formatUsd(audit.currentMonthlySpend)}
            </p>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {formatUsd(audit.currentMonthlySpend * 12)}/year at current list
              rates
            </p>
          </div>

          <div className="rounded-xl border border-teal-700/60 bg-teal-950/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-teal-200">
              Optimised Monthly Spend
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
              {formatUsd(audit.selfServeOptimizedMonthlySpend)}
            </p>
            <p className="mt-1 text-xs text-teal-200 tabular-nums">
              {formatUsd(audit.finalMonthlySpendWithMeterline)}/mo with Meterline
              (-20% capacity)
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200">
              Total Annual Savings
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-emerald-300 tabular-nums sm:text-4xl">
              {formatUsd(audit.totalAnnualSavings)}
            </p>
            <p className="mt-1 text-xs text-emerald-200 tabular-nums">
              {formatUsd(audit.totalMonthlySavings)}/mo (
              {Math.round(audit.percentSavedTotal)}% cut ·{" "}
              {formatUsd(audit.selfServeAnnualSavings)}/yr DIY)
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-300">
          {audit.waterfallOrderExplanation}
        </p>
      </section>

      {/* 2. Threshold-Aware Honest Callout (>$1,000/mo Meterline vs <$50/mo Already Efficient) */}
      {audit.savingsBucket === "high_meterline" && (
        <section
          aria-labelledby="meterline-callout-heading"
          className="rounded-xl border-2 border-teal-700 bg-teal-950 p-5 text-white shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                High-Savings Workload (&gt;$1,000/mo)
              </div>
              <h3
                id="meterline-callout-heading"
                className="text-lg font-bold text-white"
              >
                Capture {formatUsd(audit.meterlineMonthlySavings)}/mo extra with
                Meterline
              </h3>
              <p className="max-w-2xl text-sm text-teal-100">
                DIY changes save{" "}
                <strong className="text-white tabular-nums">
                  {formatUsd(audit.selfServeMonthlySavings)}/mo
                </strong>
                . Routing your remaining{" "}
                <strong className="text-white tabular-nums">
                  {formatUsd(audit.selfServeOptimizedMonthlySpend)}/mo
                </strong>{" "}
                through Meterline’s committed-use gateway cuts a flat{" "}
                <strong className="text-emerald-300">20% off list price</strong>{" "}
                and automates your easy/hard query routing without extra code.
              </p>
            </div>

            {!leadCaptureSlot && !isPublicShare && (
              <a
                href="#save-share-section"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                Save report &amp; book call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
      )}

      {audit.savingsBucket === "already_efficient" && (
        <section
          aria-labelledby="lean-callout-heading"
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-slate-900 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-900">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Honest check: already lean (&lt;$50/mo)
              </div>
              <h3
                id="lean-callout-heading"
                className="text-base font-bold text-slate-900"
              >
                We won’t invent fake savings for an already-efficient stack.
              </h3>
              <p className="max-w-2xl text-sm text-slate-700">
                {audit.bucketMessage} Your total potential savings are{" "}
                <strong className="tabular-nums">
                  {formatUsd(audit.totalMonthlySavings)}/mo
                </strong>
                . Instead of tuning pennies today, get notified when providers
                cut rates on the models you already run.
              </p>
            </div>
            {!leadCaptureSlot && !isPublicShare && (
              <a
                href="#save-share-section"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-700 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Tell me when prices drop
              </a>
            )}
          </div>
        </section>
      )}

      {audit.savingsBucket === "standard" && (
        <section
          aria-labelledby="standard-callout-heading"
          className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-slate-900"
        >
          <h3 id="standard-callout-heading" className="text-sm font-bold">
            {audit.isAlreadySelfServeOptimal
              ? "Your configuration is already DIY-optimal"
              : "Actionable savings ready to capture"}
          </h3>
          <p className="mt-0.5 text-sm text-slate-700">{audit.bucketMessage}</p>
        </section>
      )}

      {/* 3. SVG Lever Contribution Chart */}
      <LeverContributionChart audit={audit} />

      {/* 4. Per-Line Breakdown & Top 3 Model Options */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="line-breakdown-heading"
            className="text-lg font-bold text-slate-900"
          >
            Per-Workload Recommendations &amp; Top 3 Model Comparisons
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            {audit.lineResults.length} workload{" "}
            {audit.lineResults.length === 1 ? "line" : "lines"} audited
          </span>
        </div>

        <div className="space-y-5">
          {audit.lineResults.map((result) => {
            const inputLine = lineMap.get(result.lineId);

            return (
              <article
                key={result.lineId}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                {/* Header & Change Arrow */}
                <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-bold text-slate-900">
                        {result.lineName}
                      </h4>
                      {inputLine && (
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                          {formatInt(inputLine.requestsPerMonth)} req/mo ·{" "}
                          {formatInt(inputLine.avgInputTokens)} in /{" "}
                          {formatInt(inputLine.avgOutputTokens)} out ·{" "}
                          {TASK_TYPE_LABELS[inputLine.taskType]} ·{" "}
                          {QUALITY_REQUIREMENT_LABELS[inputLine.qualityRequirement]}
                        </span>
                      )}
                    </div>

                    <p className="flex flex-wrap items-center gap-2 text-sm text-slate-800">
                      <span className="font-medium text-slate-700">
                        {result.currentModelName}{" "}
                        <span className="tabular-nums text-slate-600">
                          ({formatUsd(result.currentMonthlyCost)}/mo)
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-teal-700"
                        aria-hidden="true"
                      />
                      <span className="font-bold text-teal-800">
                        {result.recommendedModelName}{" "}
                        <span className="font-semibold tabular-nums">
                          ({formatUsd(result.selfServeOptimizedCost)}/mo DIY ·{" "}
                          {formatUsd(result.finalMonthlyCostWithMeterline)}/mo w/
                          Meterline)
                        </span>
                      </span>
                    </p>
                  </div>

                  <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-950 tabular-nums">
                    Saves {formatUsd(result.totalMonthlySavingsWithMeterline)}/mo
                  </span>
                </div>

                {/* One-sentence justification + Per-lever pills */}
                <div className="mt-4 space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    {result.oneSentenceReason}
                  </p>
                  <LineLeverPills result={result} />

                  <dl className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 sm:grid-cols-3">
                    <div>
                      <dt className="font-semibold text-slate-900">
                        Prompt Caching
                      </dt>
                      <dd className="mt-0.5">{result.cachingNote}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-900">
                        Batch / Off-Peak
                      </dt>
                      <dd className="mt-0.5">{result.batchNote}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-900">
                        Traffic Routing
                      </dt>
                      <dd className="mt-0.5">{result.routingPlan.rationale}</dd>
                    </div>
                  </dl>
                </div>

                {/* Top 3 Model Comparison */}
                <div className="mt-5 space-y-2.5">
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Top {result.topThreeOptions.length} Eligible Model Options
                    (Standard List Rate Comparison)
                  </h5>

                  {/* Desktop Table */}
                  <div className="hidden overflow-hidden rounded-lg border border-slate-200 sm:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Option
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Provider
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Quality Tier
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Projected Base Cost
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Trade-off
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {result.topThreeOptions.map((opt, idx) => {
                          const tierBadge = getQualityTierBadge(opt.qualityTier);
                          const isRecommended =
                            opt.modelId === result.recommendedModelId;
                          const isCurrent =
                            opt.modelId === result.currentModelId;
                          return (
                            <tr
                              key={opt.modelId}
                              className={
                                isRecommended ? "bg-teal-50/40" : undefined
                              }
                            >
                              <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                                <span className="mr-1.5 text-slate-600 tabular-nums">
                                  #{idx + 1}
                                </span>
                                {opt.displayName}
                                {isRecommended && (
                                  <span className="ml-2 rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                    Recommended
                                  </span>
                                )}
                                {isCurrent && (
                                  <span className="ml-1.5 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-800">
                                    Current
                                  </span>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-700">
                                {opt.providerLabel}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <span
                                  className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${tierBadge.className}`}
                                >
                                  {tierBadge.label}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 font-bold text-slate-900 tabular-nums">
                                {formatUsd(opt.projectedMonthlyCost)}/mo
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-700">
                                {opt.tradeOff}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards (zero horizontal scroll overflow) */}
                  <div className="space-y-2 sm:hidden">
                    {result.topThreeOptions.map((opt, idx) => {
                      const tierBadge = getQualityTierBadge(opt.qualityTier);
                      const isRecommended =
                        opt.modelId === result.recommendedModelId;
                      const isCurrent = opt.modelId === result.currentModelId;
                      return (
                        <div
                          key={opt.modelId}
                          className={`rounded-lg border p-3 text-xs ${
                            isRecommended
                              ? "border-teal-300 bg-teal-50/40"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-900">
                                #{idx + 1} {opt.displayName}
                              </p>
                              <p className="text-slate-600">
                                {opt.providerLabel}
                              </p>
                            </div>
                            <p className="font-bold text-slate-900 tabular-nums">
                              {formatUsd(opt.projectedMonthlyCost)}/mo
                            </p>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${tierBadge.className}`}
                            >
                              {tierBadge.label}
                            </span>
                            {isRecommended && (
                              <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                Recommended
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-800">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-slate-700">{opt.tradeOff}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Lead Capture / Save & Share Slot (wired to Supabase & Resend in Phase 4) */}
      {leadCaptureSlot ? (
        leadCaptureSlot
      ) : !isPublicShare ? (
        <section
          id="save-share-section"
          aria-labelledby="save-share-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <h3
            id="save-share-heading"
            className="text-base font-bold text-slate-900"
          >
            {audit.savingsBucket === "already_efficient"
              ? "Get notified when prices drop for your stack"
              : "Save, email & share this audit"}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {audit.savingsBucket === "already_efficient"
              ? "Price-drop email alerts and persistent shareable URLs are arriving in the next milestone (Phase 4)."
              : "Persistent report saving, transactional email delivery, and shareable public OG links (/r/[id]) will connect in Phase 4. Use “Copy summary” above to share right now."}
          </p>
        </section>
      ) : null}
    </div>
  );
}
