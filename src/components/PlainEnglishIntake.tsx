"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { MAX_INTAKE_DESCRIPTION_CHARS } from "@/lib/intake-parser";
import type { WorkloadLine } from "@/lib/types";

interface PlainEnglishIntakeProps {
  onExtracted: (lines: WorkloadLine[], modelUsed: string) => void;
}

const EXAMPLE_DESCRIPTIONS = [
  {
    label: "Support bot + Nightly tagging",
    text: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  },
  {
    label: "Code assistant + Docs RAG",
    text: "Our IDE coding assistant hits Claude Opus 5.5 about 60k times a month with 8k input context and 600 output tokens, plus a RAG docs Q&A bot on Gemini Carbon handling 150k queries/mo with a 5,000-token system prompt.",
  },
  {
    label: "Lean batch summariser",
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
        "Write at least a brief sentence describing your model, volume, or task—or edit the manual form directly below.",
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
            "Could not parse automatically. Enter or adjust your workload lines manually below.",
        );
        return;
      }

      onExtracted(data.lines, data.modelUsed ?? "NVIDIA NIM");
      setSuccessNote(
        `Extracted ${data.lines.length} workload line${data.lines.length > 1 ? "s" : ""}. Review fields marked "AI inferred" below before clicking Calculate Savings.`,
      );
    } catch {
      setFallbackError(
        "Network error contacting AI intake. The manual calculator below works 100% without AI.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="plain-english-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2
              id="plain-english-heading"
              className="text-base font-semibold text-slate-900"
            >
              Describe your LLM stack in plain English
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Optional AI helper fills in the form below—you always review and edit
            extracted values before any math runs.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Zero AI in cost math
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Try example:</span>
        {EXAMPLE_DESCRIPTIONS.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setDescription(ex.text);
              setFallbackError(null);
              setSuccessNote(null);
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900"
          >
            {ex.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-3">
        <div>
          <label htmlFor="workload-description" className="sr-only">
            Plain-English LLM workload description
          </label>
          <textarea
            id="workload-description"
            name="description"
            rows={3}
            maxLength={MAX_INTAKE_DESCRIPTION_CHARS}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 tabular-nums">
              {description.length} / {MAX_INTAKE_DESCRIPTION_CHARS} chars
            </span>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Parsing workload..." : "Fill form with AI"}
            </button>
          </div>
        </div>

        {fallbackError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">Manual fallback active</p>
              <p className="text-xs text-amber-900">{fallbackError}</p>
            </div>
          </div>
        )}

        {successNote && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-950"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <p className="text-xs font-medium text-teal-900">{successNote}</p>
          </div>
        )}
      </form>
    </section>
  );
}
