'use client';

import { useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import Cases from '../../components/Cases';
import DashboardLayout, { DashboardFullWidth } from '../../components/DashboardLayout';
import { generateTestCases } from '../../lib/api';
import {
  markTestCasesGenerated,
  saveTestCasesDraft,
} from '../../lib/workspaceState';

const defaultProjectName = '';
const defaultSummary =
  '';
const domainCategories = {
  SaaS: ['Productivity', 'Workflow Automation', 'CRM'],
  Finance: ['Retail Banking', 'Payments', 'Insurance'],
  Healthcare: ['Patient Portal', 'Diagnostics', 'Claims'],
  Ecommerce: ['Marketplace', 'Inventory', 'Checkout'],
  Others: ['Education', 'Entertainment', 'Travel'],
};
const promptSources = [
  {
    value: 'User Story',
    label: 'User Story',
    description: 'Description & AC',
    accent: 'bg-sky-100 text-sky-700',
    icon: 'book',
  },
  {
    value: 'Figma Design',
    label: 'Figma Design',
    description: 'Upload Figma Image',
    accent: 'bg-amber-100 text-amber-700',
    icon: 'figma',
  },
  {
    value: 'Business Document - BRD',
    label: 'Business Document',
    description: 'Upload a document file',
    accent: 'bg-emerald-100 text-emerald-700',
    icon: 'document',
  },
  {
    value: 'Functional Requirement - FRD',
    label: 'Functional Requirement',
    description: 'Use the approved FRD',
    accent: 'bg-violet-100 text-violet-700',
    icon: 'document',
  },
];
const outputFormats = ['Azure DevOps Test Plans', 'Jira Test Plans'];

const withOtherOption = (items = []) => (
  items.includes('Others') ? items : [...items, 'Others']
);

export default function TestCasesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [projectName, setProjectName] = useState(defaultProjectName);
  const [summaryInput, setSummaryInput] = useState(defaultSummary);
  const [domainCategory, setDomainCategory] = useState('');
  const [applicationDomain, setApplicationDomain] = useState('');
  const [promptSource, setPromptSource] = useState('');
  const [userStoryDescription, setUserStoryDescription] = useState('');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [outputFormat, setOutputFormat] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isPromptSourceOpen, setIsPromptSourceOpen] = useState(false);

  const availableDomains = withOtherOption(domainCategories[domainCategory] || []);
  const selectedPromptSource =
    promptSources.find((source) => source.value === promptSource) || null;

  const isDocumentUploadSource =
    promptSource === 'Business Document - BRD' ||
    promptSource === 'Functional Requirement - FRD';

  const handleGenerate = async () => {
    const missingFields = [];

    if (!domainCategory) {
      missingFields.push('Application Domain Category');
    }

    if (!applicationDomain) {
      missingFields.push('Application Domain');
    }

    if (!promptSource) {
      missingFields.push('Prompt Input Source');
    }

    if (promptSource === 'User Story') {
      if (!userStoryDescription.trim()) {
        missingFields.push('User Story Description');
      }

      if (!acceptanceCriteria.trim()) {
        missingFields.push('Acceptance Criteria');
      }

      if (!outputFormat) {
        missingFields.push('Prompt Output Format');
      }
    } else if (promptSource === 'Figma Design' || isDocumentUploadSource) {
      if (!uploadedFileName) {
        missingFields.push(
          promptSource === 'Figma Design' ? 'Figma Image' : 'Upload File'
        );
      }

      if (!outputFormat) {
        missingFields.push('Prompt Output Format');
      }
    } else if (!summaryInput.trim()) {
      missingFields.push('QA Summary');
    }

    if (missingFields.length > 0) {
      setError(`Please complete: ${missingFields.join(', ')}.`);
      setNotice('');
      return;
    }

    setLoading(true);
    setError('');
    setNotice('');
    try {
      const sourceSummary = [
        `Application Domain Category: ${domainCategory}`,
        `Application Domain: ${applicationDomain}`,
        `Prompt Input Source: ${promptSource}`,
        userStoryDescription ? `User Story Description: ${userStoryDescription}` : '',
        acceptanceCriteria ? `Acceptance Criteria: ${acceptanceCriteria}` : '',
        uploadedFileName
          ? promptSource === 'Figma Design'
            ? `Figma Image: ${uploadedFileName}`
            : `Uploaded File: ${uploadedFileName}`
          : '',
        outputFormat ? `Prompt Output Format: ${outputFormat}` : '',
        summaryInput,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateTestCases({
        projectName,
        sourceSummary,
        domainCategory,
        applicationDomain,
        promptSource,
        userStoryDescription,
        acceptanceCriteria,
        outputFormat,
      });
      setData(response);
      setActiveFilter('All');
      markTestCasesGenerated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    const sourceSummary = [
      `Application Domain Category: ${domainCategory}`,
      `Application Domain: ${applicationDomain}`,
      `Prompt Input Source: ${promptSource}`,
      userStoryDescription ? `User Story Description: ${userStoryDescription}` : '',
      acceptanceCriteria ? `Acceptance Criteria: ${acceptanceCriteria}` : '',
      uploadedFileName
        ? promptSource === 'Figma Design'
          ? `Figma Image: ${uploadedFileName}`
          : `Uploaded File: ${uploadedFileName}`
        : '',
      outputFormat ? `Prompt Output Format: ${outputFormat}` : '',
      summaryInput,
    ]
      .filter(Boolean)
      .join('\n');

    saveTestCasesDraft({
      projectName,
      summaryInput: sourceSummary,
      domainCategory,
      applicationDomain,
      promptSource,
      outputFormat,
    });
    setNotice('Draft saved successfully.');

    setTimeout(() => {
      setNotice('');
    }, 3000);
  };

  const handleResetPrompt = () => {
    setProjectName(defaultProjectName);
    setSummaryInput(defaultSummary);
    setDomainCategory('');
    setApplicationDomain('');
    setPromptSource('');
    setUserStoryDescription('');
    setAcceptanceCriteria('');
    setOutputFormat('');
    setUploadedFileName('');
    setData(null);
    setError('');
    setNotice('Form reset successfully.');
    setActiveFilter('All');
    setIsDownloadOpen(false);
    setIsPromptSourceOpen(false);

    setTimeout(() => {
      setNotice('');
    }, 3000);
  };

  const handleDownloadPDF = () => {
    if (!filteredCases.length) return;

    const doc = new jsPDF();
    const content = filteredCases
      .map(
        (item, index) =>
          `${index + 1}. ${item.title}\nType: ${item.type}\nPriority: ${
            item.priority
          }\nModule: ${item.module}\nSteps: ${item.steps}\nExpected: ${
            item.expected
          }`
      )
      .join('\n\n');

    doc.setFontSize(14);
    doc.text('Test Cases', 10, 12);
    doc.setFontSize(9);
    doc.text(doc.splitTextToSize(content, 180), 10, 22);
    doc.save('test-cases.pdf');
  };

  const handleDownloadExcel = () => {
    if (!filteredCases.length) return;

    const worksheet = XLSX.utils.json_to_sheet(filteredCases);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'TestCases');

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });

    saveAs(
      new Blob([excelBuffer], { type: 'application/octet-stream' }),
      'test-cases.xlsx'
    );
  };

  const handleDownloadDoc = () => {
    if (!filteredCases.length) return;

    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Test Cases</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
      h1 { margin-bottom: 16px; }
      .case { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; margin-bottom: 12px; }
      .meta { color: #475569; margin: 8px 0; }
      p { line-height: 1.6; }
    </style>
  </head>
  <body>
    <h1>Test Cases</h1>
    ${filteredCases
      .map(
        (item) => `<div class="case">
          <strong>${item.title}</strong>
          <p class="meta">Type: ${item.type} | Priority: ${item.priority} | Module: ${item.module}</p>
          <p><strong>Steps:</strong> ${item.steps}</p>
          <p><strong>Expected:</strong> ${item.expected}</p>
        </div>`
      )
      .join('')}
  </body>
</html>`;

    saveAs(
      new Blob([html], { type: 'application/msword;charset=utf-8' }),
      'test-cases.doc'
    );
  };

  const filteredCases = useMemo(() => {
    if (!data) {
      return [];
    }

    if (activeFilter === 'All') {
      return data.cases;
    }

    return data.cases.filter((item) => item.type === activeFilter);
  }, [activeFilter, data]);

  return (
    <DashboardLayout>
      <section className="w-full rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
            TestCases Generator
          </h2>
          <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-slate-50 px-6 py-6">
            <div className="flex flex-wrap items-end gap-2 text-slate-900">
              <p className="pb-1 text-base text-slate-500">
                To generated Functional Test Cases from User Story/Figma
                Design/Business Document-FRD
              </p>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="px-2 text-sm font-medium text-slate-800">
                  Application Domain Category
                </span>
                <div className="relative mt-2">
                  <select
                    value={domainCategory}
                    onChange={(event) => {
                      const nextCategory = event.target.value;
                      setDomainCategory(nextCategory);
                      setApplicationDomain('');
                    }}
                    className={`w-full appearance-none rounded-[1.25rem] border border-slate-300 bg-white px-4 py-4 pr-12 text-sm outline-none transition focus:border-slate-500 ${
                      domainCategory ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    <option value="" disabled>
                      Search or select category
                    </option>
                    {Object.keys(domainCategories).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-500 stroke-[1.8]"
                  >
                    <path
                      d="M7 10l5 5 5-5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </label>

              <label className="block">
                <span className="px-2 text-sm font-medium text-slate-800">
                  Application Domain
                </span>
                <div className="relative mt-2">
                  <select
                    value={applicationDomain}
                    onChange={(event) => setApplicationDomain(event.target.value)}
                    disabled={!domainCategory}
                    className={`w-full appearance-none rounded-[1.25rem] border border-slate-300 bg-white px-4 py-4 pr-12 text-sm outline-none transition focus:border-slate-500 disabled:cursor-not-allowed disabled:bg-slate-50 ${
                      applicationDomain ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    <option value="" disabled>
                      Select a category first
                    </option>
                    {availableDomains.map((domain) => (
                      <option key={domain} value={domain}>
                        {domain}
                      </option>
                    ))}
                  </select>
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-500 stroke-[1.8]"
                  >
                    <path
                      d="M7 10l5 5 5-5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </label>
            </div>

            <label className="mt-5 block">
              <span className="px-2 text-sm font-medium text-slate-800">
                Prompt Input Source
              </span>
              <div className="relative mt-2 rounded-[1.75rem] border border-sky-100 bg-white px-5 py-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)]">
                <button
                  type="button"
                  onClick={() => setIsPromptSourceOpen((current) => !current)}
                  className={`flex w-full items-center gap-4 bg-transparent pr-12 text-left outline-none hover:bg-transparent ${
                    selectedPromptSource ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {selectedPromptSource ? (
                    <>
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${selectedPromptSource.accent}`}
                      >
                        <PromptSourceIcon type={selectedPromptSource.icon} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[1.05rem] font-semibold leading-6 text-slate-900">
                          {selectedPromptSource.label}
                        </span>
                        <span className="block text-sm leading-5 text-slate-500">
                          {selectedPromptSource.description}
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                        <SparkleIcon />
                      </span>
                      <span className="text-sm">Select prompt type</span>
                    </>
                  )}
                </button>
                <svg
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-500 stroke-[1.8]"
                >
                  <path
                    d="M7 10l5 5 5-5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {selectedPromptSource && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setPromptSource('');
                      setUserStoryDescription('');
                      setAcceptanceCriteria('');
                      setOutputFormat('');
                      setUploadedFileName('');
                      setIsPromptSourceOpen(false);
                    }}
                    className="absolute right-12 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Clear prompt source"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5 fill-none stroke-current stroke-[2]"
                    >
                      <path
                        d="M6 6l12 12M18 6L6 18"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )}
                {isPromptSourceOpen && (
                  <div className="absolute left-0 right-0 top-[calc(100%+0.75rem)] z-10 rounded-[1.5rem] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.16)]">
                    <div className="flex items-center gap-3 px-2 pb-3 text-slate-400">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100">
                        <SparkleIcon />
                      </span>
                      <span className="text-sm font-medium">
                        Select Prompt Type
                      </span>
                    </div>
                    <div className="space-y-1">
                      {promptSources.map((source) => (
                        <button
                          key={source.value}
                          type="button"
                          onClick={() => {
                            setPromptSource(source.value);
                            setUserStoryDescription('');
                            setAcceptanceCriteria('');
                            setOutputFormat('');
                            setUploadedFileName('');
                            setIsPromptSourceOpen(false);
                          }}
                          className="flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50"
                        >
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${source.accent}`}
                          >
                            <PromptSourceIcon type={source.icon} />
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-slate-900">
                              {source.label}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {source.description}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </label>

            {promptSource === 'User Story' && (
              <div className="mt-5 space-y-4">
                <label className="block rounded-[1.5rem] border border-slate-300 bg-white px-4 py-4">
                  <span className="px-1 text-sm font-medium text-slate-700">
                    User Story Description*
                  </span>
                  <textarea
                    value={userStoryDescription}
                    onChange={(event) => setUserStoryDescription(event.target.value)}
                    className="mt-3 h-28 w-full resize-none bg-transparent px-1 text-sm leading-7 text-slate-700 outline-none"
                    placeholder=""
                  />
                </label>

                <label className="block rounded-[1.5rem] border border-slate-300 bg-white px-4 py-4">
                  <span className="px-1 text-sm font-medium text-slate-700">
                    Acceptance Criteria*
                  </span>
                  <textarea
                    value={acceptanceCriteria}
                    onChange={(event) => setAcceptanceCriteria(event.target.value)}
                    className="mt-3 h-28 w-full resize-none bg-transparent px-1 text-sm leading-7 text-slate-700 outline-none"
                    placeholder=""
                  />
                </label>

                <label className="block">
                  <span className="px-2 text-sm font-medium text-slate-700">
                    Prompt Output Format
                  </span>
                  <div className="relative mt-2">
                    <select
                      value={outputFormat}
                      onChange={(event) => setOutputFormat(event.target.value)}
                      className={`w-full appearance-none rounded-[1.25rem] border border-slate-300 bg-white px-4 py-4 pr-12 text-sm outline-none transition focus:border-slate-500 ${
                        outputFormat ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      <option value="" disabled>
                        Select Output Target
                      </option>
                      {outputFormats.map((format) => (
                        <option key={format} value={format}>
                          {format}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 24 24"
                      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-500 stroke-[1.8]"
                    >
                      <path
                        d="M7 10l5 5 5-5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </label>
              </div>
            )}

            {(promptSource === 'Figma Design' || isDocumentUploadSource) && (
              <div className="mt-5 space-y-4">
                <div>
                  <input
                    id="file-upload"
                    type="file"
                    accept={isDocumentUploadSource ? '.pdf,.doc,.docx,.txt' : 'image/*'}
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      setUploadedFileName(file?.name || '');
                    }}
                  />
                  <label
                    htmlFor="file-upload"
                    className="inline-flex cursor-pointer items-center rounded-xl bg-sky-700 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-sky-800"
                  >
                    {isDocumentUploadSource ? 'Upload File' : 'Upload Figma Image'}
                  </label>
                  {uploadedFileName && (
                    <p className="mt-2 text-sm text-slate-600">
                      Selected file: {uploadedFileName}
                    </p>
                  )}
                </div>

                <label className="block">
                  <span className="px-2 text-sm font-medium text-slate-700">
                    Prompt Output Format
                  </span>
                  <div className="relative mt-2">
                    <select
                      value={outputFormat}
                      onChange={(event) => setOutputFormat(event.target.value)}
                      className={`w-full appearance-none rounded-[1.25rem] border border-slate-300 bg-white px-4 py-4 pr-12 text-sm outline-none transition focus:border-slate-500 ${
                        outputFormat ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      <option value="" disabled>
                        Select Output Target
                      </option>
                      {outputFormats.map((format) => (
                        <option key={format} value={format}>
                          {format}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 24 24"
                      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-500 stroke-[1.8]"
                    >
                      <path
                        d="M7 10l5 5 5-5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </label>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                {loading
                  ? 'Generating Test Cases...'
                  : 'Generate Test Cases'}
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={handleResetPrompt}
                className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                {promptSource === 'User Story' || promptSource === 'Figma Design'
                  ? 'Reset'
                  : 'Reset Prompt'}
              </button>
            </div>
            {notice && (
              <div className="mt-4 rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {notice}
              </div>
            )}
            {error && (
              <div className="mt-4 rounded-[1.25rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}
          </div>
      </section>

      <DashboardFullWidth>
        <div className="w-full overflow-x-hidden">
        {data ? (
          <>
            <Cases
              cases={filteredCases}
              variant={promptSource === 'Figma Design' ? 'azure' : 'default'}
              onDownloadDoc={handleDownloadDoc}
              onDownloadPDF={handleDownloadPDF}
              onDownloadExcel={handleDownloadExcel}
            />
          </>
        ) : (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
            Generate test cases from the backend to review QA coverage.
          </div>
        )}
        </div>
      </DashboardFullWidth>
    </DashboardLayout>
  );
}

function PromptSourceIcon({ type }) {
  if (type === 'figma') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
        <path d="M10 2a4 4 0 100 8h4a4 4 0 100-8h-4zm0 10a4 4 0 100 8 4 4 0 000-8zm0-5h-2a4 4 0 000 8h2V7zm4 0h-4v8h4a4 4 0 000-8z" />
      </svg>
    );
  }

  if (type === 'document') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
        <path d="M7 3h7l4 4v14H7z" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 12h4M10 16h4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M5 6.5A2.5 2.5 0 017.5 4h9A2.5 2.5 0 0119 6.5v11A2.5 2.5 0 0116.5 20h-9A2.5 2.5 0 015 17.5z" strokeLinecap="round" />
      <path d="M12 4v16M5.5 8.5H12M12 8.5h6.5" strokeLinecap="round" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15zM5 14l.6 1.6L7 16l-1.4.4L5 18l-.6-1.6L3 16l1.4-.4L5 14z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
