import crypto from "node:crypto";
import { calculateAudit } from "@/lib/cost-engine";
import type { EmailSendStatus } from "@/lib/email";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { AuditSummary, WorkloadLine } from "@/lib/types";

export const REPORT_ID_REGEX = /^[a-zA-Z0-9_-]{8,32}$/;

export interface PublicReportRecord {
  id: string;
  workloadLines: WorkloadLine[];
  auditSummary: AuditSummary;
  createdAt: string;
}

export interface SaveLeadParams {
  reportId: string;
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
  alertOptIn: boolean;
  meterlineCallRequested: boolean;
}

// Local dev/test fallback when SUPABASE_URL/SERVICE_ROLE_KEY are not yet configured
const memoryReports = new Map<string, PublicReportRecord>();

export function generateReportId(): string {
  return crypto.randomBytes(9).toString("base64url").slice(0, 12);
}

export function isValidReportId(id: string): boolean {
  return REPORT_ID_REGEX.test(id);
}

function sanitizeLinesForPublicStorage(lines: WorkloadLine[]): WorkloadLine[] {
  return lines.map((line) => ({
    id: line.id,
    name: line.name,
    provider: line.provider,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixPct: line.repeatedPrefixPct,
    deferrable24hPct: line.deferrable24hPct,
  }));
}

export function resolvePublicAppUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const isLocalConfigured =
    !configured ||
    configured.includes("localhost") ||
    configured.includes("127.0.0.1");

  if (configured && !isLocalConfigured) {
    return configured.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return `https://${vercelPreview.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  if (requestOrigin && !requestOrigin.includes("localhost")) {
    return requestOrigin.replace(/\/+$/, "");
  }

  return (configured || requestOrigin || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
}

export async function savePublicReport(
  lines: WorkloadLine[],
): Promise<PublicReportRecord> {
  const cleanLines = sanitizeLinesForPublicStorage(lines);
  // Always recompute cost breakdown deterministically server-side
  const auditSummary = calculateAudit(cleanLines);
  const id = generateReportId();
  const createdAt = new Date().toISOString();

  const record: PublicReportRecord = {
    id,
    workloadLines: cleanLines,
    auditSummary,
    createdAt,
  };

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    memoryReports.set(id, record);
    return record;
  }

  const { error } = await supabase.from("reports").insert({
    id,
    workload_lines: cleanLines,
    audit_summary: auditSummary,
    current_monthly_spend: auditSummary.currentMonthlySpend,
    self_serve_optimized_spend: auditSummary.selfServeOptimizedMonthlySpend,
    final_monthly_spend_meterline: auditSummary.finalMonthlySpendWithMeterline,
    self_serve_monthly_savings: auditSummary.selfServeMonthlySavings,
    total_monthly_savings: auditSummary.totalMonthlySavings,
    total_annual_savings: auditSummary.totalAnnualSavings,
    savings_bucket: auditSummary.savingsBucket,
    created_at: createdAt,
  });

  if (error) {
    throw new Error(`Failed to persist report: ${error.message}`);
  }

  return record;
}

export async function getPublicReportById(
  id: string,
): Promise<PublicReportRecord | null> {
  if (!isValidReportId(id)) return null;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return memoryReports.get(id) ?? null;
  }

  // Explicitly select only non-PII columns; never join `leads`
  const { data, error } = await supabase
    .from("reports")
    .select("id, workload_lines, audit_summary, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id as string,
    workloadLines: sanitizeLinesForPublicStorage(
      (data.workload_lines as WorkloadLine[]) ?? [],
    ),
    auditSummary: data.audit_summary as AuditSummary,
    createdAt: data.created_at as string,
  };
}

export async function saveLeadRecord(
  params: SaveLeadParams,
): Promise<{ leadId: string | null; persistedToDb: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { leadId: null, persistedToDb: false };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert({
      report_id: params.reportId,
      email: params.email,
      company_name: params.companyName || null,
      role: params.role || null,
      monthly_spend_band: params.monthlySpendBand || null,
      alert_opt_in: params.alertOptIn,
      meterline_call_requested: params.meterlineCallRequested,
      email_status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(`Failed to persist lead: ${error?.message ?? "unknown"}`);
  }

  return { leadId: data.id as string, persistedToDb: true };
}

export async function updateLeadEmailStatus(
  leadId: string,
  status: EmailSendStatus,
): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  await supabase.from("leads").update({ email_status: status }).eq("id", leadId);
}

export function resetMemoryReportsForTesting(): void {
  memoryReports.clear();
}
