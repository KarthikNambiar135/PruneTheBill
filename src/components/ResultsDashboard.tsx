"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Copy } from "lucide-react";
import { LeverContributionChart } from "@/components/LeverContributionChart";
import { getQualityTierBadge } from "@/lib/chart-data";
import { formatInt, formatUsd } from "@/lib/format";
import { TASK_TYPE_LABELS } from "@/lib/schemas";
import type { AuditSummary, WorkloadLine } from "@/lib/types";

interface ResultsDashboardProps {
  audit: AuditSummary;
  lines?: WorkloadLine[];
  needsRecalc?: boolean;
  isPublicShare?: boolean;
  leadCaptureSlot?: React.ReactNode;
}

function buildClipboardSummary(audit: AuditSummary): string {
  const header = [
    `Current: ${formatUsd(audit.currentMonthlySpend)}/mo`,
    `Optimised: ${formatUsd(audit.selfServeOptimizedMonthlySpend)}/mo (${formatUsd(audit.finalMonthlySpendWithMeterline)}/mo w/ Meterline -20%)`,
    `Savings: ${formatUsd(audit.totalAnnualSavings)}/yr (${Math.round(audit.percentSavedTotal)}% lower)`,
    "",
  ];
  const rows = audit.lineResults.map(
    (r) =>
      `- ${r.lineName}: ${r.currentModelName} (${formatUsd(r.currentMonthlyCost)}) -> ${r.recommendedModelName} (${formatUsd(r.selfServeOptimizedCost)}) | -${formatUsd(r.totalMonthlySavingsWithMeterline)}/mo`,
  );
  return [...header, ...rows].join("\n");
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
      {/* 1. Single Focal Summary Card */}
      <section
        aria-labelledby="results-hero-heading"
        className="rounded-xl bg-slate-900 p-5 text-white shadow-[0_2px_8px_rgba(15,23,42,0.12)] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2
              id="results-hero-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              {isPublicShare ? "Shared audit snapshot" : "Estimated savings"}
            </h2>
            {needsRecalc && (
              <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-xs font-medium text-amber-200">
                Inputs changed — recalculate
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                Copy summary
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-baseline gap-2 tabular-nums">
              <span className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                {formatUsd(audit.totalAnnualSavings)}
              </span>
              <span className="text-base font-medium text-slate-300">/yr</span>
            </p>
            <p className="mt-1 text-sm text-teal-300 tabular-nums">
              {formatUsd(audit.totalMonthlySavings)}/mo saved ·{" "}
              {Math.round(audit.percentSavedTotal)}% lower bill
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-800 pt-4 text-sm sm:border-t-0 sm:pt-0">
            <div>
              <p className="text-xs text-slate-400">Current bill</p>
              <p className="font-semibold text-white tabular-nums">
                {formatUsd(audit.currentMonthlySpend)}/mo
              </p>
            </div>
            <ArrowRight
              className="hidden h-4 w-4 text-slate-500 sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-slate-400">Optimised (DIY)</p>
              <p className="font-semibold text-white tabular-nums">
                {formatUsd(audit.selfServeOptimizedMonthlySpend)}/mo
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">With Meterline (-20%)</p>
              <p className="font-semibold text-teal-300 tabular-nums">
                {formatUsd(audit.finalMonthlySpendWithMeterline)}/mo
              </p>
            </div>
          </div>
        </div>

        {audit.savingsBucket === "high_meterline" && (
          <div className="mt-5 flex flex-col gap-3 rounded-lg bg-slate-800/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-slate-200">
              <strong className="text-white">
                Over $1,000/mo recoverable:
              </strong>{" "}
              Meterline adds{" "}
              <strong className="text-teal-300 tabular-nums">
                {formatUsd(audit.meterlineMonthlySavings)}/mo
              </strong>{" "}
              extra via committed capacity and automatic routing.
            </p>
            {!isPublicShare && (
              <a
                href="#save-share-section"
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-500"
              >
                Book Meterline call
              </a>
            )}
          </div>
        )}

        {audit.savingsBucket === "already_efficient" && (
          <div className="mt-5 flex flex-col gap-3 rounded-lg bg-slate-800/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-slate-200">
              <strong className="text-white">Already lean (&lt;$50/mo):</strong>{" "}
              No meaningful waste found — we won’t invent savings. Get notified
              when prices drop instead.
            </p>
            {!isPublicShare && (
              <a
                href="#save-share-section"
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                Price-drop alerts
              </a>
            )}
          </div>
        )}
      </section>

      {/* 2. Single Clean Lever Chart */}
      <LeverContributionChart audit={audit} />

      {/* 3. Compact Per-Workload Cards + Top 3 Comparison */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h3
            id="line-breakdown-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Recommended changes ({audit.lineResults.length})
          </h3>
          <span className="text-xs text-slate-600">
            Ranked by lowest monthly base cost meeting your quality bar
          </span>
        </div>

        <div className="space-y-4">
          {audit.lineResults.map((result) => {
            const inputLine = lineMap.get(result.lineId);

            return (
              <article
                key={result.lineId}
                className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70"
              >
                {/* Header Row */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h4 className="text-sm font-bold text-slate-900">
                        {result.lineName}
                      </h4>
                      {inputLine && (
                        <span className="text-xs text-slate-600 tabular-nums">
                          {formatInt(inputLine.requestsPerMonth)} req/mo ·{" "}
                          {TASK_TYPE_LABELS[inputLine.taskType]}
                        </span>
                      )}
                    </div>

                    <p className="flex flex-wrap items-center gap-1.5 text-sm text-slate-700">
                      <span>
                        {result.currentModelName} (
                        {formatUsd(result.currentMonthlyCost)})
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <strong className="text-teal-800">
                        {result.recommendedModelName} (
                        {formatUsd(result.selfServeOptimizedCost)}/mo)
                      </strong>
                    </p>
                  </div>

                  <span className="w-fit shrink-0 rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 tabular-nums ring-1 ring-teal-200/70">
                    -{formatUsd(result.totalMonthlySavingsWithMeterline)}/mo
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {result.oneSentenceReason}
                </p>

                {/* Top 3 Model Options — clean borderless-row table */}
                <div className="mt-4 hidden sm:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600">
                        <th scope="col" className="pb-2 pr-3 font-medium">
                          Top {result.topThreeOptions.length} models
                        </th>
                        <th scope="col" className="pb-2 pr-3 font-medium">
                          Tier
                        </th>
                        <th scope="col" className="pb-2 pr-3 text-right font-medium">
                          Base / mo
                        </th>
                        <th scope="col" className="pb-2 font-medium">
                          Trade-off
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.topThreeOptions.map((opt, idx) => {
                        const tierBadge = getQualityTierBadge(opt.qualityTier);
                        const isRecommended =
                          opt.modelId === result.recommendedModelId;
                        return (
                          <tr
                            key={opt.modelId}
                            className={isRecommended ? "bg-teal-50/40" : undefined}
                          >
                            <td className="py-2 pr-3 font-medium text-slate-900">
                              <span className="mr-1.5 text-slate-500 tabular-nums">
                                {idx + 1}.
                              </span>
                              {opt.displayName}
                              {isRecommended && (
                                <span className="ml-2 text-[11px] font-semibold text-teal-800">
                                  Best
                                </span>
                              )}
                            </td>
                            <td className="py-2 pr-3">
                              <span
                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${tierBadge.className}`}
                              >
                                {tierBadge.label}
                              </span>
                            </td>
                            <td className="py-2 pr-3 text-right font-semibold text-slate-900 tabular-nums">
                              {formatUsd(opt.projectedMonthlyCost)}
                            </td>
                            <td className="py-2 text-slate-600">
                              {opt.tradeOff}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Top-3 Compact Rows */}
                <div className="mt-4 divide-y divide-slate-100 sm:hidden">
                  {result.topThreeOptions.map((opt, idx) => {
                    const isRecommended =
                      opt.modelId === result.recommendedModelId;
                    return (
                      <div key={opt.modelId} className="py-2.5 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {idx + 1}. {opt.displayName}
                            {isRecommended && (
                              <span className="ml-1.5 text-teal-800">
                                (Best)
                              </span>
                            )}
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatUsd(opt.projectedMonthlyCost)}/mo
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-600">{opt.tradeOff}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Collapsible math details to eliminate scroll clutter */}
                <details className="group mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-slate-700 hover:text-slate-900">
                    <ChevronDown
                      className="h-3.5 w-3.5 transition group-open:rotate-180"
                      aria-hidden="true"
                    />
                    Math details (caching, batch &amp; routing)
                  </summary>
                  <div className="mt-2.5 grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-3">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Caching ·{" "}
                        <span className="tabular-nums">
                          -{formatUsd(result.levers.cachingSavings)}
                        </span>
                      </p>
                      <p className="mt-0.5">{result.cachingNote}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        Batch / off-peak ·{" "}
                        <span className="tabular-nums">
                          -{formatUsd(result.levers.batchSavings)}
                        </span>
                      </p>
                      <p className="mt-0.5">{result.batchNote}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        Routing ·{" "}
                        <span className="tabular-nums">
                          -{formatUsd(result.levers.routingSavings)}
                        </span>
                      </p>
                      <p className="mt-0.5">{result.routingPlan.rationale}</p>
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      </section>

      {leadCaptureSlot ?? null}
    </div>
  );
}
