"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Mail,
  PhoneCall,
} from "lucide-react";
import { formatUsd } from "@/lib/format";
import { SPEND_BAND_LABELS, SPEND_BAND_VALUES } from "@/lib/schemas";
import type { AuditSummary, WorkloadLine } from "@/lib/types";

interface LeadCaptureCardProps {
  audit: AuditSummary;
  lines: WorkloadLine[];
}

export function LeadCaptureCard({ audit, lines }: LeadCaptureCardProps) {
  const isHighSavings = audit.savingsBucket === "high_meterline";
  const isAlreadyLean = audit.savingsBucket === "already_efficient";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [alertOptIn, setAlertOptIn] = useState(isAlreadyLean);
  const [meterlineCallRequested, setMeterlineCallRequested] =
    useState(isHighSavings);
  const [website, setWebsite] = useState(""); // honeypot

  const [submittingLead, setSubmittingLead] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleCreateShareLink() {
    setCreatingLink(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        publicUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.publicUrl || !data.id) {
        setErrorMsg(data.message ?? "Could not create shareable link.");
        return;
      }
      setSavedUrl(data.publicUrl);
      setSavedReportId(data.id);
      setEmailStatus(null);
    } catch {
      setErrorMsg("Network error creating public share link.");
    } finally {
      setCreatingLink(false);
    }
  }

  async function handleSubmitLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmittingLead(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: savedReportId ?? undefined,
          lines,
          email: email.trim(),
          companyName: companyName.trim() || undefined,
          role: role.trim() || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
          alertOptIn,
          meterlineCallRequested,
          website,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        reportId?: string | null;
        publicUrl?: string | null;
        emailStatus?: string;
        message?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.message ?? "Could not save report. Please try again.");
        return;
      }

      if (data.publicUrl) setSavedUrl(data.publicUrl);
      if (data.reportId) setSavedReportId(data.reportId);
      setEmailStatus(data.emailStatus ?? "pending");
    } catch {
      setErrorMsg("Network error saving your report. Please try again.");
    } finally {
      setSubmittingLead(false);
    }
  }

  async function handleCopyUrl() {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section
      id="save-share-section"
      aria-labelledby="save-share-heading"
      className={`rounded-xl border p-5 shadow-xs sm:p-6 ${
        isHighSavings
          ? "border-teal-300 bg-teal-50/40"
          : isAlreadyLean
            ? "border-emerald-300 bg-emerald-50/40"
            : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3
            id="save-share-heading"
            className="text-base font-bold text-slate-900"
          >
            {isHighSavings
              ? `Save report & unlock ${formatUsd(audit.meterlineMonthlySavings)}/mo more with Meterline`
              : isAlreadyLean
                ? "Tell me when prices drop for my stack"
                : "Email this report & get a shareable link"}
          </h3>
          <p className="mt-1 text-sm text-slate-700">
            No login required. Public share links strip your email and company
            name — only models, volumes, and savings appear.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateShareLink}
          disabled={creatingLink}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          {creatingLink ? "Creating link..." : "Get share link without email"}
        </button>
      </div>

      {savedUrl && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-semibold">
                {emailStatus === "sent"
                  ? "Report saved & emailed!"
                  : emailStatus === "skipped_unconfigured"
                    ? "Report saved! (Transactional email skipped until RESEND_API_KEY is configured.)"
                    : emailStatus === "failed"
                      ? "Report saved! (Email delivery failed — copy your link below.)"
                      : "Shareable report link created!"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="max-w-full truncate rounded border border-emerald-200 bg-white px-2.5 py-1 text-xs text-slate-800">
                  {savedUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy link
                    </>
                  )}
                </button>
                {savedReportId && (
                  <Link
                    href={`/r/${savedReportId}`}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    Open public report
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <p className="text-xs text-emerald-900">
                Email and company name are excluded from the public URL and
                Open Graph preview image.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitLead} className="mt-4 space-y-4">
        {/* Hidden honeypot for spam bots */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lead-email"
              className="block text-xs font-semibold text-slate-800"
            >
              Work email <span className="text-rose-700">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="lead-company"
              className="block text-xs font-medium text-slate-700"
            >
              Company name <span className="text-slate-600">(optional, never public)</span>
            </label>
            <input
              id="lead-company"
              type="text"
              maxLength={120}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Inc."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="lead-role"
              className="block text-xs font-medium text-slate-700"
            >
              Role <span className="text-slate-600">(optional)</span>
            </label>
            <input
              id="lead-role"
              type="text"
              maxLength={100}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO, Staff Engineer, Founder"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="lead-spend-band"
              className="block text-xs font-medium text-slate-700"
            >
              Monthly LLM spend band <span className="text-slate-600">(optional)</span>
            </label>
            <select
              id="lead-spend-band"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option value="">Prefer not to say</option>
              {SPEND_BAND_VALUES.map((band) => (
                <option key={band} value={band}>
                  {SPEND_BAND_LABELS[band]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-700">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={alertOptIn}
              onChange={(e) => setAlertOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            <span>
              <Bell className="mr-1 inline h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Email me when providers drop pricing for models in my stack.
            </span>
          </label>

          {!isAlreadyLean && (
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={meterlineCallRequested}
                onChange={(e) => setMeterlineCallRequested(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <span>
                <PhoneCall className="mr-1 inline h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                Request a 15-min Meterline walkthrough (committed capacity -20% +
                automated routing gateway).
              </span>
            </label>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Rate-limited to prevent spam. Your email is stored separately from
            public reports.
          </p>
          <button
            type="submit"
            disabled={submittingLead}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {submittingLead
              ? "Saving & sending..."
              : isHighSavings
                ? "Save report & request call"
                : isAlreadyLean
                  ? "Notify me on price drops"
                  : "Email me this report"}
          </button>
        </div>
      </form>
    </section>
  );
}
