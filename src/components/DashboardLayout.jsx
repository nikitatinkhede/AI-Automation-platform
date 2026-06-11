'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Children, isValidElement, useEffect, useMemo, useState } from 'react';
import Header from './Header';
import LineageDag from './LineageDag';
import Sidebar from './Sidebar';
import { useTheme } from './ThemeProvider';
import { isLoggedIn } from '../lib/auth';
import { APP_ROUTES, SIDEBAR_ROUTES } from '../lib/routes';

const individualFlow = [
  APP_ROUTES.overview,
  APP_ROUTES.requirements,
  APP_ROUTES.mockups,
  APP_ROUTES.testCases,
  APP_ROUTES.testData,
];

const completeFlow = [APP_ROUTES.overview, APP_ROUTES.requirements];

export function DashboardFullWidth({ children }) {
  return <>{children}</>;
}

export default function DashboardLayout({ children }) {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(() => (
    typeof window === 'undefined' ? true : isLoggedIn()
  ));
  const [projectMode, setProjectMode] = useState(null);
  const [isExistingProjectActive, setIsExistingProjectActive] = useState(false);
  const [isLineageOpen, setIsLineageOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      setIsAuthorized(false);
      router.replace(APP_ROUTES.login);
      return;
    }

    setIsAuthorized(true);
  }, [router]);

  useEffect(() => {
    const refreshProjectMode = () => {
      try {
        const activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
        setProjectMode(
          ['individual', 'complete'].includes(activeProject.projectMode)
            ? activeProject.projectMode
            : null
        );
        setIsExistingProjectActive(Boolean(activeProject.openedFromExisting));
      } catch {
        setProjectMode(null);
        setIsExistingProjectActive(false);
      }
    };

    refreshProjectMode();
    window.addEventListener('storage', refreshProjectMode);
    window.addEventListener('active-project-change', refreshProjectMode);

    return () => {
      window.removeEventListener('storage', refreshProjectMode);
      window.removeEventListener('active-project-change', refreshProjectMode);
    };
  }, []);

  const nextPage = useMemo(() => {
    const activeFlow = projectMode === 'complete' ? completeFlow : individualFlow;
    const currentIndex = activeFlow.indexOf(pathname);

    if (currentIndex === -1) {
      return null;
    }

    const nextHref = activeFlow[(currentIndex + 1) % activeFlow.length];
    const nextRoute = SIDEBAR_ROUTES.find((route) => route.href === nextHref);

    return {
      href: nextHref,
      label: nextRoute?.label || 'Overview',
    };
  }, [pathname, projectMode]);

  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [pathname]);

  const { primaryChildren, fullWidthChildren } = useMemo(() => {
    const items = Children.toArray(children);

    return {
      primaryChildren: items.filter(
        (child) => !(isValidElement(child) && child.type === DashboardFullWidth)
      ),
      fullWidthChildren: items.filter(
        (child) => isValidElement(child) && child.type === DashboardFullWidth
      ),
    };
  }, [children]);

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-300 border-t-slate-950" />
      </div>
    );
  }

  return (
    <div
      className={`flex h-screen min-h-0 overflow-hidden flex-col transition-colors duration-300 ${
        theme === 'dark' ? 'bg-slate-950' : 'bg-transparent'
      }`}
    >
      <Header theme={theme} onMenuClick={() => setIsMobileNavOpen(true)} />

      {isMobileNavOpen && (
        <div className="fixed inset-0 z-[9000] lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setIsMobileNavOpen(false)}
            aria-label="Close navigation menu"
          />
          <div className="absolute inset-y-0 left-0 w-[min(20rem,86vw)] overflow-hidden shadow-[0_24px_70px_rgba(2,6,23,0.38)]">
            <Sidebar
              theme={theme}
              setTheme={setTheme}
              mobile
              onNavigate={() => setIsMobileNavOpen(false)}
            />
          </div>
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(false)}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/80 text-white"
            aria-label="Close navigation menu"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 items-stretch gap-0 lg:gap-6">
        <Sidebar theme={theme} setTheme={setTheme} />
        <main
          className={`min-h-0 min-w-0 w-full flex-1 overflow-y-auto p-3 transition-colors duration-300 sm:p-4 lg:p-6 lg:pl-0 ${
            theme === 'dark' ? 'bg-slate-950' : 'bg-transparent'
          }`}
        >
          <div className="flex w-full min-w-0 items-start gap-0 lg:gap-4">
            <div className="grid w-full min-w-0 flex-1 gap-6">
              <div className="dashboard-primary-pane min-w-0">
                {primaryChildren}
              </div>
              {fullWidthChildren.length > 0 && (
                <div className="w-full min-w-0 overflow-x-hidden">
                  {fullWidthChildren}
                </div>
              )}
              {nextPage && (
                <div className="flex justify-end pb-4">
                  <Link
                    href={nextPage.href}
                    className={`next-page-button inline-flex min-h-12 max-w-full items-center gap-3 rounded-2xl px-5 py-3 text-sm font-semibold shadow-[0_18px_40px_rgba(15,23,42,0.22)] ${
                      theme === 'dark'
                        ? 'border border-sky-400/25 bg-sky-500 text-[#020617] hover:bg-sky-300'
                        : 'bg-[#020617] text-[#ffffff] hover:bg-[#111827]'
                    }`}
                    aria-label={`Go to next page: ${nextPage.label}`}
                  >
                    <span className={`truncate ${theme === 'dark' ? 'text-[#020617]' : 'text-[#ffffff]'}`}>
                      Next: {nextPage.label}
                    </span>
                    <span
                      className={`next-page-button-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg leading-none ${
                        theme === 'dark' ? 'text-[#020617]' : 'text-[#ffffff]'
                      }`}
                    >
                      &rarr;
                    </span>
                  </Link>
                </div>
              )}
            </div>
            <aside
              className={`lineage-sidebar-shell sticky top-0 hidden h-[calc(100vh-7rem)] min-h-0 max-h-[calc(100vh-7rem)] shrink-0 overflow-hidden border-l lg:block ${
                theme === 'dark'
                  ? 'border-slate-800 bg-[#020617]'
                  : 'border-sky-100 bg-white/80 shadow-[0_20px_60px_rgba(148,163,184,0.18)] backdrop-blur-xl'
              } ${isLineageOpen ? 'w-[26rem]' : 'w-20'}`}
              aria-label="Lineage graph sidebar"
            >
              {isLineageOpen ? (
                <div className="flex h-full min-h-0 flex-col p-4">
                  <div className="mb-3 flex items-center justify-between gap-3 px-1">
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        Lineage
                      </p>
                      <p className={`mt-0.5 truncate text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                        Delivery graph
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLineageOpen(false)}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition ${
                        theme === 'dark'
                          ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                          : 'border-sky-100 bg-sky-50 text-slate-700 hover:bg-white'
                      }`}
                      aria-label="Collapse lineage sidebar"
                      title="Collapse lineage"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
                        <path d="m9.5 6.5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                  <div className="dashboard-lineage-pane min-h-0 flex-1 overflow-hidden">
                    <div className="h-full min-h-0">
                      <LineageDag />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-between py-4">
                  <button
                    type="button"
                    onClick={() => setIsLineageOpen(true)}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition ${
                      theme === 'dark'
                        ? 'border-slate-700 bg-slate-900 text-cyan-200 hover:bg-slate-800'
                        : 'border-sky-100 bg-sky-50 text-sky-700 hover:bg-white'
                    }`}
                    aria-label="Expand lineage sidebar"
                    title="Expand lineage"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
                      <path d="m14.5 6.5-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsLineageOpen(true)}
                    className={`lineage-sidebar-tab flex min-h-40 w-11 items-center justify-center rounded-2xl border text-xs font-bold uppercase tracking-[0.16em] ${
                      theme === 'dark'
                        ? 'border-cyan-400/20 bg-cyan-950/30 text-cyan-200'
                        : 'border-sky-100 bg-white text-sky-700 shadow-[0_12px_28px_rgba(15,23,42,0.08)]'
                    }`}
                    aria-label="Open lineage graph"
                  >
                    <span>Lineage</span>
                  </button>
                  <div className="h-11 w-11" aria-hidden="true" />
                </div>
              )}
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
