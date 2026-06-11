'use client';

import { useMemo, useState } from 'react';

const allTabs = [
  { key: 'brd', label: 'BRD' },
  { key: 'frd', label: 'FRD' },
  { key: 'brg', label: 'BRG' },
  { key: 'userStories', label: 'User Stories' },
];

const tabLookup = new Map(allTabs.map((tab) => [tab.key, tab]));

export default function RequirementTabs({
  activeTab,
  onChange,
  data,
  tabs = allTabs,
  onDownloadDoc,
  onDownloadPDF,
  onDownloadExcel,
}) {
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const normalizedTabs = useMemo(
    () =>
      tabs.map((tab) => {
        if (typeof tab === 'string') {
          return tabLookup.get(tab) ?? { key: tab, label: tab.toUpperCase() };
        }

        return tab;
      }),
    [tabs]
  );

  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {normalizedTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.key
                  ? 'bg-slate-950 text-white shadow-[0_12px_24px_rgba(15,23,42,0.18)]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:items-end">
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
      </div>

      <div className="mt-6 rounded-[1.5rem] bg-slate-50 p-5">
        {activeTab === 'brd' && data?.brd?.rows && (
          <DataTable
            columns={['Section', 'Details']}
            rows={data.brd.rows.map((item) => [item.section, item.details])}
          />
        )}

        {activeTab === 'frd' && data?.frd?.rows && (
          <DataTable
            columns={['Module', 'Feature', 'Details']}
            rows={data.frd.rows.map((item) => [
              item.module,
              item.feature,
              item.details,
            ])}
          />
        )}

        {activeTab === 'brg' && data?.brg?.rows && (
          <DataTable
            columns={['Goal', 'Measure', 'Owner']}
            rows={data.brg.rows.map((item) => [
              item.goal,
              item.measure,
              item.owner,
            ])}
          />
        )}

        {activeTab === 'userStories' && Array.isArray(data?.userStories) && (
          <DataTable
            columns={['ID', 'Role', 'Action', 'Outcome', 'Priority']}
            rows={data.userStories.map((item) => [
              item.id,
              item.role,
              item.action,
              item.outcome,
              item.priority,
            ])}
          />
        )}
      </div>
    </section>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white">
      <div className="hide-scrollbar overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              {columns.map((column) => (
                <th key={column} className="px-4 py-4">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={`${index}-${cellIndex}`}
                    className="px-4 py-4 text-sm leading-6 text-slate-700"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
