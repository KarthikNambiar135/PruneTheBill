import { NextRequest, NextResponse } from "next/server";
import { checkRateLimitPersistent } from "@/lib/rate-limit";
import { resolvePublicAppUrl, savePublicReport } from "@/lib/report-store";
import { WorkloadInputSchema } from "@/lib/schemas";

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
  const ipRate = await checkRateLimitPersistent(
    `reports:${ip}`,
    20,
    15 * 60 * 1000,
  );
  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: `Too many share links created. Try again in ${ipRate.retryAfterSeconds}s.`,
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

  const parsed = WorkloadInputSchema.safeParse(bodyUnknown);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid workload lines.",
      },
      { status: 400 },
    );
  }

  try {
    const record = await savePublicReport(parsed.data.lines);
    const origin = resolvePublicAppUrl(request.nextUrl.origin);
    const publicUrl = `${origin}/r/${record.id}`;

    return NextResponse.json(
      {
        ok: true,
        id: record.id,
        publicUrl,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "STORAGE_ERROR",
        message: "Could not save report right now. Please try again shortly.",
      },
      { status: 500 },
    );
  }
}
