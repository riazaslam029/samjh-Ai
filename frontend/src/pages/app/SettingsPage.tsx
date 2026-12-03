import React, { useEffect, useState } from 'react';
import { CheckCircle2, Server } from 'lucide-react';
import { PageTransition, UrduConceptBlock } from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';
import { api } from '@/services/api';

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { mode, setMode } = useTheme();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [academicLevel, setAcademicLevel] = useState(user?.academic_level || 'Undergraduate');
  const [coachStyle, setCoachStyle] = useState<'socratic' | 'step_by_step' | 'concise'>(
    user?.coach_style || 'socratic'
  );
  const [urduAssist, setUrduAssist] = useState<boolean>(user?.urdu_assist_enabled ?? true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(user?.reduced_motion ?? false);
  const [themePref, setThemePref] = useState<ThemeMode>(mode);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState<{
    status: string;
    database: string;
    ai_provider: string;
    gemini_configured: boolean;
  } | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => null);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({
        full_name: fullName,
        academic_level: academicLevel,
        coach_style: coachStyle,
        urdu_assist_enabled: urduAssist,
        reduced_motion: reducedMotion,
        theme_preference: themePref,
      });
      setMode(themePref);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="max-w-3xl space-y-6">
      <div className="margin-line">
        <p className="eyebrow-s">Coach &amp; Account Preferences</p>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Customize your Samajhai coaching style, bilingual Urdu support, appearance, and accessibility preferences.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="panel-card-ink p-6 space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Academic Level
            </label>
            <input
              type="text"
              value={academicLevel}
              onChange={(e) => setAcademicLevel(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Theme Mode
            </label>
            <select
              value={themePref}
              onChange={(e) => {
                const v = e.target.value as ThemeMode;
                setThemePref(v);
                setMode(v);
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
            >
              <option value="light">Light (Default)</option>
              <option value="dark">Dark (Midnight Ink)</option>
              <option value="system">System Preference</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              AI Coaching Style
            </label>
            <select
              value={coachStyle}
              onChange={(e) => setCoachStyle(e.target.value as typeof coachStyle)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
            >
              <option value="socratic">Socratic (Guided Questions)</option>
              <option value="step_by_step">Step-by-Step Worked Examples</option>
              <option value="concise">Concise Exam Summary</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold">Enable Urdu Conceptual Bridges (Noto Nastaliq Urdu)</p>
              <p className="text-xs text-[var(--text-muted)]">
                Display optional Urdu intuition summaries alongside English technical explanations.
              </p>
            </div>
            <input
              type="checkbox"
              checked={urduAssist}
              onChange={(e) => setUrduAssist(e.target.checked)}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold">Minimize Interface Motion</p>
              <p className="text-xs text-[var(--text-muted)]">
                Pairs with system prefers-reduced-motion accessibility rules.
              </p>
            </div>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
        </div>

        {urduAssist && (
          <UrduConceptBlock
            text="سمجھائی آپ کے لیے مشکل تصورات کو آسان اور واضح مثالوں میں بیان کرتا ہے۔"
            title="Live Urdu Typography Preview"
          />
        )}

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent-text)]">
              <CheckCircle2 className="h-4 w-4" />
              Preferences saved
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {health && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-start gap-3">
          <Server className="h-4 w-4 text-[var(--brand-primary)] mt-0.5 shrink-0" />
          <div className="text-xs space-y-1 text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">
              Platform Runtime Status: {health.status.toUpperCase()}
            </p>
            <p>
              Database: {health.database} · AI Engine:{' '}
              {health.gemini_configured
                ? 'Google Gemini API (Live)'
                : 'Deterministic Local Extraction Fallback (Set GEMINI_API_KEY in .env for Gemini)'}
            </p>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
