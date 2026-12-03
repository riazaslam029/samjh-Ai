import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Lock, Mail, User as UserIcon } from 'lucide-react';
import { SamajhaiLogo } from '@/components/brand/SamajhaiLogo';
import { PageTransition, ThemeToggle } from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/services/api';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [academicLevel, setAcademicLevel] = useState('Undergraduate');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register, loginDemo } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await register({
          email: email.trim(),
          full_name: fullName.trim(),
          password,
          academic_level: academicLevel,
        });
      } else {
        await login(email.trim(), password);
      }
      navigate('/app/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not connect to Samajhai server. Please verify the backend is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDemo();
      navigate('/app/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid-paper flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between bg-gradient-to-b from-[#111827] via-[#171f36] to-[#1e264d] p-12 text-[#F7F8FC] border-r border-white/10">
        <div className="flex items-center justify-between">
          <Link to="/">
            <SamajhaiLogo tone="dark-bg" size="lg" animated />
          </Link>
          <span className="editorial-badge border border-white/20 bg-white/10 text-[#27C6B4]">
            Live Neon + FastAPI
          </span>
        </div>

        <div className="space-y-6 max-w-md">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#27C6B4]">
            Your Personal AI Learning Coach
          </p>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight text-[#F7F8FC] leading-[1.1]">
            Don&apos;t Just Learn. <span className="text-[#927BFF]">Understand.</span>
          </h1>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            Upload your real lecture PDFs, measure conceptual accuracy topic-by-topic, and close
            your knowledge gaps with evidence-driven coaching.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-[#E7E9F2]">
            {[
              'Page-referenced topic maps from your own materials',
              'Deterministic knowledge-gap classification (never AI guesses)',
              'Adaptive roadmaps and before/after retest tracking',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#27C6B4] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#94A3B8]">
          Samajh (سمجھ) + AI — Built for university clarity worldwide.
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <SamajhaiLogo size="md" />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <Link to="/" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              Back to Home
            </Link>
            <ThemeToggle compact />
          </div>
        </div>

        <PageTransition className="mx-auto w-full max-w-md py-10">
          <div className="panel-card-ink p-7 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <span className="editorial-badge bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                Student Workspace Access
              </span>
              <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                v1.0
              </span>
            </div>
            <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Create account
              </button>
            </div>

            <h2 className="font-heading text-2xl font-extrabold text-[var(--text-primary)]">
              {mode === 'signin' ? 'Welcome back' : 'Start understanding deeply'}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {mode === 'signin'
                ? 'Sign in to continue your adaptive learning path.'
                : 'Create your student account to upload notes and track mastery.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-amber-500/30 bg-[var(--status-attention-bg)] px-4 py-3 text-xs font-medium text-[var(--status-attention-text)]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                      <input
                        id="fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Amina Tariq"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="academicLevel"
                      className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                    >
                      Academic level
                    </label>
                    <select
                      id="academicLevel"
                      value={academicLevel}
                      onChange={(e) => setAcademicLevel(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                    >
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Graduate / Master's">Graduate / Master&apos;s</option>
                      <option value="A-Levels / High School">A-Levels / High School</option>
                      <option value="Self-Directed Learner">Self-Directed Learner</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full hero-cta-primary justify-center !py-3 !rounded-xl"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign in to Samajhai'
                    : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span className="font-mono text-[11px] uppercase">or explore immediately</span>
              <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full hero-cta-secondary justify-center !py-2.5 !rounded-xl !text-xs"
            >
              <Compass className="h-4 w-4 text-[var(--brand-accent)]" />
              Enter Labeled Demo Student Account (Sample Course Included)
            </button>
          </div>
        </PageTransition>

        <p className="text-center text-xs text-[var(--text-muted)]">
          Protected with bcrypt hashing and scoped user data isolation.
        </p>
      </div>
    </div>
  );
}
