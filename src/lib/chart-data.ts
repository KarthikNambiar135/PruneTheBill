import type { AuditSummary, LeverBreakdown } from "@/lib/types";

export interface LeverChartSegment {
  id: keyof LeverBreakdown;
  label: string;
  shortLabel: string;
  savingsUsd: number;
  shareOfTotalSavingsPct: number;
  shareOfCurrentSpendPct: number;
  colorHex: string;
  dotClass: string;
  description: string;
}

export interface WaterfallStage {
  label: string;
  amountUsd: number;
  deltaUsd: number;
  kind: "start" | "lever" | "subtotal" | "final";
}

export function buildLeverChartSegments(
  levers: LeverBreakdown,
  currentMonthlySpend: number,
): LeverChartSegment[] {
  const totalSavings =
    levers.downgradeSavings +
    levers.cachingSavings +
    levers.batchSavings +
    levers.routingSavings +
    levers.meterlineSavings;

  const definitions: Array<{
    id: keyof LeverBreakdown;
    label: string;
    shortLabel: string;
    colorHex: string;
    dotClass: string;
    description: string;
  }> = [
    {
      id: "downgradeSavings",
      label: "Model Downgrade",
      shortLabel: "Downgrade",
      colorHex: "#0f766e", // teal-700
      dotClass: "bg-teal-700",
      description: "Cheaper model meeting task quality bar",
    },
    {
      id: "cachingSavings",
      label: "Prompt Caching",
      shortLabel: "Caching",
      colorHex: "#0284c7", // sky-600
      dotClass: "bg-sky-600",
      description: "Discounted reads on repeated prefixes",
    },
    {
      id: "batchSavings",
      label: "Batch / Off-Peak",
      shortLabel: "Batch",
      colorHex: "#6366f1", // indigo-500
      dotClass: "bg-indigo-500",
      description: "50% off 24h-deferrable async runs",
    },
    {
      id: "routingSavings",
      label: "Smart Routing",
      shortLabel: "Routing",
      colorHex: "#d97706", // amber-600
      dotClass: "bg-amber-600",
      description: "Easy query offload to fast small tier",
    },
    {
      id: "meterlineSavings",
      label: "Meterline (-20%)",
      shortLabel: "Meterline",
      colorHex: "#059669", // emerald-600
      dotClass: "bg-emerald-600",
      description: "Flat 20% committed capacity discount",
    },
  ];

  return definitions.map((def) => {
    const savingsUsd = levers[def.id];
    return {
      ...def,
      savingsUsd,
      shareOfTotalSavingsPct:
        totalSavings > 0 ? (savingsUsd / totalSavings) * 100 : 0,
      shareOfCurrentSpendPct:
        currentMonthlySpend > 0 ? (savingsUsd / currentMonthlySpend) * 100 : 0,
    };
  });
}

export function buildWaterfallStages(audit: AuditSummary): WaterfallStage[] {
  const { currentMonthlySpend, levers } = audit;
  const afterDowngrade = Math.max(
    0,
    currentMonthlySpend - levers.downgradeSavings,
  );
  const afterCaching = Math.max(0, afterDowngrade - levers.cachingSavings);
  const afterBatch = Math.max(0, afterCaching - levers.batchSavings);
  const afterRouting = Math.max(0, afterBatch - levers.routingSavings);
  const finalBill = Math.max(0, afterRouting - levers.meterlineSavings);

  return [
    {
      label: "Current Bill",
      amountUsd: currentMonthlySpend,
      deltaUsd: 0,
      kind: "start",
    },
    {
      label: "Model Downgrade",
      amountUsd: afterDowngrade,
      deltaUsd: levers.downgradeSavings,
      kind: "lever",
    },
    {
      label: "Prompt Caching",
      amountUsd: afterCaching,
      deltaUsd: levers.cachingSavings,
      kind: "lever",
    },
    {
      label: "24h Batch / Off-Peak",
      amountUsd: afterBatch,
      deltaUsd: levers.batchSavings,
      kind: "lever",
    },
    {
      label: "Smart Routing (DIY)",
      amountUsd: afterRouting,
      deltaUsd: levers.routingSavings,
      kind: "subtotal",
    },
    {
      label: "With Meterline (-20%)",
      amountUsd: finalBill,
      deltaUsd: levers.meterlineSavings,
      kind: "final",
    },
  ];
}

export interface StackedLeverRect extends LeverChartSegment {
  x: number;
  width: number;
}

export function buildStackedSvgRects(
  segments: LeverChartSegment[],
  viewBoxWidth: number = 1000,
): StackedLeverRect[] {
  const positive = segments.filter((s) => s.savingsUsd > 0);
  return positive.reduce<StackedLeverRect[]>((acc, segment) => {
    const prev = acc[acc.length - 1];
    const x = prev ? prev.x + prev.width : 0;
    const width = (segment.shareOfTotalSavingsPct / 100) * viewBoxWidth;
    acc.push({ ...segment, x, width });
    return acc;
  }, []);
}

export function getQualityTierBadge(rank: 1 | 2 | 3): {
  label: string;
  className: string;
} {
  if (rank === 1) {
    return {
      label: "Tier 1 · Frontier",
      className: "bg-indigo-100 text-indigo-900 border-indigo-200",
    };
  }
  if (rank === 2) {
    return {
      label: "Tier 2 · Balanced",
      className: "bg-teal-100 text-teal-900 border-teal-200",
    };
  }
  return {
    label: "Tier 3 · Fast / Small",
    className: "bg-slate-100 text-slate-800 border-slate-200",
  };
}
