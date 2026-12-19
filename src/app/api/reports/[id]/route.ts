import { NextRequest, NextResponse } from "next/server";
import { getPublicReportById, isValidReportId } from "@/lib/report-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isValidReportId(id)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_ID", message: "Invalid report ID." },
      { status: 404 },
    );
  }

  const record = await getPublicReportById(id);
  if (!record) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND", message: "Report not found." },
      { status: 404 },
    );
  }

  // Strictly non-PII public DTO: email, company name, and role are never stored on or joined to `reports`.
  return NextResponse.json({
    ok: true,
    report: {
      id: record.id,
      workloadLines: record.workloadLines,
      auditSummary: record.auditSummary,
      createdAt: record.createdAt,
    },
  });
}
