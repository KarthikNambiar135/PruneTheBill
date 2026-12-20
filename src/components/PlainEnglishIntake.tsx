"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { MAX_INTAKE_DESCRIPTION_CHARS } from "@/lib/intake-parser";
import type { WorkloadLine } from "@/lib/types";

interface PlainEnglishIntakeProps {
  onExtracted: (lines: WorkloadLine[], modelUsed: string) => void;
}

const EXAMPLE_DESCRIPTIONS = [
  {
    label: "Support bot + tagging",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  },
  {
    label: "Code assistant + RAG",
    text: "Our IDE coding assistant hits Claude Opus 5.5 about 60k times a month with 8k input context and 600 output tokens, plus a RAG docs Q&A bot on Gemini Carbon handling 150k queries/mo with a 5,000-token system prompt.",
  },
  {
    label: "Lean batch job",
    text: "Already running Mistral Small 4 for an overnight digest summarising 15k articles/month (~1,200 tokens in, 250 out) that runs once at 2am.",
  },
];

export function PlainEnglishIntake({ onExtracted }: PlainEnglishIntakeProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 8) {
      setFallbackError(
        "Enter a short sentence describing your model, volume, or task—or edit the form below.",
      );
      setSuccessNote(null);
      return;
    }

    setIsLoading(true);
    setFallbackError(null);
    setSuccessNote(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        lines?: WorkloadLine[];
        modelUsed?: string;
        message?: string;
      };

      if (!res.ok || !data.ok || !data.lines || data.lines.length === 0) {
        setFallbackError(
          data.message ??
            "Could not parse automatically. Edit the manual form below.",
        );
        return;
      }

      onExtracted(data.lines, data.modelUsed ?? "NVIDIA NIM");
      setSuccessNote(
        `Filled ${data.lines.length} line${data.lines.length > 1 ? "s" : ""}. Check any estimated fields below, then click Calculate Savings.`,
      );
    } catch {
      setFallbackError(
        "Could not reach parser. Use the manual form below.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="plain-english-heading"
      className="rounded-xl bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="plain-english-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Quick fill from plain English{" "}
          <span className="font-normal text-slate-600">(optional)</span>
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLE_DESCRIPTIONS.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setDescription(ex.text);
                setFallbackError(null);
                setSuccessNote(null);
              }}
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <label htmlFor="workload-description" className="sr-only">
          Plain-English LLM workload description
        </label>
        <textarea
          id="workload-description"
          name="description"
          rows={2}
          maxLength={MAX_INTAKE_DESCRIPTION_CHARS}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder='e.g. "Support bot on GPT-4, 40k chats/mo with a long system prompt, plus nightly tagging of 200k tickets."'
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-600 tabular-nums">
            {description.length} / {MAX_INTAKE_DESCRIPTION_CHARS}
          </span>
          <button
            type="submit"
            disabled={isLoading}
            className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Parsing..." : "Fill form"}
          </button>
        </div>

        {fallbackError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 ring-1 ring-amber-200"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>{fallbackError}</p>
          </div>
        )}

        {successNote && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg bg-teal-50 px-3.5 py-2.5 text-xs text-teal-950 ring-1 ring-teal-200"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <p>{successNote}</p>
          </div>
        )}
      </form>
    </section>
  );
}
