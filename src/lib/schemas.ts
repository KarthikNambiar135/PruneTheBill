import { z } from "zod";
import { MODELS_BY_ID } from "@/data/models";
import type { ProviderId, QualityRequirement, TaskType } from "./types";

export const PROVIDER_VALUES = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
  "groq",
] as const;

export const TASK_TYPE_VALUES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export const QUALITY_REQUIREMENT_VALUES = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const ProviderSchema = z.enum(PROVIDER_VALUES);
export const TaskTypeSchema = z.enum(TASK_TYPE_VALUES);
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENT_VALUES);

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
  groq: "Groq",
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

export const WorkloadLineSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    name: z.string().trim().min(1, "Workload name is required").max(80),
    provider: ProviderSchema,
    modelId: z.string().trim().min(1, "Model is required").max(120),
    requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(1_000_000),
    avgOutputTokens: z.number().int().min(0).max(500_000),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixPct: z.number().min(0).max(100),
    deferrable24hPct: z.number().min(0).max(100),
    inferredFields: z.array(z.string()).optional(),
  })
  .superRefine((line, ctx) => {
    const model = MODELS_BY_ID.get(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Unknown model "${line.modelId}" in catalog.`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["provider"],
        message: `Model "${line.modelId}" belongs to provider "${model.provider}", not "${line.provider}".`,
      });
    }
  });

export const WorkloadInputSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});

export const SPEND_BAND_VALUES = [
  "under_500",
  "500_to_2000",
  "2000_to_10000",
  "10000_to_50000",
  "over_50000",
] as const;

export const SPEND_BAND_LABELS: Record<(typeof SPEND_BAND_VALUES)[number], string> = {
  under_500: "Under $500 / mo",
  "500_to_2000": "$500 – $2,000 / mo",
  "2000_to_10000": "$2,000 – $10,000 / mo",
  "10000_to_50000": "$10,000 – $50,000 / mo",
  over_50000: "$50,000+ / mo",
};

export const LeadSubmissionSchema = z.object({
  reportId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{8,32}$/, "Invalid report ID")
    .optional(),
  lines: z.array(WorkloadLineSchema).min(1).max(20),
  email: z.string().trim().email("Enter a valid email address").max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(100).optional().or(z.literal("")),
  monthlySpendBand: z.enum(SPEND_BAND_VALUES).optional().or(z.literal("")),
  alertOptIn: z.boolean().default(false),
  meterlineCallRequested: z.boolean().default(false),
  // Honeypot field for bot filtering (must remain empty)
  website: z.string().max(200).optional().or(z.literal("")),
});

export type ValidatedWorkloadLine = z.infer<typeof WorkloadLineSchema>;
export type ValidatedWorkloadInput = z.infer<typeof WorkloadInputSchema>;
export type ValidatedLeadSubmission = z.infer<typeof LeadSubmissionSchema>;
