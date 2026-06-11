"use client";

import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { useSearchParams } from "next/navigation";
import DashboardLayout, { DashboardFullWidth } from "../../components/DashboardLayout";
import RequirementTabs from "../../components/requirment";
import SourcePicker from "../../components/SourcePicker";
import { generateRequirements } from "../../lib/api";
import {
  getWorkspaceState,
  markRequirementsGenerated,
  saveRequirementsDraft,
} from "../../lib/workspaceState";

const requirementTypes = ["FRD", "BRD", "BOTH"];

export default function RequirementsPage() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState("frd");
  const [prompt, setPrompt] = useState("");
  const [projectName, setProjectName] = useState("");
  const [selectedSources, setSelectedSources] = useState([]);
  const [selectedType, setSelectedType] = useState("FRD");
  const [isGenerateMenuOpen, setIsGenerateMenuOpen] = useState(false);
  const [availableTabs, setAvailableTabs] = useState([]);
  const [sourceResetSignal, setSourceResetSignal] = useState(0);

  useEffect(() => {
    const workspaceState = getWorkspaceState();
    const latestDraft = workspaceState.requirements?.drafts?.[0];
    const incomingProjectName = searchParams.get("projectName");

    if (incomingProjectName) {
      setProjectName(incomingProjectName);
      setPrompt("");
      setSelectedType("FRD");
      setSelectedSources([]);
      setIsGenerateMenuOpen(false);
      setData(null);
      setError("");
      setNotice("");
      setAvailableTabs([]);
      setActiveTab("frd");
      setSourceResetSignal((current) => current + 1);
      return;
    }

    if (!latestDraft) {
      return;
    }

    setProjectName(latestDraft.projectName || "");
    setPrompt(latestDraft.prompt || "");
    setSelectedType(
      latestDraft.selectedTypes?.length === 2
        ? "BOTH"
        : latestDraft.selectedTypes?.[0] || "FRD"
    );
  }, [searchParams]);

  const handleDownloadPDF = () => {
    if (!data) return;

    const doc = new jsPDF();
    let y = 10;

    doc.setFontSize(14);
    doc.text("Requirements Document", 10, y);
    y += 10;

    const content = JSON.stringify(data[activeTab] ?? data, null, 2);
    const lines = doc.splitTextToSize(content, 180);

    doc.setFontSize(8);
    doc.text(lines, 10, y);
    doc.save(`${activeTab}-requirements.pdf`);
  };

  const handleDownloadExcel = () => {
    if (!data || !activeTab || !data[activeTab]) return;

    const worksheetSource = Array.isArray(data[activeTab])
      ? data[activeTab]
      : data[activeTab]?.rows || [];

    const worksheet = XLSX.utils.json_to_sheet(worksheetSource);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeTab.toUpperCase());

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type: "application/octet-stream",
    });

    saveAs(blob, `${activeTab}-requirements.xlsx`);
  };

  const handleDownloadDoc = () => {
    if (!data || !activeTab || !data[activeTab]) return;

    const section = data[activeTab];
    const rows = Array.isArray(section) ? section : section?.rows || [];
    const headers =
      rows.length > 0 ? Object.keys(rows[0]) : ["No data available"];
    const bodyRows =
      rows.length > 0
        ? rows
            .map(
              (row) =>
                `<tr>${headers
                  .map((header) => `<td>${String(row[header] ?? "")}</td>`)
                  .join("")}</tr>`
            )
            .join("")
        : `<tr><td>No data available</td></tr>`;

    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${activeTab.toUpperCase()} Requirements</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
      h1 { margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; vertical-align: top; }
      th { background: #f8fafc; }
    </style>
  </head>
  <body>
    <h1>${activeTab.toUpperCase()} Requirements</h1>
    <table>
      <thead>
        <tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr>
      </thead>
      <tbody>
        ${bodyRows}
      </tbody>
    </table>
  </body>
</html>`;

    const blob = new Blob([html], {
      type: "application/msword;charset=utf-8",
    });

    saveAs(blob, `${activeTab}-requirements.doc`);
  };

  const handleGenerate = async (type = selectedType) => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const generatedTypes = type === "BOTH" ? ["FRD", "BRD"] : [type];
      const result = await generateRequirements({
        projectName,
        idea: prompt,
        selectedSources,
        documentTypes: generatedTypes,
      });

      const tabs = generatedTypes.map((documentType) =>
        documentType.toLowerCase()
      );

      setData(result);
      setAvailableTabs(tabs);
      setActiveTab(tabs[0] || "frd");

      markRequirementsGenerated({
        projectName,
        prompt,
        selectedTypes: generatedTypes,
        data: result,
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    saveRequirementsDraft({
      projectName,
      prompt,
      selectedTypes: selectedType === "BOTH" ? ["FRD", "BRD"] : [selectedType],
      selectedSources,
    });
    setNotice("Draft saved successfully.");

    setTimeout(() => {
      setNotice("");
    }, 3000);
  };

  const handleResetPrompt = () => {
    setProjectName("");
    setPrompt("");
    setSelectedType("FRD");
    setSelectedSources([]);
    setIsGenerateMenuOpen(false);
    setData(null);
    setError("");
    setNotice("Form reset successfully.");
    setAvailableTabs([]);
    setActiveTab("frd");
    setSourceResetSignal((current) => current + 1);

    setTimeout(() => {
      setNotice("");
    }, 3000);
  };

  const handleRemoveSelectedSource = (sourceIndex) => {
    setSelectedSources((current) =>
      current.filter((_, index) => index !== sourceIndex)
    );
  };

  return (
    <DashboardLayout>
      <section className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            FRD & BRD Generator
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            Enter your product idea, choose the requirement types, and generate
            structured requirement data in table format.
          </p>

          

          <label className="mt-6 block">
            <span className="text-sm font-medium text-slate-800">
              Enter Free Text Prompt
            </span>
            <div className="mt-3 relative">
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                className="h-44 w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 p-4 text-sm leading-7 text-slate-700 outline-none transition focus:border-slate-500 focus:bg-white"
                placeholder="Enter Free Text Prompt"
              />
            </div>
          </label>

          <div className="mt-5">
            <SourcePicker
              onSelectionChange={setSelectedSources}
              resetSignal={sourceResetSignal}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsGenerateMenuOpen((current) => !current)}
                className="flex items-center gap-2 rounded-2xl bg-slate-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                {loading
                  ? "Generating requirements..."
                  : "Generate Documents"}
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-none stroke-current stroke-[1.8]"
                >
                  <path
                    d="M7 9l5 5 5-5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {isGenerateMenuOpen && (
                <div className="absolute left-0 top-14 z-10 w-48 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  {requirementTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setSelectedType(type);
                        setIsGenerateMenuOpen(false);
                        handleGenerate(type);
                      }}
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      Generate {type}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="rounded-2xl border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Save Draft
            </button>

            <button
              type="button"
              onClick={handleResetPrompt}
              className="rounded-2xl border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Reset Prompt
            </button>
          </div>

          {notice && (
            <div className="mt-5 rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-[1.25rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
      </section>

      <DashboardFullWidth>
        {data && availableTabs.length > 0 && (
          <RequirementTabs
            activeTab={activeTab}
            onChange={setActiveTab}
            data={data}
            tabs={availableTabs}
            onDownloadDoc={handleDownloadDoc}
            onDownloadPDF={handleDownloadPDF}
            onDownloadExcel={handleDownloadExcel}
          />
        )}
      </DashboardFullWidth>
    </DashboardLayout>
  );
}
