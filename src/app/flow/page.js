'use client';

import { useEffect, useState } from 'react';
import DashboardLayout, { DashboardFullWidth } from '../../components/DashboardLayout';
import StepFlow from '../../components/StepFlow';
import { getPipelineSummary } from '../../lib/api';

export default function FlowPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getPipelineSummary().then(setData).catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <DashboardLayout>
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
            <p className="text-sm font-semibold uppercase tracking-[0.34em] text-sky-700">
              Unified flow
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Requirements to QA pipeline
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              This page ties the module screens together so the user understands what comes next
              and how the frontend supports the full story from idea intake to export.
            </p>
          </div>

          {data && (
            <div className="grid gap-4 sm:grid-cols-3">
              <FlowMetric label="Completed" value={String(data.summary.completed)} />
              <FlowMetric label="Remaining" value={String(data.summary.remaining)} />
              <FlowMetric label="Current stage" value={data.summary.currentStage} />
            </div>
          )}
      </section>

      <DashboardFullWidth>
        <div className="space-y-6">
        {error && (
          <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {data ? (
          <StepFlow stages={data.stages} />
        ) : (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
            Loading pipeline summary...
          </div>
        )}
        </div>
      </DashboardFullWidth>
    </DashboardLayout>
  );
}

function FlowMetric({ label, value }) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-lg font-semibold text-slate-900">{value}</p>
    </article>
  );
}
