'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { APP_ROUTES, SIDEBAR_ROUTES } from '../lib/routes';
import { clearLogin } from '../lib/auth';

const iconMap = {
  overview: (
    <path
      d="M4 12.5 12 5l8 7.5M6.5 11.5V20h11v-8.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  requirements: (
    <>
      <path d="M7 5.5h10" strokeLinecap="round" />
      <path d="M7 10h10" strokeLinecap="round" />
      <path d="M7 14.5h7" strokeLinecap="round" />
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
    </>
  ),
  mockups: (
    <>
      <rect x="4.5" y="4.5" width="7" height="7" rx="1.5" />
      <rect x="12.5" y="4.5" width="7" height="4" rx="1.5" />
      <rect x="12.5" y="9.5" width="7" height="10" rx="1.5" />
      <rect x="4.5" y="12.5" width="7" height="7" rx="1.5" />
    </>
  ),
  testcases: (
    <>
      <path d="M8 7.5h8" strokeLinecap="round" />
      <path d="M8 12h8" strokeLinecap="round" />
      <path d="M8 16.5h5" strokeLinecap="round" />
      <path d="m5.5 7.5 1 1 2-2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m5.5 12 1 1 2-2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  testdata: (
    <>
      <ellipse cx="12" cy="6.5" rx="6.5" ry="2.75" />
      <path d="M5.5 6.5v5c0 1.52 2.91 2.75 6.5 2.75s6.5-1.23 6.5-2.75v-5" />
      <path d="M5.5 11.5v5c0 1.52 2.91 2.75 6.5 2.75s6.5-1.23 6.5-2.75v-5" />
    </>
  ),
};

const menuItems = SIDEBAR_ROUTES.map((item) => ({
  ...item,
  icon: iconMap[item.key],
}));

function NavIcon({ children }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.7]">
      {children}
    </svg>
  );
}

const languageOptions = ['English', 'Hindi', 'Spanish'];

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
      <path d="M5 19.5a7 7 0 0 1 14 0" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3.5v2" strokeLinecap="round" />
      <path d="M12 18.5v2" strokeLinecap="round" />
      <path d="M3.5 12h2" strokeLinecap="round" />
      <path d="M18.5 12h2" strokeLinecap="round" />
      <path d="m5.6 5.6 1.4 1.4" strokeLinecap="round" />
      <path d="m17 17 1.4 1.4" strokeLinecap="round" />
      <path d="m18.4 5.6-1.4 1.4" strokeLinecap="round" />
      <path d="m7 17-1.4 1.4" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
      <path
        d="M20 14.2A7.8 7.8 0 0 1 9.8 4 7.9 7.9 0 1 0 20 14.2Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="m9.5 6.5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Sidebar({ theme = 'light', setTheme, mobile = false, onNavigate }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(true);
  const [language, setLanguage] = useState('English');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
  const [activeProjectMode, setActiveProjectMode] = useState(null);
  const [activeProjectName, setActiveProjectName] = useState('');
  const [activeProjectFromExisting, setActiveProjectFromExisting] = useState(false);
  const isDark = theme === 'dark';
  const isExpanded = mobile || isOpen;
  const isCompleteExistingProject = activeProjectMode === 'complete' && activeProjectFromExisting && activeProjectName;
  const visibleMenuItems =
    isCompleteExistingProject
      ? []
      : activeProjectMode === 'individual'
      ? menuItems
      : menuItems.filter((item) => item.key === 'overview');

  const handleThemeToggle = () => {
    setTheme?.((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = () => {
    clearLogin();
    window.location.href = APP_ROUTES.login;
  };

  const handleLanguageChange = (event) => {
    const nextLanguage = event.target.value;
    setLanguage(nextLanguage);
    window.localStorage.setItem('workspace-language', nextLanguage);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLanguage = window.localStorage.getItem('workspace-language');
      if (savedLanguage && languageOptions.includes(savedLanguage)) {
        setLanguage(savedLanguage);
      }
    }
  }, []);

  useEffect(() => {
    const refreshActiveProjectMode = () => {
      try {
        const activeProject = JSON.parse(
          window.localStorage.getItem('activeProject') || '{}'
        );
        setActiveProjectMode(
          ['individual', 'complete'].includes(activeProject.projectMode)
            ? activeProject.projectMode
            : null
        );
        setActiveProjectName(activeProject.projectName || '');
        setActiveProjectFromExisting(Boolean(activeProject.openedFromExisting));
      } catch {
        setActiveProjectMode(null);
        setActiveProjectName('');
        setActiveProjectFromExisting(false);
      }
    };

    refreshActiveProjectMode();
    window.addEventListener('storage', refreshActiveProjectMode);
    window.addEventListener('active-project-change', refreshActiveProjectMode);

    return () => {
      window.removeEventListener('storage', refreshActiveProjectMode);
      window.removeEventListener('active-project-change', refreshActiveProjectMode);
    };
  }, []);

  useEffect(() => {
    setIsProfileMenuOpen(false);
    setIsProfileDetailsOpen(false);
  }, [pathname, isOpen, mobile]);

  const detailCardClass = isDark
    ? 'border-slate-800 bg-slate-950/70 text-slate-200'
    : 'border-[#d4e1f2] bg-white/80 text-[#14213d]';

  const profileMenuPanelClass = isDark
    ? 'border-slate-800 bg-[#1e1f1c] text-slate-100 shadow-[0_24px_60px_rgba(2,6,23,0.55)]'
    : 'border-[#2d2d2d] bg-[#1e1f1c] text-[#f2f2f2] shadow-[0_24px_60px_rgba(15,23,42,0.32)]';

  const profileMenuRowClass =
    'flex w-full items-center justify-between gap-4 rounded-lg px-4 py-3 text-left text-[15px] transition hover:bg-white/5';

  const profileMenuSubtextClass = isDark ? 'text-slate-400' : 'text-[#c7c7c7]';

  const renderProfileMenu = ({ className = '' } = {}) => (
    <div
      className={`max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border py-2 ${profileMenuPanelClass} ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsProfileDetailsOpen((current) => !current)}
        className={profileMenuRowClass}
      >
        <span className="min-w-0 flex-1">
          <span className="block">Workspace Profile</span>
          <span className={`mt-1 block truncate text-[11px] ${profileMenuSubtextClass}`}>Rectify Admin</span>
        </span>
        <ChevronRightIcon
          className={`h-4 w-4 shrink-0 transition-transform ${isProfileDetailsOpen ? 'rotate-90' : ''}`}
        />
      </button>

      {isProfileDetailsOpen && (
        <div className="px-4 pb-3">
          <div className={`rounded-lg border px-3 py-3 ${detailCardClass}`}>
            <p className={`text-[12px] font-medium ${isDark ? 'text-white' : 'text-[#14213d]'}`}>
              Rectify Admin
            </p>
            <p className={`mt-1 text-[10px] ${isDark ? 'text-slate-400' : 'text-[#5b6b8a]'}`}>
              admin@rectify.ai
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div>
                <p
                  className={`text-[9px] uppercase tracking-[0.18em] ${
                    isDark ? 'text-slate-500' : 'text-[#7a8cab]'
                  }`}
                >
                  Role
                </p>
                <p className={`mt-1 text-[11px] ${isDark ? 'text-slate-200' : 'text-[#14213d]'}`}>
                  Owner
                </p>
              </div>
              <div>
                <p
                  className={`text-[9px] uppercase tracking-[0.18em] ${
                    isDark ? 'text-slate-500' : 'text-[#7a8cab]'
                  }`}
                >
                  Language
                </p>
                <p className={`mt-1 text-[11px] ${isDark ? 'text-slate-200' : 'text-[#14213d]'}`}>
                  {language}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="my-2 border-t border-white/10" />

      <div className="px-4 pb-2">
        <label className="block text-[11px] font-medium text-[#c7c7c7]">Language</label>
        <select
          value={language}
          onChange={handleLanguageChange}
          className="mt-2 w-full rounded-lg border border-white/10 bg-[#252623] px-3 py-2.5 text-[14px] text-white outline-none transition focus:border-sky-400"
        >
          {languageOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className={profileMenuRowClass}>
        <span className="min-w-0 flex-1">
          <span className="block">Theme</span>
          <span className={`mt-1 block truncate text-[11px] ${profileMenuSubtextClass}`}>
            {theme === 'dark' ? 'Dark mode enabled' : 'Light mode enabled'}
          </span>
        </span>
        <button
          type="button"
          onClick={handleThemeToggle}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition ${
            theme === 'dark'
              ? 'border-sky-400/25 bg-slate-900 text-sky-200 shadow-[0_12px_24px_rgba(14,165,233,0.12)] hover:border-sky-300/40 hover:bg-slate-800'
              : 'border-amber-200/70 bg-amber-50 text-amber-600 shadow-[0_12px_24px_rgba(245,158,11,0.12)] hover:border-amber-300 hover:bg-amber-100'
          }`}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>

      <button type="button" className={profileMenuRowClass}>
        <span className="min-w-0 flex-1">
          <span className="block">Help and feedback</span>
          <span className={`mt-1 block text-[11px] ${profileMenuSubtextClass}`}>
            Help center, contact us, privacy policy
          </span>
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0" />
      </button>

      <div className="my-2 border-t border-white/10" />

      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center px-4 py-3 text-left text-[15px] text-[#ff8aa8] transition hover:bg-white/5"
      >
        <span>Log out</span>
      </button>
    </div>
  );

  return (
    <aside
      id="tour-navigation"
      className={`sidebar-shell relative z-[80] h-full max-h-full shrink-0 overflow-visible border-r ${
        mobile ? 'block w-full' : 'hidden lg:block'
      } ${
        isDark
          ? 'border-slate-800 bg-[#020617] text-white'
          : 'border-sky-100 bg-white/80 text-slate-900 shadow-[0_20px_60px_rgba(148,163,184,0.18)] backdrop-blur-xl'
      } ${isExpanded ? 'w-72' : 'w-24'}`}
    >
      <div className="flex h-full flex-col">
        <div
          className={`flex items-center justify-between border-b px-4 py-4 ${
            isDark ? 'border-slate-800' : 'border-sky-100'
          }`}
        >
          {isExpanded ? (
            <div>
              <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Explore</p>
              <p className={`mt-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>Navigate the workspace</p>
            </div>
          ) : (
            <div
              className={`h-10 w-10 rounded-2xl border ${
                isDark ? 'border-slate-700 bg-slate-900' : 'border-sky-100 bg-sky-50'
              }`}
            />
          )}

          {!mobile && (
            <button
              type="button"
              onClick={() => setIsOpen((current) => !current)}
              className={`flex h-10 w-10 items-center justify-center rounded-2xl border transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  : 'border-sky-100 bg-sky-50 text-slate-700 hover:bg-white'
              }`}
              aria-label="Toggle sidebar"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
                {isOpen ? (
                  <path d="m14.5 6.5-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="m9.5 6.5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                )}
              </svg>
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-2 px-3 py-4">
          {visibleMenuItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`sidebar-nav-item group flex items-center gap-3 rounded-2xl px-3 py-2.5 ${
                  isActive
                    ? isDark
                      ? 'bg-sky-500/15 text-white ring-1 ring-sky-400/20'
                      : 'bg-sky-50 text-slate-950 ring-1 ring-sky-200'
                    : isDark
                      ? 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      : 'text-slate-600 hover:bg-[#08112d] hover:text-white hover:shadow-[0_14px_28px_rgba(8,17,45,0.18)]'
                }`}
              >
                <div
                  className={`sidebar-nav-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                    isActive
                      ? isDark
                        ? 'border-sky-400/30 bg-sky-500/20 text-sky-100'
                      : 'border-sky-200 bg-white text-sky-700'
                      : isDark
                        ? 'border-slate-800 bg-slate-900 text-slate-300 group-hover:border-slate-700'
                        : 'border-sky-100 bg-white text-slate-500 group-hover:border-[#10214a] group-hover:bg-[#0f1b45] group-hover:text-white'
                  }`}
                >
                  <NavIcon>{item.icon}</NavIcon>
                </div>

                {!isExpanded && (
                  <span className="sidebar-nav-tooltip" role="tooltip">
                    {item.label}
                  </span>
                )}

                {isExpanded && (
                  <div className="sidebar-nav-copy min-w-0">
                    <p
                      className={`truncate text-[13px] font-medium ${
                        !isActive && !isDark ? 'group-hover:text-white' : ''
                      }`}
                    >
                      {item.label}
                    </p>
                    <p
                      className={`truncate text-[11px] ${
                        isActive
                          ? isDark
                            ? 'text-sky-100/80'
                            : 'text-sky-700/70'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500 group-hover:text-white/80'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                )}
              </Link>
            );
          })}

          {isCompleteExistingProject && (
            <Link
              href={APP_ROUTES.requirements}
              onClick={onNavigate}
              className={`sidebar-nav-item group flex items-center gap-3 rounded-2xl px-3 py-2.5 ${
                pathname === APP_ROUTES.requirements
                  ? isDark
                    ? 'bg-sky-500/15 text-white ring-1 ring-sky-400/20'
                    : 'bg-sky-50 text-slate-950 ring-1 ring-sky-200'
                  : isDark
                    ? 'bg-white/5 text-white ring-1 ring-white/10 hover:bg-slate-900'
                    : 'bg-white text-slate-950 ring-1 ring-sky-100 hover:bg-[#08112d] hover:text-white'
              }`}
            >
              <div
                className={`sidebar-nav-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                  pathname === APP_ROUTES.requirements
                    ? isDark
                      ? 'border-sky-400/30 bg-sky-500/20 text-sky-100'
                      : 'border-sky-200 bg-white text-sky-700'
                    : isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-100 group-hover:border-slate-600'
                      : 'border-sky-100 bg-sky-50 text-sky-700 group-hover:border-[#10214a] group-hover:bg-[#0f1b45] group-hover:text-white'
                }`}
              >
                <NavIcon>{iconMap.requirements}</NavIcon>
              </div>

              {!isExpanded && (
                <span className="sidebar-nav-tooltip" role="tooltip">
                  {activeProjectName}
                </span>
              )}

              {isExpanded && (
                <div className="sidebar-nav-copy min-w-0">
                  <p
                    className={`truncate text-[13px] font-medium ${
                      pathname !== APP_ROUTES.requirements && !isDark ? 'group-hover:text-white' : ''
                    }`}
                  >
                    {activeProjectName}
                  </p>
                </div>
              )}
            </Link>
          )}
        </nav>

        <div className={`border-t p-4 ${isDark ? 'border-slate-800' : 'border-sky-100'}`}>
          {isExpanded ? (
            <div className="relative">
              {isProfileMenuOpen && (
                <div className="absolute bottom-full left-0 right-0 z-40 mb-3">
                  {renderProfileMenu({
                    className: 'max-h-[min(70vh,32rem)] w-full overflow-y-auto',
                  })}
                </div>
              )}

              <div
                className={`rounded-3xl p-4 pr-16 ${
                  isDark
                    ? 'bg-white/5'
                    : 'border border-[#d9e3f2] bg-gradient-to-br from-[#f8fbff] via-white to-[#eef4fb] shadow-[0_18px_45px_rgba(148,163,184,0.16)]'
                }`}
              >
                <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-[#14213d]'}`}>Rectify AI</p>
                <p className={`mt-2 text-[11px] leading-5 ${isDark ? 'text-slate-400' : 'text-[#5b6b8a]'}`}>
                  Product automation workspace
                </p>
              </div>

              <div className="group absolute bottom-3 right-3">
                <button
                  id="tour-profile-button"
                  type="button"
                  onClick={() => setIsProfileMenuOpen((current) => !current)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-950 text-slate-100 shadow-[0_12px_24px_rgba(2,6,23,0.45)] group-hover:border-sky-400/40 group-hover:bg-slate-900'
                      : 'border-[#d9e3f2] bg-[#040b24] text-[#eef4ff] shadow-[0_12px_28px_rgba(15,23,42,0.2)] group-hover:border-[#c4d4ea] group-hover:bg-[#0a1538]'
                  }`}
                  aria-label="Open profile menu"
                >
                  <ProfileIcon />
                </button>

                <div
                  className={`pointer-events-none absolute bottom-12 right-0 z-30 rounded-xl px-3 py-1.5 opacity-0 transition duration-200 group-hover:opacity-100 ${
                    isDark
                      ? 'bg-slate-900 text-slate-100 shadow-[0_16px_30px_rgba(2,6,23,0.35)]'
                      : 'bg-[#040b24] text-white shadow-[0_16px_30px_rgba(15,23,42,0.2)]'
                  }`}
                >
                  <span className="text-[11px] font-medium">Profile</span>
                </div>

              </div>
            </div>
          ) : (
            <div className="group relative mx-auto">
              <button
                id="tour-profile-button-collapsed"
                type="button"
                onClick={() => setIsProfileMenuOpen((current) => !current)}
                className={`mx-auto flex h-10 w-10 items-center justify-center rounded-2xl border ${
                  isDark
                    ? 'border-slate-800 bg-slate-900 text-slate-100'
                    : 'border-[#d9e3f2] bg-[#040b24] text-[#eef4ff] shadow-[0_12px_28px_rgba(15,23,42,0.2)]'
                }`}
                aria-label="Open profile menu"
              >
                <ProfileIcon />
              </button>
              <div
                className={`pointer-events-none absolute bottom-12 left-1/2 z-30 -translate-x-1/2 rounded-xl px-3 py-1.5 opacity-0 transition duration-200 group-hover:opacity-100 ${
                  isDark
                    ? 'bg-slate-900 text-slate-100 shadow-[0_16px_30px_rgba(2,6,23,0.35)]'
                    : 'bg-[#040b24] text-white shadow-[0_16px_30px_rgba(15,23,42,0.2)]'
                }`}
              >
                <span className="text-[11px] font-medium">Profile</span>
              </div>

              {isProfileMenuOpen && (
                <div className="absolute bottom-12 left-0 z-40 w-72 max-w-[calc(100vw-2rem)]">
                  {renderProfileMenu({
                    className: 'max-h-[min(70vh,32rem)] w-full overflow-y-auto',
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
