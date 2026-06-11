'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getWorkspaceState, saveRecentProject } from '../lib/workspaceState';
import { APP_ROUTES } from '../lib/routes';

const projectActions = [
  {
    value: 'requirements',
    label: 'Generate FRD and BRD',
    route: APP_ROUTES.requirements,
  },
  {
    value: 'mockup',
    label: 'Generate Mockup',
    route: APP_ROUTES.mockups,
  },
  {
    value: 'testcase',
    label: 'Generate Testcase',
    route: APP_ROUTES.testCases,
  },
  {
    value: 'testdata',
    label: 'Generate Testdata',
    route: APP_ROUTES.testData,
  },
];

const getActiveProjectMode = () => {
  if (typeof window === 'undefined') return 'individual';

  try {
    const activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
    return activeProject.projectMode === 'complete' ? 'complete' : 'individual';
  } catch {
    return 'individual';
  }
};

const getActiveProjectName = () => {
  if (typeof window === 'undefined') return '';

  try {
    const activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
    return typeof activeProject.projectName === 'string' ? activeProject.projectName.trim() : '';
  } catch {
    return '';
  }
};

function SelectChevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-gray-500 stroke-[1.8]"
    >
      <path d="M7 10l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Header({ theme = 'light', onMenuClick }) {
  const pathname = usePathname();
  const menuRef = useRef(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isExistingProjectOpen, setIsExistingProjectOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectAction, setNewProjectAction] = useState('');
  const [newProjectMode, setNewProjectMode] = useState('individual');
  const [selectedExistingProjectId, setSelectedExistingProjectId] = useState('');
  const [workspaceState, setWorkspaceState] = useState(null);
  const [activeProjectName, setActiveProjectName] = useState('');

  const shouldShowProjectAction = newProjectMode === 'individual';
  const projectButtonLabel = activeProjectName || 'Project Names';
  const canManageProjects = pathname === APP_ROUTES.overview;

  const recentProjects = workspaceState?.requirements?.recentProjects || [];

  const refreshWorkspaceState = () => {
    setWorkspaceState(getWorkspaceState());
  };

  useEffect(() => {
    refreshWorkspaceState();
  }, []);

  useEffect(() => {
    const refreshActiveProjectName = () => {
      setActiveProjectName(getActiveProjectName());
    };

    refreshActiveProjectName();
    window.addEventListener('storage', refreshActiveProjectName);
    window.addEventListener('active-project-change', refreshActiveProjectName);
    window.addEventListener('focus', refreshActiveProjectName);

    return () => {
      window.removeEventListener('storage', refreshActiveProjectName);
      window.removeEventListener('active-project-change', refreshActiveProjectName);
      window.removeEventListener('focus', refreshActiveProjectName);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openCreateProjectModal = () => {
    const activeProjectMode = getActiveProjectMode();

    setIsMenuOpen(false);
    setNewProjectName('');
    setNewProjectMode(activeProjectMode);
    setNewProjectAction(activeProjectMode === 'complete' ? 'requirements' : '');
    setIsCreateProjectOpen(true);
  };

  const openExistingProjectModal = () => {
    setIsMenuOpen(false);
    setSelectedExistingProjectId('');
    setIsExistingProjectOpen(true);
  };

  const handleCreateProject = () => {
    const name = newProjectName.trim();
    if (!name) return;
    if (newProjectMode === 'individual' && !newProjectAction) return;

    const project = {
      projectName: name,
      projectMode: newProjectMode,
      generationAction: newProjectMode === 'complete' ? 'requirements' : newProjectAction,
      openedFromExisting: false,
    };

    saveRecentProject(name, project);
    window.localStorage.setItem('activeProject', JSON.stringify(project));
    setActiveProjectName(name);
    window.dispatchEvent(new Event('active-project-change'));
    refreshWorkspaceState();
    setIsCreateProjectOpen(false);
    setNewProjectName('');
    setNewProjectAction('');
    setNewProjectMode('individual');
  };

  const openRecentProject = (project) => {
    const activeProject = {
      ...project,
      openedFromExisting: true,
    };

    setIsExistingProjectOpen(false);
    setActiveProjectName(activeProject.projectName || '');
    window.localStorage.setItem('activeProject', JSON.stringify(activeProject));
    window.dispatchEvent(new Event('active-project-change'));
  };

  const handleOpenExistingProject = () => {
    const selectedProject = recentProjects.find(
      (project) => project.id === selectedExistingProjectId
    );

    if (selectedProject) {
      openRecentProject(selectedProject);
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 isolate border-b ${
          theme === 'dark'
            ? 'border-slate-800 bg-slate-950'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-center gap-3 px-3 py-3 sm:px-5 lg:px-6 lg:py-4">
          <button
            type="button"
            onClick={onMenuClick}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border lg:hidden ${
              theme === 'dark'
                ? 'border-slate-700 bg-slate-900 text-slate-100'
                : 'border-slate-200 bg-slate-50 text-slate-800'
            }`}
            aria-label="Open navigation menu"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>

          <Link href={APP_ROUTES.home} className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white font-bold">
              RA
            </div>
            <h1 className="truncate text-base font-semibold sm:text-lg">Rectify Workspace</h1>
          </Link>

          <div ref={menuRef} className="ml-auto min-w-0">
            <button
              id="tour-project-button"
              type="button"
              onClick={() => {
                if (canManageProjects) {
                  setIsMenuOpen((prev) => !prev);
                }
              }}
              className={`group inline-flex max-w-[min(11rem,38vw)] items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold shadow-[0_12px_28px_rgba(15,23,42,0.16)] transition sm:max-w-[min(17rem,48vw)] sm:px-4 sm:text-sm ${
                canManageProjects
                  ? 'hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(14,165,233,0.2)]'
                  : 'cursor-default'
              } ${
                activeProjectName
                  ? `border-sky-400/35 bg-slate-950 text-white ${
                      canManageProjects ? 'hover:border-sky-300 hover:bg-[#08112d]' : ''
                    }`
                  : `border-slate-700 bg-slate-900 text-slate-100 ${
                      canManageProjects ? 'hover:border-sky-400/60 hover:bg-slate-950' : ''
                    }`
              }`}
              title={
                activeProjectName
                  ? `Active project: ${activeProjectName}`
                  : canManageProjects
                    ? 'Project Names'
                    : 'Project Names'
              }
              aria-haspopup={canManageProjects ? 'menu' : undefined}
              aria-expanded={canManageProjects ? isMenuOpen : undefined}
              aria-disabled={canManageProjects ? undefined : true}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-sky-400 shadow-[0_0_0_4px_rgba(14,165,233,0.14)] transition group-hover:bg-sky-300" />
              <span className="min-w-0 truncate">{projectButtonLabel}</span>
              {canManageProjects && (
                <svg
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 shrink-0 fill-none stroke-current stroke-[1.8] transition ${
                    isMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  <path d="M7 10l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            {canManageProjects && isMenuOpen && (
              <div className="fixed right-6 top-[72px] z-[9999] w-60 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={openCreateProjectModal}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs">
                    +
                  </span>
                  <span>Create Project</span>
                </button>

                <button
                  type="button"
                  onClick={openExistingProjectModal}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs">
                    =
                  </span>
                  <span>Existing Project</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {isCreateProjectOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="mb-4 text-xl font-semibold">Create Project</h2>

            <input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              className="mb-4 w-full rounded-lg border px-4 py-3 outline-none focus:ring-2 focus:ring-black"
            />

            {shouldShowProjectAction && (
              <div className="relative mb-6">
                <select
                  value={newProjectAction}
                  onChange={(e) => setNewProjectAction(e.target.value)}
                  className={`w-full appearance-none rounded-lg border bg-white px-4 py-3 pr-10 outline-none focus:ring-2 focus:ring-black ${
                    newProjectAction ? 'text-gray-900' : 'text-gray-400'
                  }`}
                >
                  <option value="" disabled>
                    Select Phase
                  </option>
                  {projectActions.map((action) => (
                    <option key={action.value} value={action.value}>
                      {action.label}
                    </option>
                  ))}
                </select>
                <SelectChevron />
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsCreateProjectOpen(false)}
                className="px-4 py-2 text-gray-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCreateProject}
                className="rounded-lg bg-black px-5 py-2 text-white"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {isExistingProjectOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="mb-4 text-xl font-semibold">Existing Project</h2>

            {recentProjects.length > 0 ? (
              <>
                <div className="relative mb-6">
                  <select
                    value={selectedExistingProjectId}
                    onChange={(e) => setSelectedExistingProjectId(e.target.value)}
                    className={`w-full appearance-none rounded-lg border bg-white px-4 py-3 pr-10 outline-none focus:ring-2 focus:ring-black ${
                      selectedExistingProjectId ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    <option value="" disabled>
                      Select Existing Project
                    </option>
                    {recentProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.projectName}
                      </option>
                    ))}
                  </select>
                  <SelectChevron />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsExistingProjectOpen(false)}
                    className="px-4 py-2 text-gray-600"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenExistingProject}
                    disabled={!selectedExistingProjectId}
                    className="rounded-lg bg-black px-5 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Open
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mb-6 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-600">
                  No existing projects found.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsExistingProjectOpen(false)}
                    className="px-4 py-2 text-gray-600"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsExistingProjectOpen(false);
                      openCreateProjectModal();
                    }}
                    className="rounded-lg bg-black px-5 py-2 text-white"
                  >
                    Create Project
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
