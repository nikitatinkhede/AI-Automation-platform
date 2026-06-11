'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppTour from '../../components/AppTour';
import DashboardLayout from '../../components/DashboardLayout';
import { isLoggedIn } from '../../lib/auth';
import { APP_ROUTES } from '../../lib/routes';

const HOME_TOUR_VERSION = 'home-tour-v3';
const TOUR_TRIGGER_KEY = 'rectify-start-home-tour';

const FEATURE_CARDS = [
  {
    label: 'Requirements Engine',
    accentColor: '#38bdf8',
    frontGradient: 'linear-gradient(135deg, #0f172a 0%, #0c2340 100%)',
    backGradient: 'linear-gradient(135deg, #0369a1 0%, #0c4a6e 100%)',
    description:
      'Generate structured BRD, FRD, assumptions, and user stories from one clear product brief or uploaded reference set.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-[1.5]">
        <path d="M7 5.5h10M7 10h10M7 14.5h7" strokeLinecap="round" />
        <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
      </svg>
    ),
  },
  {
    label: 'Wireframes & Mockups',
    accentColor: '#34d399',
    frontGradient: 'linear-gradient(135deg, #0f172a 0%, #052e16 100%)',
    backGradient: 'linear-gradient(135deg, #059669 0%, #064e3b 100%)',
    description:
      'Translate approved requirement context into visual screen guidance so review, alignment, and product discussion happen faster.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-[1.5]">
        <rect x="4.5" y="4.5" width="7" height="7" rx="1.5" />
        <rect x="12.5" y="4.5" width="7" height="4" rx="1.5" />
        <rect x="12.5" y="9.5" width="7" height="10" rx="1.5" />
        <rect x="4.5" y="12.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: 'Test Case Generation',
    accentColor: '#fbbf24',
    frontGradient: 'linear-gradient(135deg, #0f172a 0%, #2d1a00 100%)',
    backGradient: 'linear-gradient(135deg, #d97706 0%, #78350f 100%)',
    description:
      'Build structured QA scenarios from business context so validation starts with clear coverage instead of manual guesswork.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-[1.5]">
        <path d="M8 7.5h8M8 12h8M8 16.5h5" strokeLinecap="round" />
        <path d="m5.5 7.5 1 1 2-2m-3 5 1 1 2-2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Test Data Generation',
    accentColor: '#2dd4bf',
    frontGradient: 'linear-gradient(135deg, #0f172a 0%, #042f2e 100%)',
    backGradient: 'linear-gradient(135deg, #0d9488 0%, #134e4a 100%)',
    description:
      'Generate export-ready datasets for positive, negative, and boundary validation so QA execution is faster and more consistent.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-[1.5]">
        <ellipse cx="12" cy="6.5" rx="6.5" ry="2.75" />
        <path d="M5.5 6.5v5c0 1.52 2.91 2.75 6.5 2.75s6.5-1.23 6.5-2.75v-5" />
        <path d="M5.5 11.5v5c0 1.52 2.91 2.75 6.5 2.75s6.5-1.23 6.5-2.75v-5" />
      </svg>
    ),
  },
];

function FeatureCard({ card }) {
  return (
    <>
      <style>{`
        .flip-card { perspective: 1000px; }
        .flip-card-inner {
          transition: transform 0.65s cubic-bezier(0.4, 0.2, 0.2, 1);
          transform-style: preserve-3d;
          position: relative;
          width: 100%;
          height: 100%;
        }
        .flip-card:hover .flip-card-inner { transform: rotateY(180deg); }
        .flip-card-front,
        .flip-card-back {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          border-radius: 1.5rem;
          overflow: hidden;
        }
        .flip-card-back { transform: rotateY(180deg); }
      `}</style>

      <div className="flip-card h-[200px]">
        <div className="flip-card-inner">
          <div
            className="flip-card-front flex flex-col items-center justify-center gap-4 border border-white/10 p-6"
            style={{ background: card.frontGradient }}
          >
            <div
              className="absolute inset-0 rounded-[1.5rem] opacity-20"
              style={{ background: `radial-gradient(circle at 50% 40%, ${card.accentColor}, transparent 70%)` }}
            />
            <div
              className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10"
              style={{ background: `${card.accentColor}22`, color: card.accentColor }}
            >
              {card.icon}
            </div>
            <p className="relative z-10 text-center text-base font-bold tracking-tight text-white">{card.label}</p>
          </div>

          <div
            className="flip-card-back flex flex-col items-start justify-between gap-3 border border-white/10 p-6"
            style={{ background: card.backGradient }}
          >
            <div className="h-[3px] w-8 rounded-full" style={{ background: card.accentColor }} />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold text-white">{card.label}</p>
              <p className="text-[13px] leading-6 text-white/75">{card.description}</p>
            </div>
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ background: `${card.accentColor}30`, color: card.accentColor }}
            >
              {card.icon}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function OverviewPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [projectMode, setProjectMode] = useState('individual');
  const hasProcessedTourTrigger = useRef(false);

  const refreshProjectMode = () => {
    if (typeof window === 'undefined') return;

    try {
      const activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
      setProjectMode(activeProject.projectMode === 'complete' ? 'complete' : 'individual');
    } catch {
      setProjectMode('individual');
    }
  };

  const updateProjectMode = (nextMode) => {
    setProjectMode(nextMode);
    if (typeof window === 'undefined') return;

    let activeProject = {};
    try {
      activeProject = JSON.parse(window.localStorage.getItem('activeProject') || '{}');
    } catch {
      activeProject = {};
    }

    window.localStorage.setItem(
      'activeProject',
      JSON.stringify({
        ...activeProject,
        projectMode: nextMode,
        generationAction: nextMode === 'complete' ? 'requirements' : activeProject.generationAction || '',
        openedFromExisting: false,
      })
    );
    window.dispatchEvent(new Event('active-project-change'));
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isLoggedIn()) {
      router.replace(APP_ROUTES.login);
      return;
    }

    refreshProjectMode();

    if (!hasProcessedTourTrigger.current) {
      const currentUrl = new URL(window.location.href);
      const shouldStartFromLogin =
        window.sessionStorage.getItem(TOUR_TRIGGER_KEY) === '1' || currentUrl.searchParams.get('tour') === '1';

      if (shouldStartFromLogin) {
        hasProcessedTourTrigger.current = true;
        setShowTour(true);
        window.sessionStorage.removeItem(TOUR_TRIGGER_KEY);

        if (currentUrl.searchParams.get('tour') === '1') {
          window.history.replaceState({}, '', APP_ROUTES.home);
        }
      }
    }

    setReady(true);
  }, [router]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    window.addEventListener('storage', refreshProjectMode);
    window.addEventListener('active-project-change', refreshProjectMode);
    window.addEventListener('focus', refreshProjectMode);

    return () => {
      window.removeEventListener('storage', refreshProjectMode);
      window.removeEventListener('active-project-change', refreshProjectMode);
      window.removeEventListener('focus', refreshProjectMode);
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-300 border-t-slate-950" />
      </div>
    );
  }

  return (
    <DashboardLayout>
      {showTour && <AppTour onClose={() => setShowTour(false)} tourVersion={HOME_TOUR_VERSION} />}

      <div className="mb-6 rounded-[1.5rem] border border-sky-900/20 bg-[#071a2e] px-5 py-5 shadow-[0_18px_45px_rgba(15,23,42,0.16)]">
        <div className="flex w-full flex-col items-stretch gap-3">
          <div
            className="ai-project-toggle relative grid w-full grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border border-cyan-900/60 bg-[#081d33] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_36px_rgba(2,6,23,0.22)]"
            role="radiogroup"
            aria-label="Choose project type"
          >
            <button
              type="button"
              onClick={() => updateProjectMode('individual')}
              className={`ai-project-option rounded-xl px-3 py-4 text-center transition ${
                projectMode === 'individual' ? 'bg-cyan-950/60 text-white' : 'text-slate-400 hover:bg-cyan-950/30 hover:text-cyan-100'
              }`}
              role="radio"
              aria-checked={projectMode === 'individual'}
            >
              <span className="block text-sm font-bold">Independent Project</span>
              <span className="mt-1 block text-[12px] leading-5">Run each generation step on its own</span>
            </button>

            <button
              type="button"
              onClick={() => updateProjectMode(projectMode === 'individual' ? 'complete' : 'individual')}
              className="ai-project-switch relative h-16 rounded-full border border-cyan-500/40 bg-[#02111f] p-1.5 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.08),0_12px_28px_rgba(8,145,178,0.16)]"
              aria-label={`Switch to ${projectMode === 'individual' ? 'Complete Project' : 'Independent Project'}`}
            >
              <span
                className={`ai-project-toggle-thumb absolute left-1.5 top-1.5 h-[3.25rem] w-[3.25rem] rounded-full bg-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.65)] transition-transform duration-300 ${
                  projectMode === 'complete' ? 'translate-x-12' : 'translate-x-0'
                }`}
                aria-hidden="true"
              >
                <span className="absolute right-1.5 top-1.5 h-10 w-10 rounded-full bg-white shadow-[0_8px_18px_rgba(255,255,255,0.25)]" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateProjectMode('complete')}
              className={`ai-project-option rounded-xl px-3 py-4 text-center transition ${
                projectMode === 'complete' ? 'bg-cyan-950/60 text-white' : 'text-slate-400 hover:bg-cyan-950/30 hover:text-cyan-100'
              }`}
              role="radio"
              aria-checked={projectMode === 'complete'}
            >
              <span className="block text-sm font-bold">Complete Project</span>
              <span className="mt-1 block text-[12px] leading-5">Full pipeline from idea to delivery</span>
            </button>
          </div>
        </div>
      </div>

      <section className="overview-shell grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article
          id="tour-hero"
          className="overview-panel relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-8 shadow-[0_22px_60px_rgba(15,23,42,0.08)] lg:p-10"
        >
          <div className="overview-ambient absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.10),transparent_38%),radial-gradient(circle_at_85%_20%,rgba(15,23,42,0.08),transparent_24%)]" />
          <div className="relative flex flex-col gap-7">
            <div>
              <h2 className="mt-5 max-w-4xl text-2xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
                Turn raw business ideas into delivery-ready requirements, screens, and product direction.
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600 sm:text-lg">
                Rectify AI helps product teams move from idea capture to structured requirements and visual screen
                planning without wasting time rewriting the same context across roles.
              </p>
            </div>
            <p className="text-sm text-slate-400">Start with structure, then move into visual review.</p>
          </div>
        </article>

        <article className="overview-panel overview-panel-delayed flex flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-200 px-6 py-5">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Product Walkthrough</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">Quick application overview</h3>
          </div>

          <div id="tour-demo" className="px-6 pt-6">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-slate-950">
              <iframe
                src="https://player.vimeo.com/video/1093471808?background=1&autoplay=1&loop=1&muted=1"
                className="h-[260px] w-full"
                allow="autoplay; fullscreen; picture-in-picture"
                title="Rectify AI product style demo video"
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 px-6 pb-6">
            {FEATURE_CARDS.map((card) => (
              <FeatureCard key={card.label} card={card} />
            ))}
          </div>
        </article>
      </section>
    </DashboardLayout>
  );
}
