import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/format";
import { getPublicReportById } from "@/lib/report-store";

export const runtime = "nodejs";
export const alt = "PruneTheBill LLM Cost Audit Savings Preview";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "64px",
            background: "#0f172a",
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#5eead4",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            PruneTheBill by Meterline
          </div>
          <div style={{ fontSize: 56, fontWeight: 800, marginTop: 18 }}>
            Audit your monthly LLM API bill
          </div>
          <div style={{ fontSize: 26, color: "#cbd5e1", marginTop: 14 }}>
            Deterministic savings across 33 models &amp; 7 providers.
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const { auditSummary } = record;
  const annualSavings = formatUsd(auditSummary.totalAnnualSavings);
  const monthlySavings = formatUsd(auditSummary.totalMonthlySavings);
  const currentMonthly = formatUsd(auditSummary.currentMonthlySpend);
  const optimizedMonthly = formatUsd(auditSummary.finalMonthlySpendWithMeterline);
  const pct = Math.round(auditSummary.percentSavedTotal);
  const linesCount = auditSummary.lineResults.length;
  const isLean = auditSummary.savingsBucket === "already_efficient";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #020617 0%, #0f172a 60%, #134e4a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 22,
              fontWeight: 700,
              color: "#5eead4",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            PruneTheBill by Meterline
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(110, 231, 183, 0.4)",
              background: "rgba(16, 185, 129, 0.14)",
              color: "#a7f3d0",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            {linesCount} workload line{linesCount === 1 ? "" : "s"} audited · No PII
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 24,
              color: "#cbd5e1",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              fontWeight: 600,
            }}
          >
            {isLean ? "LLM Bill Efficiency Check" : "Potential Annual Savings"}
          </div>
          <div
            style={{
              fontSize: isLean ? 68 : 92,
              fontWeight: 800,
              color: "#6ee7b7",
              lineHeight: 1.05,
              marginTop: 10,
            }}
          >
            {isLean ? "Already Lean (<$50/mo)" : `${annualSavings}/yr`}
          </div>
          <div style={{ fontSize: 28, color: "#e2e8f0", marginTop: 14 }}>
            {isLean
              ? `Current spend ${currentMonthly}/mo — minimal recoverable waste.`
              : `Saves ${monthlySavings}/mo (${pct}% lower bill with model, cache, batch, routing & Meterline)`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 24,
            borderTop: "1px solid rgba(148, 163, 184, 0.3)",
            paddingTop: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              background: "rgba(15, 23, 42, 0.65)",
              borderRadius: 14,
              padding: "18px 24px",
              border: "1px solid rgba(148, 163, 184, 0.25)",
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8", textTransform: "uppercase" }}>
              Current Spend
            </span>
            <span style={{ fontSize: 34, fontWeight: 700, marginTop: 4 }}>
              {currentMonthly}/mo
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              background: "rgba(17, 94, 89, 0.4)",
              borderRadius: 14,
              padding: "18px 24px",
              border: "1px solid rgba(45, 212, 191, 0.35)",
            }}
          >
            <span style={{ fontSize: 16, color: "#99f6e4", textTransform: "uppercase" }}>
              Optimised Spend
            </span>
            <span style={{ fontSize: 34, fontWeight: 700, marginTop: 4 }}>
              {optimizedMonthly}/mo
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              background: "rgba(6, 78, 59, 0.45)",
              borderRadius: 14,
              padding: "18px 24px",
              border: "1px solid rgba(52, 211, 153, 0.4)",
            }}
          >
            <span style={{ fontSize: 16, color: "#a7f3d0", textTransform: "uppercase" }}>
              Bill Reduction
            </span>
            <span style={{ fontSize: 34, fontWeight: 700, color: "#6ee7b7", marginTop: 4 }}>
              {pct}%
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
