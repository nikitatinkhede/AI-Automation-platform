'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getLineageGraph } from '../lib/api';
import { APP_ROUTES } from '../lib/routes';

const baseStages = [
  { id: 'idea', label: 'Product Idea', sub: 'Business prompt, uploaded files, and source context' },
  { id: 'requirements', label: 'Requirements', href: APP_ROUTES.requirements },
  { id: 'mockups', label: 'Mockups', href: APP_ROUTES.mockups },
  { id: 'testcases', label: 'Test Cases', href: APP_ROUTES.testCases },
  { id: 'testdata', label: 'Test Data', href: APP_ROUTES.testData },
];

const baseStageIds = new Set(baseStages.map((stage) => stage.id));

const lineageRouteMap = {
  idea: APP_ROUTES.overview,
  'product-idea': APP_ROUTES.overview,
  requirements: APP_ROUTES.requirements,
  requirement: APP_ROUTES.requirements,
  mockup: APP_ROUTES.mockups,
  mockups: APP_ROUTES.mockups,
  'test-cases': APP_ROUTES.testCases,
  testcases: APP_ROUTES.testCases,
  'test-data': APP_ROUTES.testData,
  testdata: APP_ROUTES.testData,
};

function getLineageRoute(id = '') {
  return lineageRouteMap[String(id).toLowerCase()] || '';
}

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-3.5 w-3.5 fill-none stroke-current stroke-2 transition-transform duration-200 ${
        open ? 'rotate-180' : 'rotate-0'
      }`}
    >
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowConnector() {
  return (
    <div className="flex flex-col items-center py-1" aria-hidden="true">
      <div className="h-5 w-px bg-cyan-500/60" />
      <svg width="10" height="6" viewBox="0 0 10 6" className="text-cyan-500">
        <path d="M5 6L0 0h10z" fill="currentColor" />
      </svg>
    </div>
  );
}

function formatPhase(phase = '') {
  const phaseLabels = {
    idea: 'Product Idea',
    requirements: 'Requirements',
    mockup: 'Mockups',
    mockups: 'Mockups',
    flow: 'Flow',
    testcases: 'Test Cases',
    testdata: 'Test Data',
    pipeline: 'Pipeline',
    exports: 'Exports',
  };

  return phaseLabels[phase] || phase || 'Unassigned';
}

function normalizePhase(phase = '') {
  return phase === 'mockup' ? 'mockups' : phase;
}

function formatNumber(value = 0) {
  return new Intl.NumberFormat('en').format(Number(value || 0));
}

function formatMetadata(metadata = {}) {
  return Object.entries(metadata)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => ({
      label: key.replaceAll('_', ' '),
      value: String(value),
    }));
}

function buildNodeFields(node = {}, projectName = '') {
  const metadataFields = formatMetadata(node.metadata);
  const hasField = (label) => metadataFields.some((field) => field.label === label);

  return [
    { label: 'phase', value: formatPhase(normalizePhase(node.phase)) },
    node.node_type && { label: 'type', value: node.node_type.replaceAll('_', ' ') },
    !hasField('project name') &&
      (node.project_name || node.projectName || projectName) && {
        label: 'project name',
        value: node.project_name || node.projectName || projectName,
      },
    ...metadataFields,
  ].filter(Boolean);
}

export default function LineageDag({ className = '' }) {
  const pathname = usePathname();
  const router = useRouter();
  const [graphCollapsed, setGraphCollapsed] = useState(false);
  const [collapsedStages, setCollapsedStages] = useState({});
  const [showDataOnly, setShowDataOnly] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [lastGraphSignature, setLastGraphSignature] = useState('');
  const [graph, setGraph] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeProjectName, setActiveProjectName] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    const refreshActiveProjectName = () => {
      try {
        const activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
        setActiveProjectName(activeProject.projectName || '');
      } catch {
        setActiveProjectName('');
      }
    };

    refreshActiveProjectName();
    window.addEventListener('storage', refreshActiveProjectName);
    window.addEventListener('active-project-change', refreshActiveProjectName);

    return () => {
      window.removeEventListener('storage', refreshActiveProjectName);
      window.removeEventListener('active-project-change', refreshActiveProjectName);
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadLineageGraph() {
      setLoading(true);
      try {
        let payload = await getLineageGraph(activeProjectName);

        if (activeProjectName && Number(payload?.node_count || 0) === 0) {
          const allProjectPayload = await getLineageGraph('');

          if (Number(allProjectPayload?.node_count || 0) > 0) {
            payload = {
              ...allProjectPayload,
              project_name: activeProjectName,
              fallback_project_name: allProjectPayload.project_name || 'All projects',
            };
          }
        }

        if (!ignore) {
          setGraph(payload);
        }
      } catch (requestError) {
        if (!ignore) {
          setGraph({
            project_name: activeProjectName || null,
            node_count: 0,
            edge_count: 0,
            nodes: [],
            edges: [],
            error: requestError instanceof Error ? requestError.message : 'Backend unavailable',
          });
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }

    }

    loadLineageGraph();

    return () => {
      ignore = true;
    };
  }, [activeProjectName]);

  const currentStageIndex = useMemo(() => {
    const index = baseStages.findIndex((stage) => stage.href === pathname);
    return index === -1 ? 0 : index;
  }, [pathname]);

  const stages = useMemo(() => {
    const lineageNodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
    const nodesByPhase = lineageNodes.reduce((bucket, node) => {
      const phase = normalizePhase(node.phase);
      bucket[phase] = [...(bucket[phase] || []), node];
      return bucket;
    }, {});

    const backendOnlyStages = Object.keys(nodesByPhase)
      .filter((phase) => !baseStageIds.has(phase))
      .sort()
      .map((phase) => ({ id: phase, label: formatPhase(phase) }));

    return [...baseStages, ...backendOnlyStages].map((stage) => {
      const nodes = nodesByPhase[stage.id] || [];
      const requestCount = nodes.reduce((sum, node) => sum + Number(node.metadata?.requests || 0), 0);
      const [firstNode] = nodes;
      const label = nodes.length > 0 ? formatPhase(normalizePhase(firstNode?.phase)) : stage.label;

      return {
        ...stage,
        label,
        nodes,
        requestCount,
        summary:
          nodes.length > 0
            ? `${nodes.length} node${nodes.length === 1 ? '' : 's'}${
                requestCount > 0 ? `, ${requestCount} request${requestCount === 1 ? '' : 's'}` : ''
              }`
            : stage.sub || 'Waiting for generated lineage data',
        apiLabel:
          requestCount > 0
            ? `Backend API: ${formatNumber(requestCount)} request${requestCount === 1 ? '' : 's'}`
            : '',
        hasBackendData: nodes.length > 0,
        isRoot: stage.id === 'idea',
      };
    });
  }, [graph]);

  const graphSignature = useMemo(
    () => stages.map((stage) => `${stage.id}:${stage.nodes.map((node) => node.id).join(',')}`).join('|'),
    [stages]
  );

  const filteredStages = useMemo(() => {
    if (!showDataOnly) {
      return stages;
    }

    const dataStages = stages.filter((stage) => stage.hasBackendData);
    return dataStages.length > 0 ? dataStages : stages;
  }, [showDataOnly, stages]);

  const activeIndex = useMemo(() => {
    const backendIndex = stages.findIndex((stage) => stage.hasBackendData);
    return backendIndex === -1 ? currentStageIndex : Math.max(currentStageIndex, backendIndex);
  }, [currentStageIndex, stages]);

  const visibleSelectedNode = useMemo(() => {
    if (!selectedNode) return null;

    return filteredStages
      .flatMap((stage) => stage.nodes.map((node) => ({ ...node, stageLabel: stage.label })))
      .find((node) => node.id === selectedNode.id);
  }, [filteredStages, selectedNode]);

  const visibleNodeCount = showDataOnly
    ? filteredStages.reduce((sum, stage) => sum + stage.nodes.length, 0)
    : Number(graph?.node_count || stages.reduce((sum, stage) => sum + Math.max(stage.nodes.length, stage.isRoot ? 1 : 0), 0));

  const visibleEdgeCount = showDataOnly
    ? Math.max(filteredStages.length - 1, 0)
    : Number(graph?.edge_count || 0);

  const handleFilterGraph = () => {
    const dataStageCount = stages.filter((stage) => stage.hasBackendData).length;
    const nextHasNewData = lastGraphSignature && lastGraphSignature !== graphSignature;

    setShowDataOnly(true);
    setLastGraphSignature(graphSignature);

    if (dataStageCount === 0) {
      setFilterStatus('No graph data available yet.');
      return;
    }

    if (!lastGraphSignature) {
      setFilterStatus(`Filter applied. Showing ${dataStageCount} data stage${dataStageCount === 1 ? '' : 's'}.`);
      return;
    }

    setFilterStatus(
      nextHasNewData
        ? `Updated. ${dataStageCount} data stage${dataStageCount === 1 ? '' : 's'} found.`
        : `No new data added. Showing ${dataStageCount} data stage${dataStageCount === 1 ? '' : 's'}.`
    );
  };

  const toggleStage = (id) => {
    setCollapsedStages((current) => ({ ...current, [id]: !current[id] }));
  };

  const openLineageRoute = (stageId) => {
    const href = getLineageRoute(stageId);

    if (href) {
      router.push(href);
    }
  };

  return (
    <section
      id="tour-lineage-graph"
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-cyan-900/50 bg-[#06172a] text-slate-100 shadow-[0_20px_55px_rgba(2,6,23,0.18)] ${className}`}
    >
      <div className="flex flex-col gap-3 border-b border-cyan-900/50 bg-[#081d33] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-base font-bold text-white">Lineage Graph</p>
          <p className="mt-0.5 text-xs text-slate-400">End-to-end AI delivery lineage</p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleFilterGraph}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-cyan-700/50 bg-cyan-950/50 px-3 text-[11px] font-bold text-cyan-200 hover:bg-cyan-900/60"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current stroke-2">
              <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
            </svg>
            Filter
          </button>

          <button
            type="button"
            onClick={() => setGraphCollapsed((value) => !value)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-cyan-400 transition-colors hover:bg-cyan-950/40"
            aria-label={graphCollapsed ? 'Expand lineage graph' : 'Collapse lineage graph'}
            title={graphCollapsed ? 'Expand' : 'Collapse'}
          >
            <ChevronIcon open={!graphCollapsed} />
          </button>
        </div>
      </div>

      {!graphCollapsed && (
        <>
          <style>{`
            .lineage-scroll::-webkit-scrollbar,
            .lineage-node-scroll::-webkit-scrollbar,
            .lineage-card-scroll::-webkit-scrollbar { width: 5px; }
            .lineage-scroll::-webkit-scrollbar-track,
            .lineage-node-scroll::-webkit-scrollbar-track,
            .lineage-card-scroll::-webkit-scrollbar-track { background: transparent; }
            .lineage-scroll::-webkit-scrollbar-thumb,
            .lineage-node-scroll::-webkit-scrollbar-thumb,
            .lineage-card-scroll::-webkit-scrollbar-thumb { background: #06b6d4; border-radius: 99px; }
            .lineage-scroll::-webkit-scrollbar-thumb:hover,
            .lineage-node-scroll::-webkit-scrollbar-thumb:hover,
            .lineage-card-scroll::-webkit-scrollbar-thumb:hover { background: #22d3ee; }
          `}</style>
          <div
            className="lineage-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#071a2e]"
            style={{ scrollbarWidth: 'thin', scrollbarColor: '#06b6d4 transparent' }}
          >
            <div className="flex flex-col items-center px-6 py-5">
              <div className="mb-3 flex w-full flex-col items-end text-right">
                <span className="font-mono text-[11px] text-slate-400">
                  /lineage-graph data&nbsp;&nbsp;
                  <span className="font-semibold text-cyan-400">
                    {loading ? '...' : formatNumber(visibleNodeCount)} nodes
                  </span>
                  &nbsp;/&nbsp;
                  <span className="font-semibold text-cyan-400">
                    {loading ? '...' : formatNumber(visibleEdgeCount)} edges
                  </span>
                  {showDataOnly && (
                    <span className="ml-2 rounded-full border border-cyan-700/60 bg-cyan-950/70 px-2 py-0.5 text-cyan-200">
                      Filtered
                    </span>
                  )}
                </span>
                {filterStatus && (
                  <p className="mt-2 text-[11px] font-semibold text-cyan-200">{filterStatus}</p>
                )}
              </div>

              {graph?.error && (
                <div className="mb-4 w-full max-w-lg rounded-xl border border-amber-500/35 bg-amber-950/30 px-4 py-2.5 text-center">
                  <p className="text-[11px] leading-5 text-amber-100">Lineage graph API is unavailable.</p>
                </div>
              )}

              {graph?.fallback_project_name && (
                <div className="mb-4 w-full max-w-lg rounded-xl border border-cyan-600/40 bg-cyan-950/60 px-4 py-2.5 text-center">
                  <p className="text-[11px] leading-5 text-cyan-200">
                    No exact lineage nodes were found for this active project, so all-project lineage data is shown.
                  </p>
                </div>
              )}

              {filteredStages.map((stage, index) => {
                const isOpen = !collapsedStages[stage.id];
                const isActive = index === activeIndex;

                return (
                  <div key={stage.id} className="flex w-full flex-col items-center">
                    {index > 0 && <ArrowConnector />}
                    <div
                      className={`lineage-card-scroll w-full max-w-lg overflow-y-scroll overflow-x-hidden rounded-2xl border bg-gradient-to-br from-[#083344] to-[#0c2a3e] ${
                        isActive ? 'border-cyan-400/70' : 'border-cyan-600/35'
                      }`}
                      style={{
                        maxHeight: stage.nodes.length > 0 ? 300 : 88,
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#06b6d4 transparent',
                        scrollbarGutter: 'stable',
                      }}
                    >
                      <div className="flex w-full items-center justify-between rounded-2xl px-5 py-3 text-left">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => openLineageRoute(stage.id)}
                            className={`w-fit text-left text-[15px] font-bold tracking-tight text-cyan-400 ${
                              getLineageRoute(stage.id) ? 'cursor-pointer hover:underline' : 'cursor-default'
                            }`}
                            title={getLineageRoute(stage.id) ? `Open ${stage.label}` : undefined}
                          >
                            {stage.label}
                          </button>
                          <span className="text-[11px] text-slate-400">{stage.summary}</span>
                          {stage.apiLabel && (
                            <span className="text-[11px] font-semibold text-cyan-400">{stage.apiLabel}</span>
                          )}
                        </div>
                        {stage.nodes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleStage(stage.id)}
                            className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cyan-400 hover:bg-cyan-950/60"
                            aria-label={isOpen ? `Collapse ${stage.label}` : `Expand ${stage.label}`}
                            title={isOpen ? 'Collapse' : 'Expand'}
                          >
                            <ChevronIcon open={isOpen} />
                          </button>
                        )}
                      </div>

                      {stage.nodes.length > 0 && isOpen && (
                        <div
                          className="lineage-node-scroll mx-4 mb-4 flex max-h-52 flex-col gap-2 overflow-y-auto overflow-x-hidden pr-1"
                          style={{
                            scrollbarWidth: 'thin',
                            scrollbarColor: '#06b6d4 transparent',
                            scrollbarGutter: 'stable',
                          }}
                        >
                          {stage.nodes.map((node) => {
                            const fields = buildNodeFields(node, activeProjectName || graph?.project_name || '');

                            return (
                              <div
                                key={node.id}
                                className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                                  visibleSelectedNode?.id === node.id
                                    ? 'border-cyan-300 bg-cyan-950/80 shadow-[0_0_0_1px_rgba(34,211,238,0.35)]'
                                    : 'border-cyan-700/30 bg-[#0a1f30] hover:border-cyan-500/70 hover:bg-cyan-950/50'
                                  }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => openLineageRoute(normalizePhase(node.phase) || stage.id)}
                                  className="mb-2 block w-fit text-left text-[12px] font-bold text-cyan-400 hover:underline"
                                  title={`Open ${stage.label}`}
                                >
                                  {node.label}
                                </button>
                                <div className="flex flex-col gap-1">
                                  {fields.map((field) => (
                                    <div key={`${node.id}-${field.label}`} className="flex items-baseline gap-1.5">
                                      <span className="text-[10px] text-slate-500">{field.label}</span>
                                      <span className="text-[11px] font-medium text-slate-300">{field.value}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {visibleSelectedNode && (
                <div className="mt-4 w-full max-w-lg rounded-2xl border border-cyan-700/45 bg-[#06172a] px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-400">Selected node</p>
                      <p className="mt-1 text-sm font-bold text-white">{visibleSelectedNode.label}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{visibleSelectedNode.stageLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNode(null)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-cyan-950/70 hover:text-cyan-100"
                      aria-label="Clear selected lineage node"
                      title="Clear"
                    >
                      &times;
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {buildNodeFields(visibleSelectedNode, activeProjectName || graph?.project_name || '').map(
                      (field) => (
                        <div
                          key={`${visibleSelectedNode.id}-${field.label}`}
                          className="rounded-lg border border-cyan-900/60 bg-cyan-950/30 px-3 py-2"
                        >
                          <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{field.label}</p>
                          <p className="mt-1 break-words text-[12px] font-semibold text-slate-200">{field.value}</p>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
