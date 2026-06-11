'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveSignup } from '../../lib/auth';
import { APP_ROUTES } from '../../lib/routes';

const inputClass =
  'w-full border-0 border-b-2 border-sky-300 bg-transparent px-1 py-3 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-violet-500';
const inputErrorClass = 'border-rose-400 bg-rose-50/40 focus:border-rose-500';
const authLinkClass =
  'relative inline-flex font-bold text-violet-600 transition-colors duration-200 after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-[linear-gradient(90deg,#00a9ee,#a855f7)] after:transition-transform after:duration-300 hover:text-sky-600 hover:after:scale-x-100';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
    setFieldErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const nextFieldErrors = {};

    if (!form.name.trim()) {
      nextFieldErrors.name = 'Name is required.';
    }

    if (!form.email.trim()) {
      nextFieldErrors.email = 'Email address is required.';
    }

    if (!form.password.trim()) {
      nextFieldErrors.password = 'Password is required.';
    }

    if (!form.confirmPassword.trim()) {
      nextFieldErrors.confirmPassword = 'Please confirm your password.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Please fill all fields.');
      return;
    }

    if (form.password.length < 6) {
      setFieldErrors({ password: 'Password must be at least 6 characters.' });
      setError('Password must be at least 6 characters.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const result = await saveSignup({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (!result.ok) {
        setError(result.message || 'Signup failed.');
        return;
      }

      setTimeout(() => {
        router.push(APP_ROUTES.login);
      }, 600);
    } catch (requestError) {
      setError(requestError.message || 'Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <section className="flex min-h-dvh w-full overflow-hidden bg-white shadow-[0_28px_80px_rgba(83,51,173,0.22)]">
        <WelcomePanel title="Create Account" subtitle="Sign up to continue" />

        <aside className="flex min-h-dvh flex-1 items-center justify-center bg-white px-8 py-10 sm:px-12">
          <div className="w-full max-w-sm">
            <p className="text-lg font-semibold leading-7 text-slate-500">
              Hello !
              <br />
              <span className="bg-gradient-to-r from-violet-500 to-sky-500 bg-clip-text text-transparent">
                Welcome
              </span>
            </p>

            <h1 className="mt-8 text-center text-lg font-semibold text-slate-800">
              <span className="text-violet-600">Signup</span> Your Account
            </h1>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <FieldError message={fieldErrors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  className={`${inputClass} ${fieldErrors.name ? inputErrorClass : ''}`}
                  placeholder="Name"
                  aria-invalid={Boolean(fieldErrors.name)}
                />
              </FieldError>
              <FieldError message={fieldErrors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  className={`${inputClass} ${fieldErrors.email ? inputErrorClass : ''}`}
                  placeholder="Email Address"
                  aria-invalid={Boolean(fieldErrors.email)}
                />
              </FieldError>
              <FieldError message={fieldErrors.password}>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => updateField('password', event.target.value)}
                  className={`${inputClass} ${fieldErrors.password ? inputErrorClass : ''}`}
                  placeholder="Password"
                  aria-invalid={Boolean(fieldErrors.password)}
                />
              </FieldError>
              <FieldError message={fieldErrors.confirmPassword}>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                  className={`${inputClass} ${fieldErrors.confirmPassword ? inputErrorClass : ''}`}
                  placeholder="Confirm Password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                />
              </FieldError>

              {error && (
                <ErrorMessage>{error}</ErrorMessage>
              )}

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full bg-[linear-gradient(100deg,#00a9ee,#a855f7)] text-sm font-extrabold tracking-[0.32em] text-white shadow-[0_16px_34px_rgba(59,130,246,0.24)] transition hover:brightness-95 disabled:opacity-60"
              >
                {loading ? 'WAIT...' : 'SUBMIT'}
              </button>
            </form>

            <p className="mt-5 text-center text-[11px] font-semibold text-slate-500">
              Already have account?{' '}
              <Link href={APP_ROUTES.login} className={authLinkClass}>
                Login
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
        <h2 className="text-4xl font-light">{title}</h2>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.36em] text-white/70">
          {subtitle}
        </p>
        <p className="absolute bottom-10 text-xs font-extrabold uppercase tracking-[0.34em] text-slate-500">
          www.yoursite.com
        </p>
      </div>
    </div>
  );
}
