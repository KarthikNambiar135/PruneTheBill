import { describe, expect, it } from "vitest";
import { getModelById, getModelsByProvider, MODELS } from "@/data/models";
import {
  auditWorkloadLine,
  calculateAudit,
  computeBatchSavingsOnModel,
  computeCacheSavingsOnModel,
  computeStandardMonthlyCost,
} from "@/lib/cost-engine";
import { PROVIDER_VALUES, WorkloadInputSchema } from "@/lib/schemas";
import type { WorkloadLine } from "@/lib/types";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    name: "Support Chatbot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 70,
    deferrable24hPct: 0,
    ...overrides,
  };
}

describe("7-provider model catalog integrity", () => {
  it("covers all 7 providers with flagship, mid-tier, and smallest models", () => {
    expect(PROVIDER_VALUES).toHaveLength(7);
    for (const provider of PROVIDER_VALUES) {
      const models = getModelsByProvider(provider);
      expect(models.length).toBeGreaterThanOrEqual(3);
      const tiers = new Set(models.map((m) => m.tier));
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("mid-tier")).toBe(true);
      expect(tiers.has("smallest")).toBe(true);
    }
    expect(MODELS.length).toBeGreaterThanOrEqual(25);
  });
});

describe("Deterministic baseline & special provider pricing tiers", () => {
  it("calculates exact monthly token spend and Haiku >100k threshold cliff", () => {
    const astra = getModelById("gpt-6.3-astra")!;
    // 100k * 2000 = 200M input ($8/1M = $1600) + 100k * 500 = 50M output ($40/1M = $2000)
    expect(computeStandardMonthlyCost(astra, 100_000, 2_000, 500)).toBeCloseTo(
      3600,
      6,
    );

    const haiku = getModelById("claude-haiku-5-5")!;
    // <=100k tokens: $0.10/1M in, $0.50/1M out
    expect(computeStandardMonthlyCost(haiku, 10, 50_000, 10_000)).toBeCloseTo(
      0.5 * 0.1 + 0.1 * 0.5,
      6,
    );
    // >100k input tokens: jumps 5x to $0.50/1M in, $2.50/1M out
    expect(computeStandardMonthlyCost(haiku, 10, 120_000, 10_000)).toBeCloseTo(
      1.2 * 0.5 + 0.1 * 2.5,
      6,
    );
  });
});

describe("Waterfall non-double-counting proof", () => {
  it("reconciles every lever to the penny and evaluates caching only on the recommended model", () => {
    const lines: WorkloadLine[] = [
      makeLine({
        id: "chat-1",
        name: "Customer Support",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 100_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 70, // 2,100 prefix tokens >= 1,024 min
        deferrable24hPct: 25,
      }),
      makeLine({
        id: "tag-2",
        name: "Nightly Ticket Tagging",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 100,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 60,
        deferrable24hPct: 100,
      }),
    ];

    const parsed = WorkloadInputSchema.safeParse({ lines });
    expect(parsed.success).toBe(true);

    const audit = calculateAudit(lines);
    const l = audit.levers;

    // 1. Exact sum of DIY levers equals selfServeMonthlySavings
    const sumSelfServe =
      l.downgradeSavings +
      l.cachingSavings +
      l.batchSavings +
      l.routingSavings;
    expect(sumSelfServe).toBeCloseTo(audit.selfServeMonthlySavings, 6);

    // 2. Sequential waterfall subtraction reconciles without drift
    expect(
      audit.currentMonthlySpend - audit.selfServeMonthlySavings,
    ).toBeCloseTo(audit.selfServeOptimizedMonthlySpend, 6);
    expect(
      audit.selfServeOptimizedMonthlySpend - audit.meterlineMonthlySavings,
    ).toBeCloseTo(audit.finalMonthlySpendWithMeterline, 6);
    expect(audit.meterlineMonthlySavings).toBeCloseTo(
      audit.selfServeOptimizedMonthlySpend * 0.2,
      6,
    );

    // 3. Caching savings on line 1 CANNOT be computed on old gpt-6.3-astra ($8/1M).
    // Naive caching on Astra 210M prefix tokens would be ~$1,500+; post-downgrade
    // total spend on the recommended Tier-2 model must strictly bound cachingSavings.
    const line1 = audit.lineResults[0]!;
    const postDowngradeSpendLine1 =
      line1.currentMonthlyCost - line1.levers.downgradeSavings;
    expect(line1.levers.downgradeSavings).toBeGreaterThan(0);
    expect(line1.levers.cachingSavings).toBeLessThan(postDowngradeSpendLine1);
    expect(line1.selfServeOptimizedCost).toBeGreaterThan(0);
  });
});

describe("Provider-specific caching and batch edge cases", () => {
  it("enforces Gemini 4,096-token minimum cache floor and unsupported caching", () => {
    const geminiCarbon = getModelById("gemini-4-carbon")!;
    // 2,000 input * 50% prefix = 1,000 prefix tokens (< 4,096 threshold)
    const tooShort = computeCacheSavingsOnModel(geminiCarbon, 20_000, 2_000, 50);
    expect(tooShort.savings).toBe(0);
    expect(tooShort.note).toContain("4,096");

    // 10,000 input * 50% prefix = 5,000 prefix tokens (>= 4,096 threshold)
    const longEnough = computeCacheSavingsOnModel(
      geminiCarbon,
      20_000,
      10_000,
      50,
    );
    expect(longEnough.savings).toBeGreaterThan(0);

    const qwen9b = getModelById("Qwen/Qwen3.5-9B")!;
    const unsupported = computeCacheSavingsOnModel(qwen9b, 50_000, 5_000, 80);
    expect(unsupported.savings).toBe(0);
  });

  it("prevents Groq Batch (50%) and Prompt Caching (50%) from double-stacking", () => {
    const groq120b = getModelById("openai/gpt-oss-120b")!;
    const baseCost = computeStandardMonthlyCost(groq120b, 50_000, 2_000, 500);
    const cache = computeCacheSavingsOnModel(groq120b, 50_000, 2_000, 80);
    const postCache = baseCost - cache.savings;
    const batch = computeBatchSavingsOnModel(groq120b, baseCost, postCache, 100);

    // Final cost after caching + batch can NEVER be cheaper than 50% off baseCost (pure batch)
    const finalAfterBatch = postCache - batch.savings;
    expect(finalAfterBatch).toBeCloseTo(baseCost * 0.5, 6);
    expect(cache.savings + batch.savings).toBeCloseTo(baseCost * 0.5, 6);
  });
});

describe("Task safety floors, context window filtering & routing policy", () => {
  it("floors agentic workloads at Tier 2 even when cheapest_that_works is selected, and excludes short-context models", () => {
    const agentLine = makeLine({
      id: "agent-1",
      name: "Autonomous Research Agent",
      provider: "anthropic",
      modelId: "claude-fable-5-2",
      requestsPerMonth: 20_000,
      avgInputTokens: 200_000,
      avgOutputTokens: 20_000, // 220k total context excludes 128k/131k models
      taskType: "agentic_multi_step",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 50,
      deferrable24hPct: 0,
    });

    const res = auditWorkloadLine(agentLine);
    // Must not downgrade primary agentic model to 3B/9B/Flash-Lite edge models
    expect(["ministral-3-3b-25-12", "Qwen/Qwen3.5-9B", "gemini-2.5-flash-lite"]).not.toContain(
      res.recommendedModelId,
    );
    // All top 3 options must have contextWindow >= 220k
    for (const opt of res.topThreeOptions) {
      const m = getModelById(opt.modelId)!;
      expect(m.contextWindow).toBeGreaterThanOrEqual(220_000);
    }
    // Agentic routing offload is strictly capped at 40%
    if (res.routingPlan.applied) {
      expect(res.routingPlan.offloadPct).toBe(40);
    }
  });

  it("disables complexity routing on classification_extraction and enables 60% routing when must_stay_frontier is kept", () => {
    const classificationRes = auditWorkloadLine(
      makeLine({
        taskType: "classification_extraction",
        qualityRequirement: "good_enough",
      }),
    );
    expect(classificationRes.routingPlan.applied).toBe(false);
    expect(classificationRes.levers.routingSavings).toBe(0);

    const frontierChatRes = auditWorkloadLine(
      makeLine({
        provider: "openai",
        modelId: "gpt-6.3-astra",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 0,
        deferrable24hPct: 0,
      }),
    );
    expect(frontierChatRes.routingPlan.applied).toBe(true);
    expect(frontierChatRes.routingPlan.offloadPct).toBe(60);
    expect(frontierChatRes.levers.routingSavings).toBeGreaterThan(0);
  });
});

describe("Honesty thresholds & Top-3 comparison metadata", () => {
  it("flags >$1,000/mo recoverable workloads for Meterline and stays honest on <$50/mo already-efficient stacks", () => {
    const highSpend = calculateAudit([
      makeLine({
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 80_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        qualityRequirement: "good_enough",
      }),
    ]);
    expect(highSpend.savingsBucket).toBe("high_meterline");
    expect(highSpend.totalMonthlySavings).toBeGreaterThan(1000);

    const alreadyLean = calculateAudit([
      makeLine({
        id: "lean-1",
        name: "Simple Tagging",
        provider: "mistral",
        modelId: "ministral-3-3b-25-12",
        requestsPerMonth: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        deferrable24hPct: 0,
      }),
    ]);
    expect(alreadyLean.selfServeMonthlySavings).toBeCloseTo(0, 6);
    expect(alreadyLean.totalMonthlySavings).toBeLessThan(50);
    expect(alreadyLean.savingsBucket).toBe("already_efficient");
    expect(alreadyLean.isAlreadySelfServeOptimal).toBe(true);
    expect(alreadyLean.lineResults[0]!.topThreeOptions.length).toBeGreaterThanOrEqual(
      1,
    );
    expect(alreadyLean.lineResults[0]!.oneSentenceReason).toContain("already cost-optimal");
  });

  it("rejects unknown model IDs and provider/model mismatches in WorkloadInputSchema", () => {
    const unknown = WorkloadInputSchema.safeParse({
      lines: [makeLine({ modelId: "not-a-real-model" })],
    });
    expect(unknown.success).toBe(false);

    const mismatched = WorkloadInputSchema.safeParse({
      lines: [makeLine({ provider: "anthropic", modelId: "gpt-6.3-astra" })],
    });
    expect(mismatched.success).toBe(false);
  });
});
