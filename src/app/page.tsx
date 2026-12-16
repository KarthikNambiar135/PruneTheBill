export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
          PruneTheBill by Meterline
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Audit your monthly LLM bill in seconds.
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          Deterministic cost modeling across 7 providers — covering model
          downgrades, prompt caching, batch pricing, and traffic routing.
        </p>
      </header>
    </main>
  );
}
