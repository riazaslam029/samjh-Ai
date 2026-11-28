import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageTransition, SkeletonBlock } from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { ProgressOverview } from '@/types/api';

export function AnalyticsPage() {
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setOverview(await api.getProgressOverview());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-64" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  const timelineData = (overview?.attempt_timeline ?? []).map((a, idx) => ({
    name: `#${idx + 1}`,
    accuracy: a.score_percent,
    correct: a.correct_count,
  }));

  const distData = [
    { name: 'Strong', count: overview?.mastery_distribution.strong ?? 0 },
    { name: 'Developing', count: overview?.mastery_distribution.developing ?? 0 },
    { name: 'Needs Attention', count: overview?.mastery_distribution.needs_attention ?? 0 },
    { name: 'Not Assessed', count: overview?.mastery_distribution.not_assessed ?? 0 },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Progress Analytics</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Evidence-based assessment trajectory and topic distribution across your courses. Note that
          recent assessment gains measure short-term understanding distinct from long-term retention.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-heading text-lg font-bold mb-4">Attempt Accuracy Over Time</h2>
          {timelineData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    stroke="#6857F5"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#27C6B4' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Complete at least one assessment to plot your accuracy curve.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
          <h2 className="font-heading text-lg font-bold mb-4">Topic Mastery Distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#27C6B4" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-heading text-lg font-bold mb-4">Verified Learning Log</h2>
        {overview && overview.recent_events.length > 0 ? (
          <div className="space-y-2.5">
            {overview.recent_events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs"
              >
                <span className="font-medium text-[var(--text-primary)]">{ev.notes}</span>
                <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">No learning events recorded yet.</p>
        )}
      </div>
    </PageTransition>
  );
}
