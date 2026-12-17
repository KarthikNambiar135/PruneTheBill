"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { getModelsByProvider } from "@/data/models";
import { calculateAudit } from "@/lib/cost-engine";
import {
  createBlankWorkloadLine,
  formatUsd,
  SAMPLE_WORKLOAD_LINES,
} from "@/lib/format";
import {
  PROVIDER_LABELS,
  PROVIDER_VALUES,
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_LABELS,
  TASK_TYPE_VALUES,
  WorkloadInputSchema,
} from "@/lib/schemas";
import type { AuditSummary, ProviderId, WorkloadLine } from "@/lib/types";
import { PlainEnglishIntake } from "@/components/PlainEnglishIntake";

const STORAGE_KEY = "prunethebill:workload:v1";
const STORAGE_EVENT = "prunethebill:storage";
let memoryFallbackJson: string | null = null;

function subscribeWorkloadStore(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getWorkloadSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memoryFallbackJson;
  } catch {
    return memoryFallbackJson;
  }
}

function getServerWorkloadSnapshot(): string | null {
  return null;
}

function subscribeHydration(): () => void {
  return () => {};
}

function persistWorkloadLines(nextLines: WorkloadLine[]): void {
  const serialized = JSON.stringify(nextLines);
  memoryFallbackJson = serialized;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Fallback to in-memory snapshot if storage is unavailable
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
      AI inferred
    </span>
  );
}

export function WorkloadBuilder() {
  const rawSnapshot = useSyncExternalStore(
    subscribeWorkloadStore,
    getWorkloadSnapshot,
    getServerWorkloadSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );

  const lines = useMemo<WorkloadLine[]>(() => {
    if (!rawSnapshot) return SAMPLE_WORKLOAD_LINES;
    try {
      const parsedJson = JSON.parse(rawSnapshot) as unknown;
      const validated = WorkloadInputSchema.safeParse({ lines: parsedJson });
      return validated.success ? validated.data.lines : SAMPLE_WORKLOAD_LINES;
    } catch {
      return SAMPLE_WORKLOAD_LINES;
    }
  }, [rawSnapshot]);

  const [audit, setAudit] = useState<AuditSummary | null>(null);
  const [needsRecalc, setNeedsRecalc] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState(false);

  function updateLine(
    lineId: string,
    patch: Partial<WorkloadLine>,
    clearedInferredKeys: string[] = [],
  ) {
    const nextLines = lines.map((line) => {
      if (line.id !== lineId) return line;
      const remainingInferred = (line.inferredFields ?? []).filter(
        (f) => !clearedInferredKeys.includes(f),
      );
      return {
        ...line,
        ...patch,
        inferredFields:
          remainingInferred.length > 0 ? remainingInferred : undefined,
      };
    });
    persistWorkloadLines(nextLines);
    setFormError(null);
    if (audit) setNeedsRecalc(true);
  }

  function handleProviderChange(lineId: string, newProvider: ProviderId) {
    const providerModels = getModelsByProvider(newProvider);
    const defaultModel = providerModels[0];
    if (!defaultModel) return;
    updateLine(
      lineId,
      { provider: newProvider, modelId: defaultModel.id },
      ["provider", "modelId"],
    );
  }

  function handleAddLine() {
    if (lines.length >= 20) return;
    persistWorkloadLines([...lines, createBlankWorkloadLine(lines.length + 1)]);
    if (audit) setNeedsRecalc(true);
  }

  function handleDuplicateLine(line: WorkloadLine) {
    if (lines.length >= 20) return;
    const copy: WorkloadLine = {
      ...line,
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${line.name} (Copy)`.slice(0, 80),
    };
    persistWorkloadLines([...lines, copy]);
    if (audit) setNeedsRecalc(true);
  }

  function handleRemoveLine(lineId: string) {
    if (lines.length <= 1) return;
    persistWorkloadLines(lines.filter((l) => l.id !== lineId));
    if (audit) setNeedsRecalc(true);
  }

  function handleResetSample() {
    persistWorkloadLines(SAMPLE_WORKLOAD_LINES);
    setAudit(null);
    setNeedsRecalc(false);
    setPendingReview(false);
    setFormError(null);
  }

  function handleIntakeExtracted(extractedLines: WorkloadLine[]) {
    persistWorkloadLines(extractedLines);
    // Crucial requirement: user must review/edit extracted fields BEFORE cost is calculated
    setAudit(null);
    setNeedsRecalc(false);
    setPendingReview(true);
    setFormError(null);
  }

  function handleCalculate() {
    const validated = WorkloadInputSchema.safeParse({ lines });
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      setFormError(
        firstIssue
          ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
          : "Please check all workload fields before calculating.",
      );
      return;
    }

    const summary = calculateAudit(validated.data.lines);
    setAudit(summary);
    setNeedsRecalc(false);
    setPendingReview(false);
    setFormError(null);
  }

  return (
    <div className="space-y-6">
      <PlainEnglishIntake onExtracted={handleIntakeExtracted} />

      <section
        aria-labelledby="workload-lines-heading"
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="workload-lines-heading"
              className="text-base font-semibold text-slate-900"
            >
              Workload lines ({lines.length})
            </h2>
            <p className="text-xs text-slate-500">
              {hydrated
                ? "Automatically saved in your browser across reloads."
                : "Loading saved workload..."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset sample
            </button>
            <button
              type="button"
              onClick={handleAddLine}
              disabled={lines.length >= 20}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add workload line
            </button>
          </div>
        </div>

        {pendingReview && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
          >
            <strong>Review step:</strong> Verify any{" "}
            <span className="rounded bg-amber-200/80 px-1 py-0.5 font-semibold uppercase">
              AI inferred
            </span>{" "}
            estimates below, tweak numbers if needed, then click{" "}
            <strong>Calculate Savings</strong>.
          </div>
        )}

        <div className="space-y-4">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);
            const inferred = new Set(line.inferredFields ?? []);

            return (
              <fieldset
                key={line.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
              >
                <legend className="sr-only">
                  Workload line {index + 1}: {line.name}
                </legend>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="flex min-w-[220px] flex-1 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white tabular-nums">
                      {index + 1}
                    </span>
                    <label htmlFor={`name-${line.id}`} className="sr-only">
                      Workload line name
                    </label>
                    <input
                      id={`name-${line.id}`}
                      type="text"
                      maxLength={80}
                      value={line.name}
                      onChange={(e) =>
                        updateLine(line.id, { name: e.target.value })
                      }
                      className="w-full max-w-sm rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicateLine(line)}
                      disabled={lines.length >= 20}
                      aria-label={`Duplicate ${line.name}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(line.id)}
                        aria-label={`Remove ${line.name}`}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor={`provider-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Current Provider
                      <InferredBadge show={inferred.has("provider")} />
                    </label>
                    <select
                      id={`provider-${line.id}`}
                      value={line.provider}
                      onChange={(e) =>
                        handleProviderChange(
                          line.id,
                          e.target.value as ProviderId,
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    >
                      {PROVIDER_VALUES.map((prov) => (
                        <option key={prov} value={prov}>
                          {PROVIDER_LABELS[prov]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`model-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Current Model
                      <InferredBadge show={inferred.has("modelId")} />
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          { modelId: e.target.value },
                          ["modelId"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName} (${m.pricing.inputPer1M}/$
                          {m.pricing.outputPer1M} per 1M)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Requests / Month
                      <InferredBadge show={inferred.has("requestsPerMonth")} />
                    </label>
                    <input
                      id={`reqs-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      step={1000}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          {
                            requestsPerMonth: Math.max(
                              1,
                              Number(e.target.value) || 1,
                            ),
                          },
                          ["requestsPerMonth"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Avg Input Tokens / Req
                      <InferredBadge show={inferred.has("avgInputTokens")} />
                    </label>
                    <input
                      id={`in-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000}
                      step={50}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          {
                            avgInputTokens: Math.max(
                              1,
                              Number(e.target.value) || 1,
                            ),
                          },
                          ["avgInputTokens"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Avg Output Tokens / Req
                      <InferredBadge show={inferred.has("avgOutputTokens")} />
                    </label>
                    <input
                      id={`out-tok-${line.id}`}
                      type="number"
                      min={0}
                      max={500_000}
                      step={25}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          {
                            avgOutputTokens: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          },
                          ["avgOutputTokens"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Task Type
                      <InferredBadge show={inferred.has("taskType")} />
                    </label>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          {
                            taskType: e.target
                              .value as WorkloadLine["taskType"],
                          },
                          ["taskType"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    >
                      {TASK_TYPE_VALUES.map((t) => (
                        <option key={t} value={t}>
                          {TASK_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Quality Requirement
                      <InferredBadge
                        show={inferred.has("qualityRequirement")}
                      />
                    </label>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          {
                            qualityRequirement: e.target
                              .value as WorkloadLine["qualityRequirement"],
                          },
                          ["qualityRequirement"],
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    >
                      {QUALITY_REQUIREMENT_VALUES.map((q) => (
                        <option key={q} value={q}>
                          {QUALITY_REQUIREMENT_LABELS[q]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="text-xs font-medium text-slate-700"
                      >
                        Repeated Prefix (Caching)
                        <InferredBadge
                          show={inferred.has("repeatedPrefixPct")}
                        />
                      </label>
                      <span className="text-xs font-semibold text-slate-800 tabular-nums">
                        {line.repeatedPrefixPct}%
                      </span>
                    </div>
                    <input
                      id={`prefix-${line.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={line.repeatedPrefixPct}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          { repeatedPrefixPct: Number(e.target.value) },
                          ["repeatedPrefixPct"],
                        )
                      }
                      className="mt-2.5 w-full accent-teal-700"
                    />
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Share of input tokens that are shared system prompt / context.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`batch-${line.id}`}
                        className="text-xs font-medium text-slate-700"
                      >
                        Can Wait 24h (Batch)
                        <InferredBadge show={inferred.has("deferrable24hPct")} />
                      </label>
                      <span className="text-xs font-semibold text-slate-800 tabular-nums">
                        {line.deferrable24hPct}%
                      </span>
                    </div>
                    <input
                      id={`batch-${line.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={line.deferrable24hPct}
                      onChange={(e) =>
                        updateLine(
                          line.id,
                          { deferrable24hPct: Number(e.target.value) },
                          ["deferrable24hPct"],
                        )
                      }
                      className="mt-2.5 w-full accent-teal-700"
                    />
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Share eligible for async 24h Batch or Off-Peak scheduling.
                    </p>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        {formError && (
          <p role="alert" className="text-sm font-medium text-rose-700">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-500">
            Deterministic math only. No AI runs when calculating your bill.
          </p>
          <button
            type="button"
            onClick={handleCalculate}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            {needsRecalc ? "Recalculate Savings" : "Calculate Savings"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {audit && (
        <section
          aria-labelledby="audit-preview-heading"
          className="space-y-4 rounded-xl border border-teal-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="audit-preview-heading"
              className="text-lg font-bold text-slate-900"
            >
              Cost Audit Summary
            </h2>
            {needsRecalc && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                Inputs edited — click Recalculate
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Current Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {formatUsd(audit.currentMonthlySpend)}
              </p>
            </div>
            <div className="rounded-lg border border-teal-200 bg-teal-50 p-4">
              <p className="text-xs font-medium text-teal-800">
                Optimised Monthly Spend
              </p>
              <p className="mt-1 text-2xl font-bold text-teal-900 tabular-nums">
                {formatUsd(audit.selfServeOptimizedMonthlySpend)}
              </p>
              <p className="mt-0.5 text-xs text-teal-800 tabular-nums">
                {formatUsd(audit.finalMonthlySpendWithMeterline)} with Meterline
                (-20%)
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-800">
                Annual Savings
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-900 tabular-nums">
                {formatUsd(audit.totalAnnualSavings)}/yr
              </p>
              <p className="mt-0.5 text-xs text-emerald-800 tabular-nums">
                {Math.round(audit.percentSavedTotal)}% lower bill
              </p>
            </div>
          </div>

          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
            {audit.bucketMessage}
          </p>

          <div className="space-y-2.5">
            {audit.lineResults.map((r) => (
              <div
                key={r.lineId}
                className="rounded-lg border border-slate-200 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {r.lineName}: {r.currentModelName} (
                    {formatUsd(r.currentMonthlyCost)}/mo) →{" "}
                    <span className="text-teal-800">
                      {r.recommendedModelName}
                    </span>{" "}
                    ({formatUsd(r.selfServeOptimizedCost)}/mo)
                  </p>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 tabular-nums">
                    Saves {formatUsd(r.totalMonthlySavingsWithMeterline)}/mo
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {r.oneSentenceReason}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
