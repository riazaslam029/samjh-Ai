import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import {
  AnimatedProgressBar,
  MasteryBadge,
  PageTransition,
  SkeletonBlock,
} from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { MasteryLevel, TopicMastery } from '@/types/api';

export function MasteryPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<TopicMastery[]>([]);
  const [filter, setFilter] = useState<'all' | MasteryLevel>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.listAllMastery();
        setRows(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = rows.filter((r) => filter === 'all' || r.mastery_level === filter);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="margin-line">
          <p className="eyebrow-s">Evidence Threshold Engine</p>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Knowledge Mastery</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Transparent, deterministic topic classification calculated from your actual assessment attempts.
          </p>
        </div>
        <Link to="/app/assessments" className="saas-btn primary self-start">
          Run Diagnostic Check
        </Link>
      </div>

      {/* Methodology Note */}
      <div className="panel-card p-4 flex items-start gap-3">
        <Info className="h-4 w-4 text-[var(--brand-primary)] mt-0.5 shrink-0" />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Product Scoring Rules:</strong> Strong
          (80–100%), Developing (50–79%), Needs Attention (&lt;50%). Topics with fewer than 2
          assessed questions display <em>Not Enough Data</em> instead of a misleading percentage.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All'],
            ['needs_attention', 'Needs Attention'],
            ['developing', 'Developing'],
            ['strong', 'Strong'],
            ['not_assessed', 'Not Enough Data'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === key
                ? 'bg-[var(--brand-primary)] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--brand-primary)]" />
          <p className="font-heading text-base font-bold">No topic mastery records in this view</p>
          <p className="text-xs text-[var(--text-muted)]">
            Complete an assessment on any course to measure conceptual understanding.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`kpi-card ${
                item.mastery_level === 'strong'
                  ? 'k-teal'
                  : item.mastery_level === 'developing'
                    ? 'k-indigo'
                    : item.mastery_level === 'needs_attention'
                      ? 'k-amber'
                      : 'k-violet'
              } p-5 space-y-3`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">{item.chapter_title || 'Course Topic'}</p>
                  <h2 className="font-heading text-base font-bold">{item.topic_title}</h2>
                </div>
                <MasteryBadge
                  level={item.mastery_level}
                  score={item.evidence_sufficient ? item.accuracy_percent : null}
                />
              </div>

              <AnimatedProgressBar
                value={item.evidence_sufficient ? item.accuracy_percent : 0}
                color={
                  item.mastery_level === 'strong'
                    ? 'var(--samajhai-teal)'
                    : item.mastery_level === 'developing'
                      ? 'var(--brand-primary)'
                      : '#D97706'
                }
              />

              <p className="text-xs text-[var(--text-secondary)]">{item.classification_reason}</p>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
                <span>
                  {item.correct_answers}/{item.questions_attempted} correct · Difficulty-adj:{' '}
                  {item.evidence_sufficient ? `${item.difficulty_adjusted_score}%` : 'N/A'}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(`/app/practice?topicId=${item.topic_id}`)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Practice
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
