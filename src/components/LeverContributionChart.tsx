import {
  buildLeverChartSegments,
  buildStackedSvgRects,
  buildWaterfallStages,
} from "@/lib/chart-data";
import { formatUsd } from "@/lib/format";
import type { AuditSummary } from "@/lib/types";

interface LeverContributionChartProps {
  audit: AuditSummary;
}

export function LeverContributionChart({ audit }: LeverContributionChartProps) {
  const segments = buildLeverChartSegments(
    audit.levers,
    audit.currentMonthlySpend,
  );
  const stages = buildWaterfallStages(audit);
  const maxStage = Math.max(1, audit.currentMonthlySpend);
  const maxSegment = Math.max(
    1,
    ...segments.map((segment) => segment.savingsUsd),
  );
  const hasAnySavings = audit.totalMonthlySavings > 0.01;
  const stackedRects = buildStackedSvgRects(segments, 1000);

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            id="lever-chart-heading"
            className="text-base font-bold text-slate-900"
          >
            Savings Breakdown by Optimization Lever
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Sequential waterfall contribution — each lever is computed on
            remaining spend so savings never double-count.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
          Total: {formatUsd(audit.totalMonthlySavings)}/mo
        </span>
      </div>

      {!hasAnySavings ? (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-5 text-sm text-slate-700">
          All levers show $0 in recoverable waste — your current workload setup
          has no missed downgrade, caching, or batch opportunities.
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {/* Proportional stacked bar */}
          <figure className="space-y-2">
            <figcaption className="text-xs font-medium text-slate-700">
              Share of total monthly savings ({formatUsd(audit.totalMonthlySavings)}
              /mo)
            </figcaption>
            <svg
              viewBox="0 0 1000 32"
              role="img"
              aria-label={`Stacked savings breakdown totaling ${formatUsd(audit.totalMonthlySavings)} per month`}
              className="h-7 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
              preserveAspectRatio="none"
            >
              <title>
                Savings share by lever totaling{" "}
                {formatUsd(audit.totalMonthlySavings)} per month
              </title>
              {stackedRects.map((rect) => (
                <rect
                  key={rect.id}
                  x={rect.x}
                  y={0}
                  width={Math.max(2, rect.width)}
                  height={32}
                  fill={rect.colorHex}
                >
                  <title>
                    {rect.label}: {formatUsd(rect.savingsUsd)}/mo (
                    {Math.round(rect.shareOfTotalSavingsPct)}%)
                  </title>
                </rect>
              ))}
            </svg>
          </figure>

          {/* Individual lever horizontal comparison bars */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Contribution per lever
              </h4>
              <ul className="space-y-3">
                {segments.map((seg) => {
                  const barPct =
                    seg.savingsUsd > 0
                      ? Math.max(2, (seg.savingsUsd / maxSegment) * 100)
                      : 0;
                  return (
                    <li key={seg.id} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-xs ${seg.dotClass}`}
                            aria-hidden="true"
                          />
                          {seg.label}
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {formatUsd(seg.savingsUsd)}/mo{" "}
                          <span className="font-normal text-slate-600">
                            ({Math.round(seg.shareOfTotalSavingsPct)}%)
                          </span>
                        </span>
                      </div>
                      <div
                        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${barPct}%`,
                            backgroundColor: seg.colorHex,
                          }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {seg.description}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Step-by-step spend waterfall */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Bill reduction waterfall
              </h4>
              <ol className="space-y-2.5">
                {stages.map((stage) => {
                  const widthPct = Math.max(
                    stage.amountUsd > 0 ? 2 : 0,
                    (stage.amountUsd / maxStage) * 100,
                  );
                  const barColor =
                    stage.kind === "start"
                      ? "bg-slate-700"
                      : stage.kind === "final"
                        ? "bg-emerald-600"
                        : stage.kind === "subtotal"
                          ? "bg-teal-700"
                          : "bg-slate-400";
                  return (
                    <li key={stage.label} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800">
                          {stage.label}
                        </span>
                        <span className="tabular-nums">
                          {stage.deltaUsd > 0 && (
                            <span className="mr-1.5 font-medium text-emerald-700">
                              -{formatUsd(stage.deltaUsd)}
                            </span>
                          )}
                          <strong className="text-slate-900">
                            {formatUsd(stage.amountUsd)}/mo
                          </strong>
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
