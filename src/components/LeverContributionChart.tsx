import {
  buildLeverChartSegments,
  buildStackedSvgRects,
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
  const maxSegment = Math.max(
    1,
    ...segments.map((segment) => segment.savingsUsd),
  );
  const hasAnySavings = audit.totalMonthlySavings > 0.01;
  const stackedRects = buildStackedSvgRects(segments, 1000);

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="lever-chart-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Where the savings come from
        </h3>
        <span className="text-xs text-slate-600 tabular-nums">
          {formatUsd(audit.totalMonthlySavings)}/mo total · applied in order, no
          double-counting
        </span>
      </div>

      {!hasAnySavings ? (
        <p className="mt-3 text-sm text-slate-600">
          No missed downgrade, caching, or batch opportunities found.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <svg
            viewBox="0 0 1000 18"
            role="img"
            aria-label={`Savings share across levers totaling ${formatUsd(audit.totalMonthlySavings)} per month`}
            className="h-3.5 w-full overflow-hidden rounded-md bg-slate-100"
            preserveAspectRatio="none"
          >
            <title>
              Monthly savings breakdown totaling{" "}
              {formatUsd(audit.totalMonthlySavings)} per month
            </title>
            {stackedRects.map((rect) => (
              <rect
                key={rect.id}
                x={rect.x}
                y={0}
                width={Math.max(2, rect.width)}
                height={18}
                fill={rect.colorHex}
              >
                <title>
                  {rect.label}: {formatUsd(rect.savingsUsd)}/mo (
                  {Math.round(rect.shareOfTotalSavingsPct)}%)
                </title>
              </rect>
            ))}
          </svg>

          <ul className="divide-y divide-slate-100">
            {segments.map((seg) => {
              const barPct =
                seg.savingsUsd > 0
                  ? Math.max(2, (seg.savingsUsd / maxSegment) * 100)
                  : 0;
              return (
                <li
                  key={seg.id}
                  className="grid grid-cols-[minmax(130px,160px)_1fr_auto] items-center gap-3 py-2 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                    <span
                      className={`inline-block h-2 w-2 shrink-0 rounded-sm ${seg.dotClass}`}
                      aria-hidden="true"
                    />
                    {seg.label}
                  </span>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-100"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-sm"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: seg.colorHex,
                      }}
                    />
                  </div>

                  <span className="w-[104px] text-right font-semibold text-slate-900 tabular-nums">
                    {formatUsd(seg.savingsUsd)}
                    <span className="ml-1.5 font-normal text-slate-600">
                      {Math.round(seg.shareOfTotalSavingsPct)}%
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
