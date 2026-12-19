import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { formatUsd } from "@/lib/format";
import { getPublicReportById, resolvePublicAppUrl } from "@/lib/report-store";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: "Report Not Found — PruneTheBill",
      robots: { index: false, follow: false },
    };
  }

  const { auditSummary } = record;
  const annualSavings = formatUsd(auditSummary.totalAnnualSavings);
  const current = formatUsd(auditSummary.currentMonthlySpend);
  const optimized = formatUsd(auditSummary.finalMonthlySpendWithMeterline);
  const pct = Math.round(auditSummary.percentSavedTotal);
  const baseUrl = resolvePublicAppUrl();
  const pageUrl = `${baseUrl}/r/${id}`;

  const title =
    auditSummary.savingsBucket === "already_efficient"
      ? "Already Lean LLM Stack — PruneTheBill Audit"
      : `Saving ${annualSavings}/yr on LLM APIs (${pct}% lower) — PruneTheBill`;
  const description = `Monthly LLM bill audit: ${current}/mo -> ${optimized}/mo across ${auditSummary.lineResults.length} workload line${auditSummary.lineResults.length === 1 ? "" : "s"}. Zero PII shared.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "article",
      siteName: "PruneTheBill by Meterline",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({ params }: PageProps) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  const createdDate = new Date(record.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            PruneTheBill Public Snapshot · Email &amp; company stripped
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Shared LLM Cost Audit
          </h1>
          <p className="text-sm text-slate-600">
            Generated {createdDate} using verified pricing across 7 providers.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Audit your own LLM bill
        </Link>
      </header>

      <ResultsDashboard
        audit={record.auditSummary}
        lines={record.workloadLines}
        isPublicShare
      />

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-600">
        <span>
          Deterministic math across OpenAI, Anthropic, Google Gemini, Mistral,
          DeepSeek, Together AI, and Groq.
        </span>
        <Link href="/" className="font-semibold text-teal-800 hover:underline">
          Run a free audit for your stack →
        </Link>
      </footer>
    </main>
  );
}
