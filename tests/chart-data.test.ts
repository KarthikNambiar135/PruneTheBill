import { describe, expect, it } from "vitest";
import {
  buildLeverChartSegments,
  buildStackedSvgRects,
  buildWaterfallStages,
  getQualityTierBadge,
} from "@/lib/chart-data";
import { calculateAudit } from "@/lib/cost-engine";
import { SAMPLE_WORKLOAD_LINES } from "@/lib/format";

describe("Results chart data & waterfall stage transformations", () => {
  it("computes proportional lever chart segments summing cleanly to 100%", () => {
    const audit = calculateAudit(SAMPLE_WORKLOAD_LINES);
    const segments = buildLeverChartSegments(
      audit.levers,
      audit.currentMonthlySpend,
    );

    expect(segments).toHaveLength(5);
    const totalShare = segments.reduce(
      (sum, seg) => sum + seg.shareOfTotalSavingsPct,
      0,
    );
    expect(totalShare).toBeCloseTo(100, 6);

    const totalDollars = segments.reduce(
      (sum, seg) => sum + seg.savingsUsd,
      0,
    );
    expect(totalDollars).toBeCloseTo(audit.totalMonthlySavings, 6);

    const rects = buildStackedSvgRects(segments, 1000);
    expect(rects.length).toBeGreaterThan(0);
    const totalRectWidth = rects.reduce((sum, r) => sum + r.width, 0);
    expect(totalRectWidth).toBeCloseTo(1000, 6);
    expect(rects[0]!.x).toBe(0);
  });

  it("produces monotonically non-increasing waterfall stages ending at Meterline final spend", () => {
    const audit = calculateAudit(SAMPLE_WORKLOAD_LINES);
    const stages = buildWaterfallStages(audit);

    expect(stages).toHaveLength(6);
    expect(stages[0]!.amountUsd).toBeCloseTo(audit.currentMonthlySpend, 6);
    expect(stages[4]!.amountUsd).toBeCloseTo(
      audit.selfServeOptimizedMonthlySpend,
      6,
    );
    expect(stages[5]!.amountUsd).toBeCloseTo(
      audit.finalMonthlySpendWithMeterline,
      6,
    );

    for (let i = 1; i < stages.length; i++) {
      expect(stages[i]!.amountUsd).toBeLessThanOrEqual(
        stages[i - 1]!.amountUsd + 1e-9,
      );
    }
  });

  it("handles zero-savings edge case without NaN or division by zero and returns valid tier badges", () => {
    const zeroAudit = calculateAudit([
      {
        id: "opt-1",
        name: "Already Minimal",
        provider: "mistral",
        modelId: "ministral-3-3b-25-12",
        requestsPerMonth: 10_000,
        avgInputTokens: 400,
        avgOutputTokens: 50,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        deferrable24hPct: 0,
      },
    ]);

    const segments = buildLeverChartSegments(
      zeroAudit.levers,
      zeroAudit.currentMonthlySpend,
    );
    for (const seg of segments) {
      expect(Number.isFinite(seg.shareOfTotalSavingsPct)).toBe(true);
    }

    expect(getQualityTierBadge(1).label).toContain("Frontier");
    expect(getQualityTierBadge(2).label).toContain("Balanced");
    expect(getQualityTierBadge(3).label).toContain("Fast");
  });
});
