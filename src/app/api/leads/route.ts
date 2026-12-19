import { NextRequest, NextResponse } from "next/server";
import { sendReportEmail } from "@/lib/email";
import { checkRateLimitPersistent } from "@/lib/rate-limit";
import {
  getPublicReportById,
  resolvePublicAppUrl,
  saveLeadRecord,
  savePublicReport,
  updateLeadEmailStatus,
} from "@/lib/report-store";
import { LeadSubmissionSchema } from "@/lib/schemas";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "local";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Strict per-IP rate limit on lead capture: max 5 submissions per hour
  const ipRate = await checkRateLimitPersistent(
    `leads:${ip}`,
    5,
    60 * 60 * 1000,
  );
  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: `Too many report requests from this IP. Wait ${ipRate.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipRate.retryAfterSeconds) },
      },
    );
  }

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "BAD_REQUEST", message: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = LeadSubmissionSchema.safeParse(bodyUnknown);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid submission data.",
      },
      { status: 400 },
    );
  }

  // Silent honeypot drop for bots filling the hidden `website` input
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      reportId: null,
      publicUrl: null,
      emailStatus: "skipped_unconfigured",
    });
  }

  try {
    let report = parsed.data.reportId
      ? await getPublicReportById(parsed.data.reportId)
      : null;

    if (!report) {
      report = await savePublicReport(parsed.data.lines);
    }

    const origin = resolvePublicAppUrl(request.nextUrl.origin);
    const publicUrl = `${origin}/r/${report.id}`;

    const { leadId } = await saveLeadRecord({
      reportId: report.id,
      email: parsed.data.email,
      companyName: parsed.data.companyName || undefined,
      role: parsed.data.role || undefined,
      monthlySpendBand: parsed.data.monthlySpendBand || undefined,
      alertOptIn: parsed.data.alertOptIn,
      meterlineCallRequested: parsed.data.meterlineCallRequested,
    });

    const emailStatus = await sendReportEmail({
      to: parsed.data.email,
      publicUrl,
      audit: report.auditSummary,
      alertOptIn: parsed.data.alertOptIn,
      meterlineCallRequested: parsed.data.meterlineCallRequested,
    });

    if (leadId) {
      await updateLeadEmailStatus(leadId, emailStatus);
    }

    return NextResponse.json(
      {
        ok: true,
        reportId: report.id,
        publicUrl,
        emailStatus,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "SAVE_ERROR",
        message: "Could not save your report right now. Please try again.",
      },
      { status: 500 },
    );
  }
}
