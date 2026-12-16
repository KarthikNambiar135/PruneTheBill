export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together"
  | "groq";

export type ModelTier = "flagship" | "mid-tier" | "smallest";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type TaskQualityRank = 1 | 2 | 3 | null;

export interface LargePromptPricingTier {
  readonly thresholdInputTokens: number;
  readonly inputPer1M: number;
  readonly outputPer1M: number;
  readonly cacheWritePer1M: number | null;
  readonly cacheReadPer1M: number | null;
}

export interface ModelPricing {
  readonly inputPer1M: number;
  readonly outputPer1M: number;
  readonly cacheWritePer1M: number | null;
  readonly cacheReadPer1M: number | null;
  readonly cacheMinPrefixTokens: number;
  readonly batchDiscountRate: number; // e.g., 0.5 means 50% off
  readonly batchStacksWithCache: boolean;
  readonly largePromptTier?: LargePromptPricingTier;
}

export interface ModelDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly provider: ProviderId;
  readonly providerLabel: string;
  readonly tier: ModelTier;
  readonly contextWindow: number;
  readonly pricing: ModelPricing;
  readonly taskQualityTier: Record<TaskType, TaskQualityRank>;
  readonly sourceUrl: string;
  readonly tradeOffNote: string;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  deferrable24hPct: number;
  inferredFields?: string[];
}

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  meterlineSavings: number;
}

export interface TopModelOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  providerLabel: string;
  qualityTier: 1 | 2 | 3;
  projectedMonthlyCost: number;
  tradeOff: string;
}

export interface RoutingPlan {
  applied: boolean;
  offloadPct: number;
  targetModelId: string | null;
  targetModelName: string | null;
  targetProviderLabel: string | null;
  rationale: string;
}

export interface LineAuditResult {
  lineId: string;
  lineName: string;
  currentModelId: string;
  currentModelName: string;
  currentProviderLabel: string;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProviderLabel: string;
  currentMonthlyCost: number;
  selfServeOptimizedCost: number;
  finalMonthlyCostWithMeterline: number;
  selfServeMonthlySavings: number;
  totalMonthlySavingsWithMeterline: number;
  levers: LeverBreakdown;
  routingPlan: RoutingPlan;
  cachingNote: string;
  batchNote: string;
  oneSentenceReason: string;
  topThreeOptions: TopModelOption[];
}

export type SavingsBucket = "high_meterline" | "standard" | "already_efficient";

export interface AuditSummary {
  currentMonthlySpend: number;
  selfServeOptimizedMonthlySpend: number;
  finalMonthlySpendWithMeterline: number;
  selfServeMonthlySavings: number;
  meterlineMonthlySavings: number;
  totalMonthlySavings: number;
  selfServeAnnualSavings: number;
  totalAnnualSavings: number;
  percentSavedSelfServe: number;
  percentSavedTotal: number;
  levers: LeverBreakdown;
  savingsBucket: SavingsBucket;
  isAlreadySelfServeOptimal: boolean;
  bucketMessage: string;
  waterfallOrderExplanation: string;
  lineResults: LineAuditResult[];
}
