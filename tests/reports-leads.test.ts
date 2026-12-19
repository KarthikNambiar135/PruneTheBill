import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as postLead } from "@/app/api/leads/route";
import { GET as getReport } from "@/app/api/reports/[id]/route";
import { calculateAudit } from "@/lib/cost-engine";
import { buildReportEmailContent, sendReportEmail } from "@/lib/email";
import { SAMPLE_WORKLOAD_LINES } from "@/lib/format";
import { resetGuardrailsForTesting } from "@/lib/rate-limit";
import {
  isValidReportId,
  resetMemoryReportsForTesting,
} from "@/lib/report-store";
import { LeadSubmissionSchema } from "@/lib/schemas";

describe("Lead capture validation, PII isolation & public report API", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetGuardrailsForTesting();
    resetMemoryReportsForTesting();
    process.env = { ...originalEnv };
    // Run against isolated in-memory store & skipped email during unit tests
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("validates LeadSubmissionSchema and rejects invalid emails or malformed report IDs", () => {
    const valid = LeadSubmissionSchema.safeParse({
      lines: SAMPLE_WORKLOAD_LINES,
      email: "founder@example.com",
      companyName: "Acme Corp",
      role: "CTO",
      monthlySpendBand: "2000_to_10000",
      alertOptIn: true,
      meterlineCallRequested: true,
    });
    expect(valid.success).toBe(true);

    const badEmail = LeadSubmissionSchema.safeParse({
      lines: SAMPLE_WORKLOAD_LINES,
      email: "not-an-email",
    });
    expect(badEmail.success).toBe(false);

    const badId = LeadSubmissionSchema.safeParse({
      reportId: "../../etc/passwd",
      lines: SAMPLE_WORKLOAD_LINES,
      email: "founder@example.com",
    });
    expect(badId.success).toBe(false);
  });

  it("strips email, company name, role, and inferredFields from GET /api/reports/[id]", async () => {
    const leadReq = new NextRequest("http://localhost:3000/api/leads", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.0.0.1",
      },
      body: JSON.stringify({
        lines: [
          {
            ...SAMPLE_WORKLOAD_LINES[0]!,
            inferredFields: ["avgInputTokens"],
          },
        ],
        email: "secret-ceo@privatecompany.io",
        companyName: "Top Secret Stealth Corp",
        role: "Founder",
        monthlySpendBand: "10000_to_50000",
        meterlineCallRequested: true,
      }),
    });

    const leadRes = await postLead(leadReq);
    const leadData = (await leadRes.json()) as {
      ok: boolean;
      reportId: string;
      publicUrl: string;
      emailStatus: string;
    };

    expect(leadRes.status).toBe(201);
    expect(leadData.ok).toBe(true);
    expect(isValidReportId(leadData.reportId)).toBe(true);
    expect(leadData.emailStatus).toBe("skipped_unconfigured");

    const reportRes = await getReport(
      new NextRequest(`http://localhost:3000/api/reports/${leadData.reportId}`),
      { params: Promise.resolve({ id: leadData.reportId }) },
    );
    expect(reportRes.status).toBe(200);
    const rawJson = await reportRes.text();

    // Critical privacy assertion: zero PII anywhere in the public response payload
    expect(rawJson).not.toContain("secret-ceo@privatecompany.io");
    expect(rawJson).not.toContain("Top Secret Stealth Corp");
    expect(rawJson).not.toContain("Founder");
    expect(rawJson).not.toContain("inferredFields");
    expect(rawJson).toContain("Customer Support Chatbot");
  });

  it("returns 404 for invalid or unknown report IDs", async () => {
    const invalidRes = await getReport(
      new NextRequest("http://localhost:3000/api/reports/bad"),
      { params: Promise.resolve({ id: "bad" }) },
    );
    expect(invalidRes.status).toBe(404);

    const missingRes = await getReport(
      new NextRequest("http://localhost:3000/api/reports/AbCdEfGh1234"),
      { params: Promise.resolve({ id: "AbCdEfGh1234" }) },
    );
    expect(missingRes.status).toBe(404);
  });

  it("silently drops honeypot bot submissions without storing a report", async () => {
    const botReq = new NextRequest("http://localhost:3000/api/leads", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.0.0.2",
      },
      body: JSON.stringify({
        lines: SAMPLE_WORKLOAD_LINES,
        email: "bot@spam.invalid",
        website: "https://spam.invalid",
      }),
    });

    const res = await postLead(botReq);
    const data = (await res.json()) as { ok: boolean; reportId: string | null };
    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.reportId).toBeNull();
  });

  it("enforces strict 5/hour per-IP rate limiting on POST /api/leads", async () => {
    for (let i = 0; i < 5; i++) {
      const req = new NextRequest("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0.99",
        },
        body: JSON.stringify({
          lines: SAMPLE_WORKLOAD_LINES,
          email: `user${i}@example.com`,
        }),
      });
      const res = await postLead(req);
      expect(res.status).toBe(201);
    }

    const sixthReq = new NextRequest("http://localhost:3000/api/leads", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.0.0.99",
      },
      body: JSON.stringify({
        lines: SAMPLE_WORKLOAD_LINES,
        email: "user6@example.com",
      }),
    });
    const sixthRes = await postLead(sixthReq);
    expect(sixthRes.status).toBe(429);
    expect(sixthRes.headers.get("Retry-After")).toBeTruthy();
  });

  it("escapes user-controlled HTML in report emails and skips cleanly when Resend key is unset", async () => {
    const xssAudit = calculateAudit([
      {
        ...SAMPLE_WORKLOAD_LINES[0]!,
        name: '<script>alert("xss")</script>',
      },
    ]);

    const content = buildReportEmailContent({
      publicUrl: "https://prunethebill.vercel.app/r/TestReport12",
      audit: xssAudit,
      alertOptIn: true,
      meterlineCallRequested: false,
    });
    expect(content.html).not.toContain("<script>");
    expect(content.html).toContain("&lt;script&gt;");

    const status = await sendReportEmail({
      to: "user@example.com",
      publicUrl: "https://prunethebill.vercel.app/r/TestReport12",
      audit: xssAudit,
      alertOptIn: true,
      meterlineCallRequested: false,
    });
    expect(status).toBe("skipped_unconfigured");
  });
});
