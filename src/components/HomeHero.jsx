export default function HomeHero() {
  return (
    <main className="min-h-screen px-6 py-12 text-slate-900 sm:px-10 lg:px-16">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 rounded-[2rem] border border-slate-900/10 bg-white/70 p-8 shadow-[0_20px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-12">
        <div className="inline-flex w-fit rounded-full border border-cyan-900/15 bg-cyan-700 px-4 py-2 text-sm font-semibold text-white">
          Next.js + Tailwind CSS v4
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="space-y-6">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-800">
              Frontend setup complete
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Your existing frontend folder now runs on Next.js with Tailwind ready to use.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-700 sm:text-lg">
              Start building pages in <code>frontend/src/app</code> and reusable UI in
              <code> frontend/src/components</code>. Tailwind utilities are already loaded
              globally.
            </p>
          </div>

          <div className="grid gap-4 rounded-[1.5rem] bg-slate-950 p-6 text-sm text-slate-100 shadow-xl">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold text-cyan-300">Run locally</p>
              <p className="mt-2 font-mono text-xs text-slate-300">npm run dev</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold text-amber-300">Edit here</p>
              <p className="mt-2 font-mono text-xs text-slate-300">src/app/page.js</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold text-emerald-300">Tailwind entry</p>
              <p className="mt-2 font-mono text-xs text-slate-300">src/app/globals.css</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
