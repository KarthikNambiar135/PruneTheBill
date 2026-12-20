import { WorkloadBuilder } from "@/components/WorkloadBuilder";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-6 sm:py-10">
      <nav
        aria-label="Brand"
        className="mb-6 flex items-baseline justify-between border-b border-slate-200/80 pb-3"
      >
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-tight text-slate-900">
            PruneTheBill
          </span>
          <span className="text-xs font-medium text-slate-600">
            by Meterline
          </span>
        </div>
        <span className="text-xs text-slate-600">
          33 models · 7 providers · No login
        </span>
      </nav>

      <header className="mb-6 space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          See where your LLM API bill is leaking.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Compare official rates across OpenAI, Anthropic, Gemini, Mistral,
          DeepSeek, Together, and Groq using deterministic math.
        </p>
      </header>

      <WorkloadBuilder />

      <footer className="mt-10 border-t border-slate-200/80 pt-5 text-xs text-slate-600">
        Pricing verified 2026-12-16 from official vendor docs. Email is never
        required to view or share results.
      </footer>
    </main>
  );
}
