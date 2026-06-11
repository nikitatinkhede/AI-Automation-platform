export default function FrameCard({ screen, isActive, onPreview }) {
  return (
    <article
      className={`overflow-hidden rounded-[2rem] border bg-white shadow-[0_18px_45px_rgba(15,23,42,0.08)] transition ${
        isActive ? 'border-sky-300 ring-2 ring-sky-100' : 'border-slate-200'
      }`}
    >
      <div className={`h-44 bg-gradient-to-br ${screen.palette} p-4`}>
        <div className="flex h-full flex-col rounded-[1.5rem] border border-white/70 bg-white/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-slate-950 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-white">
              {screen.type}
            </span>
            <span className="text-xs font-semibold text-slate-600">{screen.id}</span>
          </div>

          <div className="mt-4 grid flex-1 grid-cols-[1.2fr_0.8fr] gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <div className="h-3 w-16 rounded-full bg-slate-200" />
              <div className="mt-3 space-y-2">
                <div className="h-2 rounded-full bg-slate-100" />
                <div className="h-2 w-4/5 rounded-full bg-slate-100" />
                <div className="h-2 w-3/5 rounded-full bg-slate-100" />
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-14 rounded-2xl border border-slate-200 bg-white" />
              <div className="h-16 rounded-2xl border border-slate-200 bg-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{screen.title}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">{screen.description}</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            {screen.status}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {screen.sections.map((section) => (
            <span
              key={section}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
            >
              {section}
            </span>
          ))}
        </div>

        <p className="text-sm leading-6 text-slate-500">{screen.notes}</p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onPreview}
            className="rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Preview
          </button>
        </div>
      </div>
    </article>
  );
}
