import { getModelById, MODELS } from "@/data/models";
import type {
  AuditSummary,
  LeverBreakdown,
  LineAuditResult,
  ModelDefinition,
  QualityRequirement,
  RoutingPlan,
  SavingsBucket,
  TaskQualityRank,
  TaskType,
  TopModelOption,
  WorkloadLine,
} from "@/lib/types";

export const METERLINE_COMMITTED_DISCOUNT = 0.2;
export const HIGH_SAVINGS_THRESHOLD_USD = 1000;
export const LOW_SAVINGS_THRESHOLD_USD = 50;

const ROUTER_SUBSTEP_AGENTIC_IDS = new Set<string>([
  "claude-haiku-5-5",
  "gpt-6-luna",
  "gemini-3.5-flash-lite",
  "deepseek-flash",
]);

interface EffectiveRates {
  inputPer1M: number;
  outputPer1M: number;
  cacheWritePer1M: number | null;
  cacheReadPer1M: number | null;
}

export function getEffectiveRates(
  model: ModelDefinition,
  avgInputTokens: number,
): EffectiveRates {
  const lp = model.pricing.largePromptTier;
  if (lp && avgInputTokens > lp.thresholdInputTokens) {
    return {
      inputPer1M: lp.inputPer1M,
      outputPer1M: lp.outputPer1M,
      cacheWritePer1M: lp.cacheWritePer1M,
      cacheReadPer1M: lp.cacheReadPer1M,
    };
  }
  return {
    inputPer1M: model.pricing.inputPer1M,
    outputPer1M: model.pricing.outputPer1M,
    cacheWritePer1M: model.pricing.cacheWritePer1M,
    cacheReadPer1M: model.pricing.cacheReadPer1M,
  };
}

export function computeStandardMonthlyCost(
  model: ModelDefinition,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const rates = getEffectiveRates(model, avgInputTokens);
  const inputMillions = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputMillions = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputMillions * rates.inputPer1M + outputMillions * rates.outputPer1M;
}

function getCacheHitRate(requestsPerMonth: number): number {
  if (requestsPerMonth >= 5_000) return 0.95;
  if (requestsPerMonth >= 500) return 0.85;
  return 0.5;
}

export function computeCacheSavingsOnModel(
  model: ModelDefinition,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixPct: number,
): { savings: number; note: string } {
  if (repeatedPrefixPct <= 0) {
    return { savings: 0, note: "No repeated prefix specified (0%)." };
  }

  const rates = getEffectiveRates(model, avgInputTokens);
  if (rates.cacheReadPer1M === null || rates.cacheWritePer1M === null) {
    return {
      savings: 0,
      note: `${model.displayName} does not support prompt caching on this tier.`,
    };
  }

  const prefixTokensPerReq = avgInputTokens * (repeatedPrefixPct / 100);
  if (prefixTokensPerReq < model.pricing.cacheMinPrefixTokens) {
    return {
      savings: 0,
      note: `Repeated prefix (~${Math.round(prefixTokensPerReq).toLocaleString()} tok) is below ${model.displayName}'s ${model.pricing.cacheMinPrefixTokens.toLocaleString()}-token minimum.`,
    };
  }

  if (requestsPerMonth < 2) {
    return {
      savings: 0,
      note: "At least 2 requests/month are needed to hit a cached prefix.",
    };
  }

  const hitRate = getCacheHitRate(requestsPerMonth);
  const prefixMillions = (requestsPerMonth * prefixTokensPerReq) / 1_000_000;
  const standardPrefixCost = prefixMillions * rates.inputPer1M;
  const cachedPrefixCost =
    prefixMillions *
    (hitRate * rates.cacheReadPer1M + (1 - hitRate) * rates.cacheWritePer1M);

  const savings = Math.max(0, standardPrefixCost - cachedPrefixCost);
  const pctHit = Math.round(hitRate * 100);
  return {
    savings,
    note: `Caches ~${Math.round(prefixTokensPerReq).toLocaleString()} prefix tokens/req at ~${pctHit}% cache hit rate ($${rates.cacheReadPer1M}/1M read).`,
  };
}

export function computeBatchSavingsOnModel(
  model: ModelDefinition,
  baseCostAfterDowngrade: number,
  postCacheCost: number,
  deferrable24hPct: number,
): { savings: number; note: string } {
  const deferrableFraction = deferrable24hPct / 100;
  if (deferrableFraction <= 0) {
    return { savings: 0, note: "0% of traffic can wait up to 24 hours." };
  }

  if (model.pricing.batchDiscountRate <= 0) {
    return {
      savings: 0,
      note: `${model.providerLabel} does not offer a blanket text Batch API discount on ${model.displayName}.`,
    };
  }

  const mechanism =
    model.provider === "deepseek"
      ? "Off-Peak UTC scheduling"
      : "24h Batch API";

  if (model.pricing.batchStacksWithCache) {
    const savings =
      postCacheCost * deferrableFraction * model.pricing.batchDiscountRate;
    return {
      savings,
      note: `Applies ${Math.round(model.pricing.batchDiscountRate * 100)}% ${mechanism} discount on ${deferrable24hPct}% deferrable volume.`,
    };
  }

  // Non-stacking rule (e.g. Groq): on the deferrable slice, user gets EITHER
  // Batch (50% off uncached base cost) OR Caching (already in postCacheCost).
  // Count only incremental net savings so cache + batch are never double-counted.
  const deferrableWithCacheOnly = postCacheCost * deferrableFraction;
  const deferrableWithBatchOnly =
    baseCostAfterDowngrade *
    deferrableFraction *
    (1 - model.pricing.batchDiscountRate);
  const incrementalSavings = Math.max(
    0,
    deferrableWithCacheOnly - deferrableWithBatchOnly,
  );

  return {
    savings: incrementalSavings,
    note:
      incrementalSavings > 0
        ? `${model.providerLabel} does not stack Batch with Caching; credited net ${mechanism} gain on ${deferrable24hPct}% deferrable traffic.`
        : `${model.providerLabel} Batch (50%) does not stack with Caching; caching already captures equal or greater savings.`,
  };
}

function getEligibleQualityRanks(
  requirement: QualityRequirement,
): Set<1 | 2 | 3> {
  if (requirement === "must_stay_frontier") return new Set([1]);
  if (requirement === "good_enough") return new Set([1, 2]);
  return new Set([1, 2, 3]);
}

function getEligibleModelsForLine(
  line: WorkloadLine,
): Array<{
  model: ModelDefinition;
  qualityTier: 1 | 2 | 3;
  baseCost: number;
}> {
  const totalTokensPerReq = line.avgInputTokens + line.avgOutputTokens;
  const eligibleRanks = getEligibleQualityRanks(line.qualityRequirement);

  const candidates: Array<{
    model: ModelDefinition;
    qualityTier: 1 | 2 | 3;
    baseCost: number;
  }> = [];

  for (const model of MODELS) {
    const rank: TaskQualityRank = model.taskQualityTier[line.taskType];
    if (rank === null || !eligibleRanks.has(rank)) continue;
    if (model.contextWindow < totalTokensPerReq) continue;

    const baseCost = computeStandardMonthlyCost(
      model,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    candidates.push({ model, qualityTier: rank, baseCost });
  }

  candidates.sort((a, b) => {
    if (Math.abs(a.baseCost - b.baseCost) > 1e-9) {
      return a.baseCost - b.baseCost;
    }
    return a.qualityTier - b.qualityTier;
  });

  return candidates;
}

function computePostCacheAndBatchCost(
  model: ModelDefinition,
  line: WorkloadLine,
): number {
  const base = computeStandardMonthlyCost(
    model,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const cache = computeCacheSavingsOnModel(
    model,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixPct,
  );
  const afterCache = base - cache.savings;
  const batch = computeBatchSavingsOnModel(
    model,
    base,
    afterCache,
    line.deferrable24hPct,
  );
  return Math.max(0, afterCache - batch.savings);
}

function getRoutingShare(taskType: TaskType): number {
  if (taskType === "classification_extraction") return 0;
  if (taskType === "agentic_multi_step") return 0.4;
  return 0.6;
}

function selectRouterTarget(
  line: WorkloadLine,
  recommendedModel: ModelDefinition,
  recommendedPostCacheBatchCost: number,
): { plan: RoutingPlan; savings: number } {
  const offloadShare = getRoutingShare(line.taskType);
  const offloadPct = Math.round(offloadShare * 100);

  if (offloadShare <= 0) {
    return {
      savings: 0,
      plan: {
        applied: false,
        offloadPct: 0,
        targetModelId: null,
        targetModelName: null,
        targetProviderLabel: null,
        rationale:
          "Classification/extraction belongs homogeneously on the lowest eligible tier; splitting adds no benefit.",
      },
    };
  }

  const totalTokensPerReq = line.avgInputTokens + line.avgOutputTokens;
  let bestTarget: ModelDefinition | null = null;
  let bestTargetCost = recommendedPostCacheBatchCost;

  for (const candidate of MODELS) {
    if (candidate.id === recommendedModel.id) continue;
    if (candidate.contextWindow < totalTokensPerReq) continue;

    if (line.taskType === "agentic_multi_step") {
      if (!ROUTER_SUBSTEP_AGENTIC_IDS.has(candidate.id)) continue;
    } else if (candidate.taskQualityTier[line.taskType] === null) {
      continue;
    }

    const candidateCost = computePostCacheAndBatchCost(candidate, line);
    if (candidateCost + 1e-9 < bestTargetCost) {
      bestTargetCost = candidateCost;
      bestTarget = candidate;
    }
  }

  if (!bestTarget) {
    return {
      savings: 0,
      plan: {
        applied: false,
        offloadPct: 0,
        targetModelId: null,
        targetModelName: null,
        targetProviderLabel: null,
        rationale: `${recommendedModel.displayName} is already at or below the cost floor for routing on this task.`,
      },
    };
  }

  const savings = Math.max(
    0,
    (recommendedPostCacheBatchCost - bestTargetCost) * offloadShare,
  );

  return {
    savings,
    plan: {
      applied: savings > 0,
      offloadPct,
      targetModelId: bestTarget.id,
      targetModelName: bestTarget.displayName,
      targetProviderLabel: bestTarget.providerLabel,
      rationale: `Assumes ${offloadPct}% of routine ${
        line.taskType === "agentic_multi_step" ? "sub-steps" : "queries"
      } route to ${bestTarget.displayName} (${bestTarget.providerLabel}) while ${
        100 - offloadPct
      }% stay on ${recommendedModel.displayName}.`,
    },
  };
}

function buildOneSentenceReason(
  currentModel: ModelDefinition,
  recommendedModel: ModelDefinition,
  levers: LeverBreakdown,
  routingPlan: RoutingPlan,
  line: WorkloadLine,
): string {
  const actions: string[] = [];

  if (recommendedModel.id !== currentModel.id && levers.downgradeSavings > 0) {
    actions.push(
      `switch from ${currentModel.displayName} to ${recommendedModel.displayName} (meets your quality bar)`,
    );
  }
  if (levers.cachingSavings > 0) {
    actions.push(`cache the ${line.repeatedPrefixPct}% repeated prefix`);
  }
  if (levers.batchSavings > 0) {
    const mode =
      recommendedModel.provider === "deepseek"
        ? "off-peak scheduling"
        : "24h Batch API";
    actions.push(`move ${line.deferrable24hPct}% deferrable volume to ${mode}`);
  }
  if (routingPlan.applied && routingPlan.targetModelName) {
    actions.push(
      `route ${routingPlan.offloadPct}% of routine traffic to ${routingPlan.targetModelName}`,
    );
  }

  if (actions.length === 0) {
    return `${currentModel.displayName} is already cost-optimal for your constraints with no uncaptured caching or batch levers.`;
  }

  const joined =
    actions.length === 1
      ? actions[0]!
      : `${actions.slice(0, -1).join(", ")}, and ${actions[actions.length - 1]}`;
  return `For ${line.name}, ${joined}.`;
}

export function auditWorkloadLine(line: WorkloadLine): LineAuditResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId in workload line "${line.name}": ${line.modelId}`);
  }

  const currentMonthlyCost = computeStandardMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // Lever 1: Model Downgrade
  const eligibleCandidates = getEligibleModelsForLine(line);
  const cheapestCandidate = eligibleCandidates[0];

  const shouldDowngrade =
    cheapestCandidate !== undefined &&
    cheapestCandidate.model.id !== currentModel.id &&
    cheapestCandidate.baseCost + 1e-9 < currentMonthlyCost;

  const recommendedModel = shouldDowngrade
    ? cheapestCandidate.model
    : currentModel;
  const postDowngradeCost = shouldDowngrade
    ? cheapestCandidate.baseCost
    : currentMonthlyCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeCost);

  // Lever 2: Prompt Caching (evaluated strictly on recommendedModel)
  const cacheResult = computeCacheSavingsOnModel(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixPct,
  );
  const cachingSavings = Math.min(postDowngradeCost, cacheResult.savings);
  const postCacheCost = Math.max(0, postDowngradeCost - cachingSavings);

  // Lever 3: Batch / Off-Peak Pricing (evaluated strictly on postCacheCost)
  const batchResult = computeBatchSavingsOnModel(
    recommendedModel,
    postDowngradeCost,
    postCacheCost,
    line.deferrable24hPct,
  );
  const batchSavings = Math.min(postCacheCost, batchResult.savings);
  const postBatchCost = Math.max(0, postCacheCost - batchSavings);

  // Lever 4: Complexity Routing (evaluated strictly on postBatchCost)
  const routing = selectRouterTarget(line, recommendedModel, postBatchCost);
  const routingSavings = Math.min(postBatchCost, routing.savings);
  const selfServeOptimizedCost = Math.max(0, postBatchCost - routingSavings);

  // Lever 5: Meterline Flat 20% Committed Capacity Discount
  const meterlineSavings = selfServeOptimizedCost * METERLINE_COMMITTED_DISCOUNT;
  const finalMonthlyCostWithMeterline = Math.max(
    0,
    selfServeOptimizedCost - meterlineSavings,
  );

  const levers: LeverBreakdown = {
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    meterlineSavings,
  };

  const selfServeMonthlySavings =
    downgradeSavings + cachingSavings + batchSavings + routingSavings;
  const totalMonthlySavingsWithMeterline =
    selfServeMonthlySavings + meterlineSavings;

  const topThreeOptions: TopModelOption[] = eligibleCandidates
    .slice(0, 3)
    .map((c) => ({
      modelId: c.model.id,
      displayName: c.model.displayName,
      provider: c.model.provider,
      providerLabel: c.model.providerLabel,
      qualityTier: c.qualityTier,
      projectedMonthlyCost: c.baseCost,
      tradeOff: c.model.tradeOffNote,
    }));

  return {
    lineId: line.id,
    lineName: line.name,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentProviderLabel: currentModel.providerLabel,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.displayName,
    recommendedProviderLabel: recommendedModel.providerLabel,
    currentMonthlyCost,
    selfServeOptimizedCost,
    finalMonthlyCostWithMeterline,
    selfServeMonthlySavings,
    totalMonthlySavingsWithMeterline,
    levers,
    routingPlan: routing.plan,
    cachingNote: cacheResult.note,
    batchNote: batchResult.note,
    oneSentenceReason: buildOneSentenceReason(
      currentModel,
      recommendedModel,
      levers,
      routing.plan,
      line,
    ),
    topThreeOptions,
  };
}

function classifySavingsBucket(
  selfServeMonthlySavings: number,
  totalMonthlySavings: number,
): {
  bucket: SavingsBucket;
  isAlreadySelfServeOptimal: boolean;
  message: string;
} {
  const isAlreadySelfServeOptimal = selfServeMonthlySavings < 1;

  if (totalMonthlySavings > HIGH_SAVINGS_THRESHOLD_USD) {
    return {
      bucket: "high_meterline",
      isAlreadySelfServeOptimal,
      message:
        "You have over $1,000/month in recoverable spend. Meterline can automate your routing policy and lock in 20% committed-capacity rates immediately.",
    };
  }

  if (totalMonthlySavings < LOW_SAVINGS_THRESHOLD_USD) {
    return {
      bucket: "already_efficient",
      isAlreadySelfServeOptimal,
      message:
        "Your setup is already lean (under $50/month in potential savings). No need to over-engineer—sign up for stack price-drop alerts instead.",
    };
  }

  if (isAlreadySelfServeOptimal) {
    return {
      bucket: "standard",
      isAlreadySelfServeOptimal: true,
      message:
        "Your model tier, caching, and batch configuration are already optimal. Only Meterline's flat 20% committed-capacity discount applies.",
    };
  }

  return {
    bucket: "standard",
    isAlreadySelfServeOptimal: false,
    message:
      "Apply the model, caching, batch, and routing changes below to capture immediate savings.",
  };
}

export function calculateAudit(lines: WorkloadLine[]): AuditSummary {
  if (lines.length === 0) {
    throw new Error("At least one workload line is required to calculate an audit.");
  }

  const lineResults = lines.map(auditWorkloadLine);

  let currentMonthlySpend = 0;
  let selfServeOptimizedMonthlySpend = 0;
  let finalMonthlySpendWithMeterline = 0;
  const levers: LeverBreakdown = {
    downgradeSavings: 0,
    cachingSavings: 0,
    batchSavings: 0,
    routingSavings: 0,
    meterlineSavings: 0,
  };

  for (const r of lineResults) {
    currentMonthlySpend += r.currentMonthlyCost;
    selfServeOptimizedMonthlySpend += r.selfServeOptimizedCost;
    finalMonthlySpendWithMeterline += r.finalMonthlyCostWithMeterline;
    levers.downgradeSavings += r.levers.downgradeSavings;
    levers.cachingSavings += r.levers.cachingSavings;
    levers.batchSavings += r.levers.batchSavings;
    levers.routingSavings += r.levers.routingSavings;
    levers.meterlineSavings += r.levers.meterlineSavings;
  }

  const selfServeMonthlySavings =
    levers.downgradeSavings +
    levers.cachingSavings +
    levers.batchSavings +
    levers.routingSavings;
  const totalMonthlySavings = selfServeMonthlySavings + levers.meterlineSavings;

  const percentSavedSelfServe =
    currentMonthlySpend > 0
      ? (selfServeMonthlySavings / currentMonthlySpend) * 100
      : 0;
  const percentSavedTotal =
    currentMonthlySpend > 0
      ? (totalMonthlySavings / currentMonthlySpend) * 100
      : 0;

  const { bucket, isAlreadySelfServeOptimal, message } = classifySavingsBucket(
    selfServeMonthlySavings,
    totalMonthlySavings,
  );

  return {
    currentMonthlySpend,
    selfServeOptimizedMonthlySpend,
    finalMonthlySpendWithMeterline,
    selfServeMonthlySavings,
    meterlineMonthlySavings: levers.meterlineSavings,
    totalMonthlySavings,
    selfServeAnnualSavings: selfServeMonthlySavings * 12,
    totalAnnualSavings: totalMonthlySavings * 12,
    percentSavedSelfServe,
    percentSavedTotal,
    levers,
    savingsBucket: bucket,
    isAlreadySelfServeOptimal,
    bucketMessage: message,
    waterfallOrderExplanation:
      "Levers apply sequentially without double-counting: (1) Model Downgrade → (2) Prompt Caching on the selected model → (3) 24h Batch / Off-Peak on remaining eligible spend → (4) Complexity Routing offload → (5) Meterline 20% committed capacity.",
    lineResults,
  };
}
