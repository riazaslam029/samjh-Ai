import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import type { MasteryLevel } from '@/types/api';

export function PageTransition({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  value,
  color = 'var(--brand-primary)',
  height = 'h-2',
  label,
}: {
  value: number;
  color?: string;
  height?: string;
  label?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)] ${height}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={prefersReduced ? { width: `${clamped}%` } : { width: '0%' }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

const MASTERY_STYLES: Record<
  MasteryLevel,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  strong: {
    label: 'Strong',
    bg: 'var(--status-strong-bg)',
    text: 'var(--status-strong-text)',
    border: 'var(--status-strong-border)',
    dot: 'var(--samajhai-teal)',
  },
  developing: {
    label: 'Developing',
    bg: 'var(--status-developing-bg)',
    text: 'var(--status-developing-text)',
    border: 'var(--status-developing-border)',
    dot: 'var(--samajhai-indigo)',
  },
  needs_attention: {
    label: 'Needs Attention',
    bg: 'var(--status-attention-bg)',
    text: 'var(--status-attention-text)',
    border: 'var(--status-attention-border)',
    dot: '#D97706',
  },
  not_assessed: {
    label: 'Not Enough Data',
    bg: 'var(--status-neutral-bg)',
    text: 'var(--status-neutral-text)',
    border: 'var(--status-neutral-border)',
    dot: 'var(--samajhai-slate)',
  },
};

export function MasteryBadge({
  level,
  score,
}: {
  level: MasteryLevel;
  score?: number | null;
}) {
  const style = MASTERY_STYLES[level] || MASTERY_STYLES.not_assessed;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums border"
      style={{
        backgroundColor: style.bg,
        color: style.text,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: style.dot }}
      />
      <span>{style.label}</span>
      {typeof score === 'number' && level !== 'not_assessed' && (
        <span className="opacity-85">· {Math.round(score)}%</span>
      )}
    </span>
  );
}

export function SkeletonBlock({ className = 'h-24 w-full' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[var(--bg-surface-subtle)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} mode`}
      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
    >
      {resolvedTheme === 'light' ? (
        <Moon className="h-4 w-4 text-[var(--brand-primary)]" />
      ) : (
        <Sun className="h-4 w-4 text-[var(--brand-accent)]" />
      )}
      {!compact && <span>{resolvedTheme === 'light' ? 'Dark' : 'Light'}</span>}
    </button>
  );
}

export function UrduConceptBlock({
  text,
  title = 'Conceptual Clarity (اردو)',
}: {
  text: string;
  title?: string;
}) {
  if (!text) return null;
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4">
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[var(--brand-accent-text)]">
        <span>{title}</span>
        <span className="rounded-full bg-[var(--brand-accent-soft)] px-2 py-0.5 text-[11px]">
          Samajh Bridge
        </span>
      </div>
      <p className="font-urdu text-base text-[var(--text-primary)]">{text}</p>
    </div>
  );
}
