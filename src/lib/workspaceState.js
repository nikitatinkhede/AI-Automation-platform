const STORAGE_KEY = 'rectify-workspace-state';

const defaultState = {
  requirements: {
    generated: false,
    selectedTypes: [],
    lastGeneratedAt: '',
    lastProjectName: '',
    lastPrompt: '',
    drafts: [],
    records: [],
    recentProjects: [],
  },
  testCases: {
    generated: false,
    lastGeneratedAt: '',
    drafts: [],
  },
  mockups: {
    drafts: [],
  },
  flow: {
    skippedStages: [],
  },
  tour: {
    dismissed: false,
    dismissedVersion: '',
  },
};

function canUseStorage() {
  return typeof window !== 'undefined';
}

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(defaultState));
}

function normalizeWorkspaceState(rawState = {}) {
  const baseState = cloneDefaultState();

  return {
    ...baseState,
    ...rawState,
    requirements: {
      ...baseState.requirements,
      ...(rawState.requirements || {}),
      selectedTypes: Array.isArray(rawState.requirements?.selectedTypes)
        ? rawState.requirements.selectedTypes
        : baseState.requirements.selectedTypes,
      drafts: Array.isArray(rawState.requirements?.drafts)
        ? rawState.requirements.drafts
        : baseState.requirements.drafts,
      records: Array.isArray(rawState.requirements?.records)
        ? rawState.requirements.records
        : baseState.requirements.records,
      recentProjects: Array.isArray(rawState.requirements?.recentProjects)
        ? rawState.requirements.recentProjects
        : baseState.requirements.recentProjects,
    },
    testCases: {
      ...baseState.testCases,
      ...(rawState.testCases || {}),
      drafts: Array.isArray(rawState.testCases?.drafts)
        ? rawState.testCases.drafts
        : baseState.testCases.drafts,
    },
    mockups: {
      ...baseState.mockups,
      ...(rawState.mockups || {}),
      drafts: Array.isArray(rawState.mockups?.drafts)
        ? rawState.mockups.drafts
        : baseState.mockups.drafts,
    },
    flow: {
      ...baseState.flow,
      ...(rawState.flow || {}),
      skippedStages: Array.isArray(rawState.flow?.skippedStages)
        ? rawState.flow.skippedStages
        : baseState.flow.skippedStages,
    },
    tour: {
      ...baseState.tour,
      ...(rawState.tour || {}),
    },
  };
}

export function getWorkspaceState() {
  if (!canUseStorage()) {
    return cloneDefaultState();
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return cloneDefaultState();
    }

    return normalizeWorkspaceState(JSON.parse(rawValue));
  } catch {
    return cloneDefaultState();
  }
}

export function updateWorkspaceState(updater) {
  if (!canUseStorage()) {
    return cloneDefaultState();
  }

  const currentState = getWorkspaceState();
  const nextState = normalizeWorkspaceState(
    typeof updater === 'function' ? updater(currentState) : updater
  );
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  return nextState;
}

export function markRequirementsGenerated({ projectName, prompt, selectedTypes, data }) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    requirements: {
      ...currentState.requirements,
      generated: true,
      selectedTypes,
      lastGeneratedAt: new Date().toISOString(),
      lastProjectName: projectName,
      lastPrompt: prompt,
      records: [
        {
          id: `record-${Date.now()}`,
          projectName,
          prompt,
          selectedTypes,
          generatedAt: new Date().toISOString(),
          data,
        },
        ...(Array.isArray(currentState.requirements.records) ? currentState.requirements.records : []),
      ].slice(0, 5),
    },
  }));
}

export function saveRequirementsDraft({ projectName, prompt, selectedTypes, selectedSources = [] }) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    requirements: {
      ...currentState.requirements,
      drafts: [
        {
          id: `draft-${Date.now()}`,
          projectName,
          prompt,
          selectedTypes,
          selectedSources,
          savedAt: new Date().toISOString(),
        },
        ...(Array.isArray(currentState.requirements.drafts) ? currentState.requirements.drafts : []),
      ].slice(0, 5),
    },
  }));
}

export function saveRecentProject(projectName, options = {}) {
  return updateWorkspaceState((currentState) => {
    const existingProjects = Array.isArray(currentState.requirements.recentProjects)
      ? currentState.requirements.recentProjects
      : [];

    const normalizedProjectName = projectName.trim();
    const projectMode = options.projectMode || 'individual';
    const generationAction = options.generationAction || '';

    const nextRecentProjects = [
      {
        id: `project-${Date.now()}`,
        projectName: normalizedProjectName,
        projectMode,
        generationAction,
        savedAt: new Date().toISOString(),
      },
      ...existingProjects.filter((project) => project.projectName !== normalizedProjectName),
    ].slice(0, 5);

    return {
      ...currentState,
      requirements: {
        ...currentState.requirements,
        recentProjects: nextRecentProjects,
      },
    };
  });
}

export function markTestCasesGenerated() {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    testCases: {
      generated: true,
      lastGeneratedAt: new Date().toISOString(),
    },
  }));
}

export function saveTestCasesDraft({
  projectName,
  summaryInput,
  domainCategory,
  applicationDomain,
  promptSource,
  outputFormat,
}) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    testCases: {
      ...currentState.testCases,
      drafts: [
        {
          id: `testcase-draft-${Date.now()}`,
          projectName,
          summaryInput,
          domainCategory,
          applicationDomain,
          promptSource,
          outputFormat,
          savedAt: new Date().toISOString(),
        },
        ...(Array.isArray(currentState.testCases?.drafts)
          ? currentState.testCases.drafts
          : []),
      ].slice(0, 5),
    },
  }));
}

export function saveMockupsDraft({
  projectName,
  prompt,
  generationMode,
  selectedSources = [],
  data = null,
  screenThumbnails = {},
}) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    mockups: {
      ...currentState.mockups,
      drafts: [
        {
          id: `mockup-draft-${Date.now()}`,
          projectName,
          prompt,
          generationMode,
          selectedSources,
          data,
          screenThumbnails,
          savedAt: new Date().toISOString(),
        },
        ...(Array.isArray(currentState.mockups?.drafts)
          ? currentState.mockups.drafts
          : []),
      ].slice(0, 5),
    },
  }));
}

export function skipFlowStage(stageId) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    flow: {
      ...currentState.flow,
      skippedStages: Array.from(new Set([...(currentState.flow?.skippedStages || []), stageId])),
    },
  }));
}

export function unskipFlowStage(stageId) {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    flow: {
      ...currentState.flow,
      skippedStages: (currentState.flow?.skippedStages || []).filter((item) => item !== stageId),
    },
  }));
}

export function dismissTour(version = '') {
  return updateWorkspaceState((currentState) => ({
    ...currentState,
    tour: {
      dismissed: true,
      dismissedVersion: version,
    },
  }));
}

export function hasRequiredRequirementType(type) {
  const currentState = getWorkspaceState();
  return currentState.requirements.selectedTypes.includes(type);
}

export function hasGeneratedTestCases() {
  const currentState = getWorkspaceState();
  return currentState.testCases.generated;
}
