import { WorkloadBuilder } from "@/components/WorkloadBuilder";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
          PruneTheBill by Meterline
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          See where your LLM API bill is leaking — in 60 seconds.
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          Describe your workload or enter traffic numbers directly. We run
          deterministic math across 33 verified models from 7 providers to
          calculate safe model downgrades, prompt caching, batch pricing, and
          routing savings.
        </p>
      </header>

      <WorkloadBuilder />

      <footer className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500">
        No signup required. Pricing verified 2026-12-16 across OpenAI,
        Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, and Groq.
      </footer>
    </main>
  );
}
