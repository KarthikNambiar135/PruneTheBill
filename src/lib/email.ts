import { Resend } from "resend";
import { formatUsd } from "@/lib/format";
import type { AuditSummary } from "@/lib/types";

export type EmailSendStatus = "sent" | "skipped_unconfigured" | "failed";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  return Boolean(key && key.startsWith("re_") && key !== "re_your-api-key");
}

export function buildReportEmailContent(params: {
  publicUrl: string;
  audit: AuditSummary;
  alertOptIn: boolean;
  meterlineCallRequested: boolean;
}): { subject: string; html: string; text: string } {
  const { publicUrl, audit, alertOptIn, meterlineCallRequested } = params;
  const safeUrl = escapeHtml(publicUrl);
  const current = formatUsd(audit.currentMonthlySpend);
  const optimized = formatUsd(audit.selfServeOptimizedMonthlySpend);
  const withMeterline = formatUsd(audit.finalMonthlySpendWithMeterline);
  const annualSavings = formatUsd(audit.totalAnnualSavings);

  const subject =
    audit.savingsBucket === "already_efficient"
      ? "Your PruneTheBill Audit — Stack Already Lean"
      : `Your PruneTheBill Audit: Save ${annualSavings}/yr on LLM APIs`;

  const topLineRows = audit.lineResults
    .slice(0, 6)
    .map(
      (r) =>
        `<li><strong>${escapeHtml(r.lineName)}:</strong> ${escapeHtml(r.currentModelName)} (${formatUsd(r.currentMonthlyCost)}/mo) &rarr; ${escapeHtml(r.recommendedModelName)} (${formatUsd(r.selfServeOptimizedCost)}/mo)</li>`,
    )
    .join("");

  const extraNote = meterlineCallRequested
    ? `<p style="margin:16px 0;padding:12px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;color:#065f46;font-size:14px;"><strong>Meterline call requested:</strong> Our team received your high-savings audit request and will follow up with committed-capacity options (-20% off remaining spend).</p>`
    : alertOptIn
      ? `<p style="margin:16px 0;padding:12px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;color:#115e59;font-size:14px;"><strong>Price-drop alerts enabled:</strong> You’re on the list to hear when providers cut pricing on the models in your stack.</p>`
      : "";

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;line-height:1.5;">
      <p style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0f766e;margin:0 0 8px;">PruneTheBill by Meterline</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Your LLM Cost Audit is Saved</h1>
      <p style="font-size:14px;color:#334155;margin:0 0 20px;">Here is your deterministic breakdown. Your public share link strips your email and company name automatically.</p>

      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#0f172a;color:#ffffff;border-radius:10px;overflow:hidden;">
        <tr>
          <td style="padding:16px;text-align:center;border-right:1px solid #1e293b;">
            <div style="font-size:11px;text-transform:uppercase;color:#cbd5e1;">Current</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;">${current}/mo</div>
          </td>
          <td style="padding:16px;text-align:center;border-right:1px solid #1e293b;">
            <div style="font-size:11px;text-transform:uppercase;color:#99f6e4;">Optimised</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;">${optimized}/mo</div>
            <div style="font-size:11px;color:#99f6e4;">${withMeterline}/mo w/ Meterline</div>
          </td>
          <td style="padding:16px;text-align:center;">
            <div style="font-size:11px;text-transform:uppercase;color:#6ee7b7;">Annual Savings</div>
            <div style="font-size:20px;font-weight:700;color:#6ee7b7;margin-top:4px;">${annualSavings}/yr</div>
          </td>
        </tr>
      </table>

      ${extraNote}

      <p style="font-size:13px;font-weight:600;margin:0 0 8px;">Workload Summary</p>
      <ul style="font-size:13px;color:#334155;padding-left:20px;margin:0 0 24px;">
        ${topLineRows}
      </ul>

      <p style="margin:0 0 24px;">
        <a href="${safeUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">Open Your Public Report &rarr;</a>
      </p>

      <p style="font-size:12px;color:#64748b;margin:0;">Direct link: <a href="${safeUrl}" style="color:#0f766e;">${safeUrl}</a></p>
    </div>
  `.trim();

  const textLines = [
    "PruneTheBill by Meterline — Your Saved LLM Cost Audit",
    "",
    `Current Spend: ${current}/mo`,
    `Self-Serve Optimised: ${optimized}/mo`,
    `With Meterline (-20%): ${withMeterline}/mo`,
    `Total Annual Savings: ${annualSavings}/yr`,
    "",
    ...audit.lineResults.map(
      (r) =>
        `- ${r.lineName}: ${r.currentModelName} (${formatUsd(r.currentMonthlyCost)}/mo) -> ${r.recommendedModelName} (${formatUsd(r.selfServeOptimizedCost)}/mo)`,
    ),
    "",
    `Open report (email & company stripped): ${publicUrl}`,
  ];

  return { subject, html, text: textLines.join("\n") };
}

export async function sendReportEmail(params: {
  to: string;
  publicUrl: string;
  audit: AuditSummary;
  alertOptIn: boolean;
  meterlineCallRequested: boolean;
}): Promise<EmailSendStatus> {
  if (!isResendConfigured()) {
    return "skipped_unconfigured";
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "PruneTheBill <onboarding@resend.dev>";

  const { subject, html, text } = buildReportEmailContent(params);

  try {
    const resend = new Resend(process.env.RESEND_API_KEY!.trim());
    const result = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
      text,
    });
    if (result.error) {
      return "failed";
    }
    return "sent";
  } catch {
    return "failed";
  }
}
