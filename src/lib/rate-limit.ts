/**
 * Abuse protection: per-IP sliding-window rate limiter + hard daily LLM budget cap (< $5/day).
 * Backed in-memory for local/dev and designed with an async interface so Phase 4
 * can persist counters in Supabase Postgres across serverless instances.
 */

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SpendGuardDecision {
  allowed: boolean;
  estimatedSpendUsd: number;
  dailyBudgetUsd: number;
  requestsToday: number;
  maxRequestsPerDay: number;
  reason?: string;
}

const HARD_CEILING_DAILY_USD = 4.9;
// Conservative worst-case cost per 1M tokens for intake LLM accounting (guarantees < $5/day cap)
const CONSERVATIVE_INTAKE_INPUT_USD_PER_1M = 0.6;
const CONSERVATIVE_INTAKE_OUTPUT_USD_PER_1M = 1.8;
const RESERVED_REQUEST_ESTIMATE_USD = 0.0025;

interface WindowEntry {
  timestamps: number[];
}

interface DailySpendState {
  utcDate: string;
  requestsCount: number;
  spentUsd: number;
}

const ipWindows = new Map<string, WindowEntry>();
let dailySpend: DailySpendState = {
  utcDate: new Date().toISOString().slice(0, 10),
  requestsCount: 0,
  spentUsd: 0,
};

function rolloverIfNewDay(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.utcDate !== today) {
    dailySpend = { utcDate: today, requestsCount: 0, spentUsd: 0 };
  }
}

export function getConfiguredDailyBudgetUsd(): number {
  const raw = Number(process.env.LLM_DAILY_BUDGET_USD);
  if (!Number.isFinite(raw) || raw <= 0) return 4.0;
  return Math.min(HARD_CEILING_DAILY_USD, raw);
}

export function getConfiguredMaxDailyRequests(): number {
  const raw = Number(process.env.LLM_DAILY_MAX_REQUESTS);
  if (!Number.isFinite(raw) || raw <= 0) return 1500;
  return Math.min(5000, Math.floor(raw));
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now(),
): RateLimitDecision {
  const cutoff = nowMs - windowMs;
  const entry = ipWindows.get(bucketKey) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldestInWindow = entry.timestamps[0] ?? nowMs;
    const retryAfterMs = Math.max(1000, oldestInWindow + windowMs - nowMs);
    ipWindows.set(bucketKey, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  entry.timestamps.push(nowMs);
  ipWindows.set(bucketKey, entry);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function reserveIntakeDailyBudget(): SpendGuardDecision {
  rolloverIfNewDay();
  const budgetUsd = getConfiguredDailyBudgetUsd();
  const maxReqs = getConfiguredMaxDailyRequests();

  if (dailySpend.requestsCount >= maxReqs) {
    return {
      allowed: false,
      estimatedSpendUsd: dailySpend.spentUsd,
      dailyBudgetUsd: budgetUsd,
      requestsToday: dailySpend.requestsCount,
      maxRequestsPerDay: maxReqs,
      reason: "Daily AI intake request limit reached.",
    };
  }

  if (dailySpend.spentUsd + RESERVED_REQUEST_ESTIMATE_USD > budgetUsd) {
    return {
      allowed: false,
      estimatedSpendUsd: dailySpend.spentUsd,
      dailyBudgetUsd: budgetUsd,
      requestsToday: dailySpend.requestsCount,
      maxRequestsPerDay: maxReqs,
      reason: "Daily LLM spend safety cap reached.",
    };
  }

  dailySpend.requestsCount += 1;
  dailySpend.spentUsd += RESERVED_REQUEST_ESTIMATE_USD;

  return {
    allowed: true,
    estimatedSpendUsd: dailySpend.spentUsd,
    dailyBudgetUsd: budgetUsd,
    requestsToday: dailySpend.requestsCount,
    maxRequestsPerDay: maxReqs,
  };
}

export function reconcileIntakeTokenUsage(
  promptTokens: number,
  completionTokens: number,
): void {
  rolloverIfNewDay();
  const actualCost =
    (Math.max(0, promptTokens) / 1_000_000) * CONSERVATIVE_INTAKE_INPUT_USD_PER_1M +
    (Math.max(0, completionTokens) / 1_000_000) * CONSERVATIVE_INTAKE_OUTPUT_USD_PER_1M;
  // Adjust reserved estimate to actual measured token cost (floor at 0)
  dailySpend.spentUsd = Math.max(
    0,
    dailySpend.spentUsd - RESERVED_REQUEST_ESTIMATE_USD + actualCost,
  );
}

export function getSpendGuardSnapshot(): DailySpendState {
  rolloverIfNewDay();
  return { ...dailySpend };
}

export function resetGuardrailsForTesting(): void {
  ipWindows.clear();
  dailySpend = {
    utcDate: new Date().toISOString().slice(0, 10),
    requestsCount: 0,
    spentUsd: 0,
  };
}
