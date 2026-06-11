'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { APP_ROUTES } from '../../lib/routes';
import { getCurrentUser, isLoggedIn, saveLogin } from '../../lib/auth';

const TOUR_TRIGGER_KEY = 'rectify-start-home-tour';
const inputClass =
  'w-full border-0 border-b-2 border-sky-300 bg-transparent px-1 py-3 text-sm font-medium tracking-[0.18em] text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-violet-500';
const inputErrorClass = 'border-rose-400 bg-rose-50/40 focus:border-rose-500';
const authLinkClass =
  'relative inline-flex font-bold text-violet-600 transition-colors duration-200 after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-[linear-gradient(90deg,#00a9ee,#a855f7)] after:transition-transform after:duration-300 hover:text-sky-600 hover:after:scale-x-100';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      router.replace(APP_ROUTES.overview);
      return;
    }

    const storedUser = getCurrentUser();
    if (storedUser?.email) {
      setEmail(storedUser.email);
    }
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const nextFieldErrors = {};

    if (!email.trim()) {
      nextFieldErrors.email = 'Email address is required.';
    }

    if (!password.trim()) {
      nextFieldErrors.password = 'Password is required.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Please fill all fields.');
      return;
    }

    setLoading(true);

    try {
      const result = await saveLogin(email.trim().toLowerCase(), password);

      if (!result.ok) {
        setError(result.message || 'Email or password is incorrect.');
        return;
      }

      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('activeProject');
        window.sessionStorage.setItem(TOUR_TRIGGER_KEY, '1');
      }

      setTimeout(() => {
        router.push(APP_ROUTES.overview);
      }, 600);
    } catch (requestError) {
      setError(requestError.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <section className="flex min-h-dvh w-full overflow-hidden bg-white shadow-[0_28px_80px_rgba(83,51,173,0.22)]">
        <WelcomePanel title="Welcome Page" subtitle="Sign in to your account" />

        <aside className="flex min-h-dvh flex-1 items-center justify-center bg-white px-8 py-10 sm:px-12">
          <div className="w-full max-w-sm">
            <p className="text-lg font-semibold leading-7 text-slate-500">
              Hello !
              <br />
              <span className="bg-gradient-to-r from-violet-500 to-sky-500 bg-clip-text text-transparent">
                Good Morning
              </span>
            </p>
            <div className="mt-4 h-7">
              <p className="text-sm font-bold text-slate-700">
                Welcome back to Rectify AI
              </p>
            </div>

            <h1 className="mt-9 text-center text-lg font-semibold text-slate-800">
              <span className="text-violet-600">Login</span> Your Account
            </h1>

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <FieldError message={fieldErrors.email}>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                    setFieldErrors((current) => ({ ...current, email: '' }));
                  }}
                  className={`${inputClass} ${fieldErrors.email ? inputErrorClass : ''}`}
                  placeholder="Email Address"
                  aria-invalid={Boolean(fieldErrors.email)}
                />
              </FieldError>

              <FieldError message={fieldErrors.password}>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                    setFieldErrors((current) => ({ ...current, password: '' }));
                  }}
                  className={`${inputClass} ${fieldErrors.password ? inputErrorClass : ''}`}
                  placeholder="Password"
                  aria-invalid={Boolean(fieldErrors.password)}
                />
              </FieldError>

              <div className="flex justify-end text-[11px] font-semibold text-slate-500">
                <Link href={APP_ROUTES.signup} className={authLinkClass}>
                  Need an account?
                </Link>
              </div>

              {error && (
                <ErrorMessage>{error}</ErrorMessage>
              )}

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full bg-[linear-gradient(100deg,#00a9ee,#a855f7)] text-sm font-extrabold tracking-[0.32em] text-white shadow-[0_16px_34px_rgba(59,130,246,0.24)] transition hover:brightness-95 disabled:opacity-60"
              >
                {loading ? 'WAIT...' : 'LOGIN'}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] font-semibold text-slate-500">
              Do not have an account?{' '}
              <Link href={APP_ROUTES.signup} className={authLinkClass}>
                Create Account
              </Link>
            </p>
          </div>
        </aside>
      </section>
    </AuthShell>
  );
}

function FieldError({ children, message }) {
  return (
    <label className="block">
      {children}
      {message && <span className="mt-2 block text-xs font-semibold text-rose-600">{message}</span>}
    </label>
  );
}

function ErrorMessage({ children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 shadow-[0_10px_24px_rgba(244,63,94,0.10)]">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[11px] text-rose-700">
        !
      </span>
      <p>{children}</p>
    </div>
  );
}

function AuthShell({ children }) {
  return (
    <main className="relative flex min-h-dvh w-full items-stretch justify-center overflow-hidden bg-[linear-gradient(135deg,#f6f0ff_0%,#eef9ff_46%,#ffffff_100%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(168,85,247,0.18),transparent_28%),radial-gradient(circle_at_82%_82%,rgba(14,165,233,0.16),transparent_30%)]" />
      <div className="absolute inset-0 opacity-55 [background-image:linear-gradient(45deg,rgba(168,85,247,0.10)_1px,transparent_1px),linear-gradient(-45deg,rgba(14,165,233,0.08)_1px,transparent_1px)] [background-size:44px_44px]" />
      <div className="relative flex min-h-dvh w-full justify-center">{children}</div>
    </main>
  );
}

function WelcomePanel({ title, subtitle }) {
  return (
    <div className="relative hidden min-h-dvh flex-1 overflow-hidden bg-[linear-gradient(140deg,#16c4f3_0%,#6f6af4_48%,#b35af4_100%)] lg:block">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(255,255,255,0.26),transparent_22%),radial-gradient(circle_at_78%_78%,rgba(14,165,233,0.58),transparent_12%)]" />
      <div className="absolute left-[-12%] top-[16%] h-72 w-[34rem] rotate-12 rounded-[50%] bg-white/12" />
      <div className="absolute bottom-[-9rem] left-[-4rem] h-72 w-[38rem] rounded-[55%_45%_0_0] bg-white" />
      <div className="absolute bottom-20 left-20 h-64 w-72 rotate-[-24deg] rounded-[42%_58%_54%_46%/46%_46%_54%_54%] bg-[linear-gradient(145deg,rgba(104,74,232,0.96),rgba(0,169,238,0.72))]" />
      <div className="absolute right-10 top-14 h-44 w-56 rotate-[24deg] rounded-[45%_55%_50%_50%] bg-white/12" />
      <div className="absolute left-[42%] top-[22%] h-20 w-20 rounded-full bg-[linear-gradient(135deg,#00d1f6,#b45cf6)]" />
      <div className="absolute bottom-24 right-12 h-12 w-12 rounded-full bg-[linear-gradient(135deg,#13c4ec,#b65af2)]" />

      <div className="relative z-10 flex h-full min-h-dvh flex-col items-center justify-center px-10 text-center text-white">
        <h2 className="login-panel-typewriter text-4xl font-light">{title}</h2>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.36em] text-white/70">
          {subtitle}
        </p>
        <div className="mt-10 flex w-full max-w-md items-center gap-4 rounded-2xl bg-white/90 px-5 py-4 text-left shadow-[0_18px_45px_rgba(66,40,160,0.22)] backdrop-blur-md">
          <p className="login-prompt-typewriter min-w-0 flex-1 text-sm font-extrabold text-slate-950">
            Login to build product flows.
          </p>
          <button
            type="button"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-950 text-2xl leading-none text-white shadow-[0_10px_24px_rgba(15,23,42,0.22)]"
            aria-label="Login prompt"
          >
            &uarr;
          </button>
        </div>
      </div>
    </div>
  );
}
