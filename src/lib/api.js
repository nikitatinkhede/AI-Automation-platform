const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

function normalizeTokenUsage(usage = {}) {
  const inputTokens = Number(usage.input_tokens ?? usage.prompt_tokens ?? 0);
  const outputTokens = Number(usage.output_tokens ?? usage.completion_tokens ?? 0);
  const totalTokens = Number(usage.total_tokens ?? inputTokens + outputTokens);

  return {
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    prompt_tokens: inputTokens,
    completion_tokens: outputTokens,
    total_tokens: totalTokens,
  };
}

function normalizeMetadata(metadata = {}) {
  return {
    generation_id: metadata.generation_id || '',
    project_id: metadata.project_id || '',
    provider: metadata.provider || '',
    model: metadata.model || '',
    prompt_version: metadata.prompt_version || '',
    created_at: metadata.created_at || '',
    token_usage: normalizeTokenUsage(metadata.token_usage),
  };
}

async function parseApiError(response) {
  try {
    const payload = await response.json();
    const detail = payload?.detail || payload?.message;

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') return item.msg || item.message || JSON.stringify(item);
          return String(item);
        })
        .join(', ');
    }

    if (detail && typeof detail === 'object') {
      return detail.msg || detail.message || JSON.stringify(detail);
    }

    return detail || `Request failed with status ${response.status}`;
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: options.method ? undefined : 'no-store',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }

  return response.json();
}

function sanitizeSources(sources = []) {
  return (Array.isArray(sources) ? sources : []).map((source, index) => ({
    name: source.name || source.path || `Source ${index + 1}`,
    path: source.path || source.name || `Source ${index + 1}`,
    type: source.type || source.sourceKind || 'Source',
    size: source.size || null,
    mimeType: source.mimeType || 'unknown',
    sourceKind: source.sourceKind || source.type || 'Source',
    content: source.content || '',
  }));
}

function mapRequirementResponse(response) {
  const artifact = response?.artifact || {};
  const metadata = normalizeMetadata(response?.metadata);

  return {
    summary: {
      productName: artifact.summary || 'Requirement output',
      generatedAt: metadata.created_at || new Date().toISOString(),
      inputMode: 'Prompt + selected sources',
      confidence: response?.module || metadata.provider ? `Provider: ${metadata.provider || response.module}` : 'Generated',
    },
    brd: {
      rows: (artifact.business_requirements || []).map((item, index) => ({
        section: `Business Requirement ${index + 1}`,
        details: item,
      })),
    },
    frd: {
      rows: [
        ...(artifact.functional_requirements || []).map((item, index) => ({
          module: 'Functional Requirements',
          feature: `Functional Requirement ${index + 1}`,
          details: item,
        })),
        ...(artifact.non_functional_requirements || []).map((item, index) => ({
          module: 'Non-Functional Requirements',
          feature: `Non-Functional Requirement ${index + 1}`,
          details: item,
        })),
      ],
    },
    brg: {
      rows: (artifact.assumptions || []).map((item, index) => ({
        goal: `Assumption ${index + 1}`,
        measure: item,
        owner: 'Product team',
      })),
    },
    userStories: (artifact.user_stories || []).map((story, index) => ({
      id: `US-${String(index + 1).padStart(2, '0')}`,
      role: story.title || `User Story ${index + 1}`,
      action: story.description || '',
      outcome: (story.acceptance_criteria || []).join(' | '),
      priority: 'High',
    })),
    assumptions: artifact.assumptions || [],
    metadata,
    artifact,
    module: response?.module,
  };
}

function mapMockupResponse(response, mode = 'wireframe') {
  const artifact = response?.artifact || {};
  const normalizedMode = mode === 'mockup' ? 'Mockup' : 'Wireframe';
  const screens = (artifact.screens || []).map((screen, index) => ({
    id: `${normalizedMode === 'Mockup' ? 'MK' : 'WF'}-${String(index + 1).padStart(2, '0')}`,
    title: screen.name || `Screen ${index + 1}`,
    type: normalizedMode,
    status: 'Generated',
    description: screen.goal || '',
    sections: screen.sections || [],
    notes: [...(screen.primary_actions || []), ...(screen.data_points || [])].join(' | '),
    primaryActions: screen.primary_actions || [],
    dataPoints: screen.data_points || [],
    palette: normalizedMode === 'Mockup' ? 'from-sky-500/20 via-cyan-500/10 to-white' : 'from-slate-300/60 via-slate-200/40 to-white',
  }));

  const componentLibrary = [
    ...new Set(screens.flatMap((screen) => screen.sections || [])),
  ].slice(0, 8).map((section, index) => ({
    id: `block-${index + 1}`,
    label: section,
    type: 'Generated section',
  }));

  return {
    summary: {
      totalScreens: screens.length,
      selectedFlow: artifact.wireframe_strategy || 'Generated screen guidance',
      exportedViews: ['Preview', 'JSON'],
      mode: normalizedMode,
    },
    screens,
    componentLibrary,
    canvasPreset: componentLibrary.slice(0, 3).map((component) => component.id),
    jsonView: {
      layout: normalizedMode.toLowerCase(),
      fidelity: normalizedMode === 'Mockup' ? 'medium' : 'low',
      generatedFrom: 'Backend mockup artifact',
      artifact,
    },
    designNotes: artifact.design_notes || [],
    metadata: normalizeMetadata(response?.metadata),
    artifact,
    module: response?.module,
  };
}

function mapTestCaseResponse(response) {
  const artifact = response?.artifact || {};
  const cases = (artifact.cases || []).map((item, index) => ({
    id: item.id || `TC-${String(index + 1).padStart(3, '0')}`,
    type: item.type || 'Functional Validation',
    priority: item.priority || 'Medium',
    module: item.module || 'Application',
    scenario: item.scenario || '',
    expected: item.expected || '',
    status: item.status || 'Ready',
    validation: item.validation || item.type || 'Generated',
    automationCandidate: Boolean(item.automationCandidate),
  }));

  return {
    summary: artifact.summary || {
      total: cases.length,
      automatedCandidates: cases.filter((item) => item.automationCandidate).length,
      highRisk: cases.filter((item) => item.priority === 'High').length,
      positiveCases: 0,
      negativeCases: 0,
    },
    categories: artifact.categories?.length ? artifact.categories : ['All'],
    cases,
    metadata: normalizeMetadata(response?.metadata),
    artifact,
    module: response?.module,
  };
}

function mapTestDataResponse(response) {
  const artifact = response?.artifact || {};
  const columns = artifact.columns?.length ? artifact.columns : ['Scenario', 'Field', 'Value', 'Rule', 'Format'];
  const rows = (artifact.rows || []).map((row) => ({
    scenario: row.scenario || '',
    field: row.field || '',
    value: row.value || '',
    rule: row.rule || '',
    format: row.format || '',
  }));

  return {
    summary: {
      rows: rows.length,
      format: columns.includes('Format') ? 'CSV / JSON' : 'Structured table',
      coverage: rows.length ? 'Backend generated validation data' : 'No generated rows',
      ...(artifact.summary || {}),
    },
    columns,
    rows,
    metadata: normalizeMetadata(response?.metadata),
    artifact,
    module: response?.module,
  };
}

export async function generateRequirements(input = {}) {
  const requestBody = {
    project_name: input.projectName,
    idea: input.idea,
    selected_sources: sanitizeSources(input.selectedSources),
    context: input.context || {},
    use_mock: false,
  };

  const payload = await apiRequest('/generate-requirement', {
    method: 'POST',
    body: JSON.stringify(requestBody),
  });

  return mapRequirementResponse(payload);
}

export async function generateMockups(input = {}) {
  const mode = typeof input.mode === 'string' && input.mode.trim() ? input.mode.trim().toLowerCase() : 'wireframe';
  const requestBody = {
    project_name: input.projectName,
    frd_summary: input.frdSummary,
    user_stories: input.userStories || [],
    selected_sources: sanitizeSources(input.selectedSources),
    mode,
    use_mock: false,
  };

  const payload = await apiRequest('/generate-mockup', {
    method: 'POST',
    body: JSON.stringify(requestBody),
  });

  return mapMockupResponse(payload, mode);
}

export async function generateWireframes(input = {}) {
  return generateMockups({ ...input, mode: 'wireframe' });
}

export async function generateTestCases(input = {}) {
  const requestBody = {
    project_name: input.projectName,
    source_summary: input.sourceSummary || '',
    selected_sources: sanitizeSources(input.selectedSources),
    output_format: input.outputFormat || '',
    use_mock: false,
  };

  const payload = await apiRequest('/generate-test-cases', {
    method: 'POST',
    body: JSON.stringify(requestBody),
  });

  return mapTestCaseResponse(payload);
}

export async function generateTestData(input = {}) {
  const requestBody = {
    project_name: input.projectName,
    source_summary: input.sourceSummary || '',
    selected_sources: sanitizeSources(input.selectedSources),
    target_url: input.targetUrl || '',
    login_url: input.loginUrl || '',
    username: input.username || '',
    password: input.password || '',
    requires_auth: Boolean(input.requiresAuth),
    requires_captcha: Boolean(input.requiresCaptcha),
    captcha_text: input.captchaText || '',
    captcha_verified: Boolean(input.captchaVerified),
    use_mock: false,
  };

  const payload = await apiRequest('/generate-test-data', {
    method: 'POST',
    body: JSON.stringify(requestBody),
  });

  return mapTestDataResponse(payload);
}

export async function getPipelineSummary() {
  return apiRequest('/pipeline-summary');
}

export async function getOverviewInsights() {
  return apiRequest('/overview-insights');
}

export async function getLineageGraph(projectName = '') {
  const query = projectName ? `?project_name=${encodeURIComponent(projectName)}` : '';
  return apiRequest(`/lineage-graph${query}`);
}
