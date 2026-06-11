'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getWorkspaceState, skipFlowStage, unskipFlowStage } from '../lib/workspaceState';
import { APP_ROUTES } from '../lib/routes';

const routeMap = {
  requirements: APP_ROUTES.requirements,
  wireframes: APP_ROUTES.mockups,
  'ui-mockups': APP_ROUTES.mockups,
  testcases: APP_ROUTES.testCases,
  testdata: APP_ROUTES.testData,
  export: APP_ROUTES.testData,
};

export default function StepFlow({ stages }) {
  const [skippedStages, setSkippedStages] = useState([]);

  useEffect(() => {
    setSkippedStages(getWorkspaceState().flow?.skippedStages || []);
  }, []);

  const toggleSkip = (stageId) => {
    const isSkipped = skippedStages.includes(stageId);
    const nextState = isSkipped ? unskipFlowStage(stageId) : skipFlowStage(stageId);
    setSkippedStages(nextState.flow?.skippedStages || []);
  };

  return (
    <div className="grid gap-4">
      {stages.map((stage, index) => {
        const isSkipped = skippedStages.includes(stage.id);
        const displayedStatus = isSkipped ? 'skipped' : stage.status;

        return (
          <article
            key={stage.id}
            className={`relative overflow-hidden rounded-[2rem] border bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.08)] ${
              displayedStatus === 'current'
                ? 'border-sky-300 ring-2 ring-sky-100'
                : 'border-slate-200'
            }`}
          >
            {index < stages.length - 1 && (
              <div className="absolute left-9 top-20 hidden h-10 w-px bg-slate-200 md:block" />
            )}

            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold ${
                  displayedStatus === 'complete'
                    ? 'bg-emerald-100 text-emerald-700'
                    : displayedStatus === 'current'
                      ? 'bg-sky-100 text-sky-700'
                      : displayedStatus === 'skipped'
                        ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {String(index + 1).padStart(2, '0')}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                      {stage.owner}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{stage.title}</h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                    {displayedStatus}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">{stage.detail}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-700">Output: {stage.output}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSkip(stage.id)}
                      className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      {isSkipped ? 'Undo skip' : 'Skip'}
                    </button>
                    <Link
                      href={routeMap[stage.id] || '/'}
                      className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Open stage
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
