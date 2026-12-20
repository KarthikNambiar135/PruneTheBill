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
      <nav
        aria-label="Brand"
        className="mb-6 flex items-center justify-between border-b border-slate-200/80 pb-3"
      >
        <div className="flex items-baseline gap-2">
          <Link
            href="/"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            PruneTheBill
          </Link>
          <span className="text-xs font-medium text-slate-600">
            by Meterline
          </span>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Audit your bill
        </Link>
      </nav>

      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Shared LLM cost audit
        </h1>
        <p className="flex items-center gap-1.5 text-xs text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          Generated {createdDate} · Email and company name stripped
        </p>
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
