import type { WorkloadLine } from "@/lib/types";

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return "$0.00";
  if (amount >= 100) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export const SAMPLE_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "sample-support-chat",
    name: "Customer Support Chatbot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 70,
    deferrable24hPct: 0,
  },
  {
    id: "sample-nightly-tagging",
    name: "Nightly Ticket Tagging",
    provider: "anthropic",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 800,
    avgOutputTokens: 80,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 40,
    deferrable24hPct: 100,
  },
];

export function createBlankWorkloadLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    name: `Workload #${index}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 25_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 30,
    deferrable24hPct: 0,
  };
}
