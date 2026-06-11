'use client';

import { useState } from 'react';
import { saveAs } from 'file-saver';
import DashboardLayout, { DashboardFullWidth } from '../../components/DashboardLayout';
import TestDataTable from '../../components/TestDataTable';
import { generateTestData } from '../../lib/api';

const defaultProjectName = '';
const defaultSummary = '';

export default function TestDataPage() {
  const [data, setData] = useState(null);
  const [exportMessage, setExportMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extractError, setExtractError] = useState('');
  const [extractMessage, setExtractMessage] = useState('');
  const [captchaMessage, setCaptchaMessage] = useState('');
  const [extractSummary, setExtractSummary] = useState(null);
  const [projectName, setProjectName] = useState(defaultProjectName);
  const [summaryInput, setSummaryInput] = useState(defaultSummary);
  const [targetUrl, setTargetUrl] = useState('');
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [loginUrl, setLoginUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [requiresCaptcha, setRequiresCaptcha] = useState(false);
  const [captchaText, setCaptchaText] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);

  const handleAuthToggle = (enabled) => {
    setRequiresAuth(enabled);
    if (!enabled) {
      setLoginUrl('');
      setUsername('');
      setPassword('');
      setRequiresCaptcha(false);
      setCaptchaText('');
      setCaptchaVerified(false);
      setCaptchaMessage('');
    }
  };

  const handleCaptchaToggle = (enabled) => {
    setRequiresCaptcha(enabled);
    setCaptchaText('');
    setCaptchaVerified(false);
    setCaptchaMessage('');
  };

  const handleCaptchaSubmit = () => {
    if (!captchaText.trim()) {
      setCaptchaMessage('Enter the CAPTCHA text before submitting.');
      return;
    }

    setCaptchaVerified(true);
    setCaptchaMessage('CAPTCHA captured and ready for field extraction.');
  };

  const handleExtractFields = () => {
    if (!targetUrl.trim()) {
      setExtractError('Please enter the target URL.');
      setExtractMessage('');
      setExtractSummary(null);
      return;
    }

    if (requiresAuth && (!loginUrl.trim() || !username.trim() || !password.trim())) {
      setExtractError('Please complete the login URL, username/email, and password.');
      setExtractMessage('');
      setExtractSummary(null);
      return;
    }

    if (requiresCaptcha && !captchaVerified) {
      setExtractError('Submit the CAPTCHA text before extracting fields.');
      setExtractMessage('');
      setExtractSummary(null);
      return;
    }

    setExtractError('');
    setExtractMessage('Field extraction setup is ready.');
    setExtractSummary({
      targetUrl,
      authMode: requiresAuth ? 'Authenticated flow' : 'Open access',
      captchaMode: requiresCaptcha ? 'CAPTCHA enabled' : 'No CAPTCHA',
      username: requiresAuth ? username : 'Not required',
    });
  };

  const handleGenerate = async () => {
    if (!summaryInput.trim()) {
      setError('Please enter a requirement or summary before generating.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const sourceSummary = [
        summaryInput,
        targetUrl ? `Target URL: ${targetUrl}` : '',
        requiresAuth ? `Authentication required: ${loginUrl || 'Yes'}` : '',
        requiresAuth && username ? `Username/email: ${username}` : '',
        requiresCaptcha ? `CAPTCHA enabled: ${captchaVerified ? 'Verified' : 'Pending'}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateTestData({
        projectName,
        sourceSummary,
        targetUrl,
        loginUrl,
        username,
        password,
        requiresAuth,
        requiresCaptcha,
        captchaText,
        captchaVerified,
      });
      setData(response);
      setExportMessage('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPrompt = () => {
    setData(null);
    setExportMessage('');
    setLoading(false);
    setError('');
    setExtractError('');
    setExtractMessage('');
    setCaptchaMessage('');
    setExtractSummary(null);
    setProjectName(defaultProjectName);
    setSummaryInput(defaultSummary);
    setTargetUrl('');
    setRequiresAuth(false);
    setLoginUrl('');
    setUsername('');
    setPassword('');
    setRequiresCaptcha(false);
    setCaptchaText('');
    setCaptchaVerified(false);
  };

  const handleExport = (format) => {
    if (!data) {
      setExportMessage('Generate data first before exporting.');
      return;
    }

    if (format === 'CSV') {
      const header = data.columns.join(',');
      const csvRows = data.rows.map((row) =>
        data.columns.map((column) => {
          const key = column.toLowerCase().replace(/\s+/g, '_');
          const value = row[key] ?? '';
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
      );
      const csv = [header, ...csvRows].join('\n');
      saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${projectName.replace(/\s+/g, '_')}-test-data.csv`);
      setExportMessage('CSV export download started.');
      return;
    }

    if (format === 'JSON') {
      const json = JSON.stringify({ summary: data.summary, rows: data.rows }, null, 2);
      saveAs(new Blob([json], { type: 'application/json;charset=utf-8' }), `${projectName.replace(/\s+/g, '_')}-test-data.json`);
      setExportMessage('JSON export download started.');
      return;
    }

    setExportMessage(`Unsupported export format: ${format}`);
  };

  return (
    <DashboardLayout>
      <section className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            Extraction setup
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            Test Data Generator
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            Add the target page details here, reveal authentication inputs only when needed,
            and keep the workflow ready for CAPTCHA-assisted extraction.
          </p>

          <div className="mt-6 space-y-4">
            <input
              value={targetUrl}
              onChange={(event) => setTargetUrl(event.target.value)}
              className="w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
              placeholder="Enter Target URL"
            />

            <label className="block">
              <span className="text-sm font-medium text-slate-800">Project name</span>
              <input
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                className="mt-3 w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                placeholder="Enter project name"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-800">Summary or prompt for test data</span>
              <textarea
                value={summaryInput}
                onChange={(event) => setSummaryInput(event.target.value)}
                className="mt-3 h-36 w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm leading-7 text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                placeholder="Enter requirement summary or test data prompt"
              />
            </label>

            <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={requiresAuth}
                onChange={(event) => handleAuthToggle(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
              />
              Does provided URL require authentication?
            </label>

            {requiresAuth && (
              <div className="space-y-4">
                <input
                  value={loginUrl}
                  onChange={(event) => setLoginUrl(event.target.value)}
                  className="w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                  placeholder="Enter Login URL"
                />
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                  placeholder="Enter Username/Email"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                  placeholder="Enter Password"
                />

                <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={requiresCaptcha}
                    onChange={(event) => handleCaptchaToggle(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                  />
                  Does this URL require CAPTCHA verification during login?
                </label>

                {requiresCaptcha && (
                  <div className="space-y-4">
                    <input
                      value={captchaText}
                      onChange={(event) => {
                        setCaptchaText(event.target.value);
                        setCaptchaVerified(false);
                        setCaptchaMessage('');
                      }}
                      className="w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                      placeholder="Enter captcha text"
                    />
                    <button
                      type="button"
                      onClick={handleCaptchaSubmit}
                      className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Submit Captcha
                    </button>
                    {captchaMessage && (
                      <div className="rounded-[1.25rem] border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700">
                        {captchaMessage}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExtractFields}
                className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Extract Fields
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-2xl bg-sky-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-sky-700"
              >
                {loading ? 'Generating Test Data...' : 'Generate Test Data'}
              </button>
              <button
                type="button"
                onClick={handleResetPrompt}
                className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </div>

          {extractError && (
            <div className="mt-4 rounded-[1.25rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {extractError}
            </div>
          )}

          {extractMessage && extractSummary && (
            <div className="mt-4 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
              <p className="font-semibold">{extractMessage}</p>
              <p className="mt-2">Target: {extractSummary.targetUrl}</p>
              <p className="mt-1">Access mode: {extractSummary.authMode}</p>
              <p className="mt-1">CAPTCHA: {extractSummary.captchaMode}</p>
              <p className="mt-1">Identity: {extractSummary.username}</p>
            </div>
          )}
      </section>

      <DashboardFullWidth>
        <div className="space-y-6">
          {data && (
          <section className="grid gap-4 sm:grid-cols-3">
            <Metric label="Rows" value={String(data.summary.rows)} />
            <Metric label="Format" value={data.summary.format} />
            <Metric label="Coverage" value={data.summary.coverage} />
          </section>
          )}

          {data ? (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                  Live exports
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Download the rows returned by the backend for stakeholder reviews.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleExport('CSV')}
                  className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('JSON')}
                  className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Export JSON
                </button>
              </div>
            </section>

            {exportMessage && (
              <div className="rounded-[1.5rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
                {exportMessage}
              </div>
            )}

            <TestDataTable columns={data.columns} rows={data.rows} />
            <div className="rounded-[1.5rem] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-[0_12px_35px_rgba(15,23,42,0.06)]">
              Stored run: {data.metadata.generation_id} | Tokens: {data.metadata.token_usage.total_tokens}
            </div>
          </>
        ) : (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
            Generate test data from the backend to review export rows.
          </div>
          )}
        </div>
      </DashboardFullWidth>
    </DashboardLayout>
  );
}

function Metric({ label, value }) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-lg font-semibold text-slate-900">{value}</p>
    </article>
  );
}
