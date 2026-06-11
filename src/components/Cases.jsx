import { useState } from 'react';

export default function Cases({
  cases,
  variant = 'default',
  onDownloadDoc,
  onDownloadPDF,
  onDownloadExcel,
}) {
  if (variant === 'azure') {
    return (
      <AzureCases
        cases={cases}
        onDownloadDoc={onDownloadDoc}
        onDownloadPDF={onDownloadPDF}
        onDownloadExcel={onDownloadExcel}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
      <div className="hide-scrollbar overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              <th className="px-5 py-4">ID</th>
              <th className="px-5 py-4">Type</th>
              <th className="px-5 py-4">Module</th>
              <th className="px-5 py-4">Scenario</th>
              <th className="px-5 py-4">Priority</th>
              <th className="px-5 py-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.map((item) => (
              <tr key={item.id} className="align-top">
                <td className="px-5 py-4 text-sm font-semibold text-slate-900">{item.id}</td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {item.type}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">{item.module}</td>
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-slate-800">{item.scenario}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{item.expected}</p>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.priority === 'High'
                        ? 'bg-rose-100 text-rose-700'
                        : item.priority === 'Medium'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {item.priority}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm font-medium text-slate-600">{item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AzureCases({ cases, onDownloadDoc, onDownloadPDF, onDownloadExcel }) {
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-end border-b border-slate-200 px-5 py-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsDownloadOpen((current) => !current)}
            className="inline-flex min-w-[150px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
          >
            Download
            <svg
              viewBox="0 0 24 24"
              className={`h-4 w-4 fill-none stroke-current stroke-[1.8] transition ${
                isDownloadOpen ? 'rotate-180' : ''
              }`}
            >
              <path
                d="M7 10l5 5 5-5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {isDownloadOpen && (
            <div className="absolute right-0 top-14 z-10 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_45px_rgba(15,23,42,0.18)]">
              <button
                type="button"
                onClick={() => {
                  setIsDownloadOpen(false);
                  onDownloadDoc?.();
                }}
                className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Download DOC
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDownloadOpen(false);
                  onDownloadPDF?.();
                }}
                className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDownloadOpen(false);
                  onDownloadExcel?.();
                }}
                className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Download Excel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="hide-scrollbar max-h-[32rem] overflow-auto">
        <table className="min-w-[1080px] text-left">
          <thead className="sticky top-0 z-[1] bg-slate-900 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
            <tr>
              <th className="px-4 py-4">TC ID</th>
              <th className="px-4 py-4">Work Item</th>
              <th className="px-4 py-4">Title</th>
              <th className="px-4 py-4">Test Step</th>
              <th className="px-4 py-4">Step Action</th>
              <th className="px-4 py-4">Step Expected</th>
              <th className="px-4 py-4">Area Path</th>
              <th className="px-4 py-4">State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm text-slate-600">
            {cases.map((item, index) => {
              const steps = buildAzureSteps(item);

              return steps.map((step, stepIndex) => (
                <tr
                  key={`${item.id}-${step.step}`}
                  className={stepIndex % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                >
                  <td className="px-4 py-4 font-medium text-slate-800">
                    {stepIndex === 0 ? item.id.replace('TC-', 'TC_') : ''}
                  </td>
                  <td className="px-4 py-4">{stepIndex === 0 ? 'Test Case' : ''}</td>
                  <td className="max-w-[220px] px-4 py-4 text-slate-800">
                    {stepIndex === 0 ? truncate(item.scenario, 28) : ''}
                  </td>
                  <td className="px-4 py-4 text-center">{step.step}</td>
                  <td className="max-w-[220px] px-4 py-4">{step.action}</td>
                  <td className="max-w-[220px] px-4 py-4">{step.expected}</td>
                  <td className="px-4 py-4">{stepIndex === 0 ? `${item.module}\\...` : ''}</td>
                  <td className="px-4 py-4">{stepIndex === 0 ? item.status : ''}</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function buildAzureSteps(item) {
  return [
    {
      step: 1,
      action: truncate(item.scenario, 24),
      expected: truncate(item.expected, 26),
    },
    {
      step: 2,
      action: `Verify ${item.module.toLowerCase()} response`,
      expected: truncate(item.expected, 26),
    },
  ];
}

function truncate(value, maxLength) {
  if (!value || value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}
