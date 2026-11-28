import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Compass,
  FileText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnimatedProgressBar,
  MasteryBadge,
  PageTransition,
  SkeletonBlock,
} from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import type { Course, ProgressOverview } from '@/types/api';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, cs] = await Promise.all([api.getProgressOverview(), api.listCourses()]);
      setOverview(ov);
      setCourses(cs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLoadSample = async () => {
    setSampleLoading(true);
    try {
      await api.loadSampleCourse();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample course.');
    } finally {
      setSampleLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-24" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  const isBrandNew = (overview?.total_courses ?? 0) === 0;
  const chartData = (overview?.attempt_timeline ?? []).map((item, idx) => ({
    label: `Attempt ${idx + 1}`,
    score: item.score_percent,
    date: new Date(item.completed_at).toLocaleDateString(),
  }));

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
            Welcome back, {user?.full_name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Every metric below comes directly from your uploaded materials and verified assessment attempts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/app/uploads"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
          >
            Upload Material
          </Link>
          <Link
            to="/app/courses"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            Manage Courses
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-[var(--status-attention-bg)] p-4 text-sm text-[var(--status-attention-text)]">
          {error}
        </div>
      )}

      {isBrandNew ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-[var(--shadow-sm)]">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand-primary)]">
              <Sparkles className="h-3.5 w-3.5" />
              First-Run Onboarding
            </span>
            <h2 className="font-heading text-2xl font-bold">
              Ready to map your first course and uncover real knowledge gaps?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Samajhai never invents synthetic progress stats. Create your own course and upload a
              lecture PDF, or load our labeled sample Linear Algebra course with a pre-built PDF
              and diagnostic baseline to explore right away.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/app/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
              >
                Create Your First Course
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={sampleLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer disabled:opacity-60"
              >
                <Compass className="h-4 w-4 text-[var(--brand-accent)]" />
                {sampleLoading ? 'Loading Sample Course...' : 'Load Sample Course & PDF'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Single-Surface Hairline KPI Bar */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
              {[
                {
                  label: 'Active Courses',
                  value: String(overview?.total_courses ?? 0),
                  sub: `${overview?.total_topics ?? 0} mapped topics`,
                  icon: BookOpen,
                },
                {
                  label: 'Uploaded Materials',
                  value: String(overview?.total_documents ?? 0),
                  sub: 'Page-indexed PDFs',
                  icon: FileText,
                },
                {
                  label: 'Verified Assessments',
                  value: String(overview?.total_attempts ?? 0),
                  sub: 'Saved attempt records',
                  icon: ClipboardCheck,
                },
                {
                  label: 'Measured Mastery',
                  value:
                    overview?.overall_mastery !== null && overview?.overall_mastery !== undefined
                      ? `${overview.overall_mastery}%`
                      : 'Not enough data',
                  sub: `${overview?.mastery_distribution.strong ?? 0} strong · ${overview?.mastery_distribution.needs_attention ?? 0} gaps`,
                  icon: TrendingUp,
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="p-5 sm:p-6">
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <span className="text-xs font-semibold">{stat.label}</span>
                      <Icon className="h-4 w-4 text-[var(--brand-primary)]" />
                    </div>
                    <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{stat.sub}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recommended Next + Progress Chart */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand-accent-text)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Recommended Next Step
                </div>
                <h2 className="font-heading text-xl font-bold">
                  {overview?.recommended_next.action}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {overview?.recommended_next.rationale}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {overview?.recommended_next.topic_id ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/app/practice?topicId=${overview.recommended_next.topic_id}`)
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer"
                  >
                    Start Targeted Practice
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Link
                    to="/app/assessments"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                  >
                    Take Diagnostic
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Link
                  to="/app/learning-path"
                  className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                >
                  View Full Roadmap
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-heading text-lg font-bold">Assessment Score Trajectory</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Real performance across saved diagnostic and retest attempts
                  </p>
                </div>
                <Link
                  to="/app/analytics"
                  className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  Detailed Analytics
                </Link>
              </div>

              {chartData.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="dashScoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6857F5" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#6857F5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#6857F5"
                        strokeWidth={2.5}
                        fill="url(#dashScoreGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] text-center p-6">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">No assessment attempts yet</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Complete a diagnostic assessment to begin plotting verified mastery growth.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Weakest Concepts + Active Courses */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold">Priority Knowledge Gaps</h2>
                <Link to="/app/mastery" className="text-xs font-semibold text-[var(--brand-primary)]">
                  All Concepts
                </Link>
              </div>
              {overview && overview.weakest_concepts.length > 0 ? (
                <div className="space-y-3">
                  {overview.weakest_concepts.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-heading text-sm font-bold">{m.topic_title}</p>
                        <MasteryBadge level={m.mastery_level} score={m.accuracy_percent} />
                      </div>
                      <AnimatedProgressBar
                        value={m.accuracy_percent}
                        color={m.mastery_level === 'developing' ? 'var(--brand-primary)' : '#D97706'}
                      />
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span>{m.questions_attempted} questions assessed</span>
                        <button
                          type="button"
                          onClick={() => navigate(`/app/practice?topicId=${m.topic_id}`)}
                          className="font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                        >
                          Practice now →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  No weak concepts flagged yet. Take a diagnostic assessment once your materials are uploaded.
                </p>
              )}
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold">Your Courses</h2>
                <Link to="/app/courses" className="text-xs font-semibold text-[var(--brand-primary)]">
                  Manage
                </Link>
              </div>
              <div className="space-y-3">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--brand-primary)]">
                          {course.code || course.subject}
                        </span>
                        {course.is_sample && (
                          <span className="rounded-full bg-[var(--brand-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-accent-text)]">
                            Sample Course
                          </span>
                        )}
                      </div>
                      <p className="font-heading text-sm font-bold truncate mt-0.5">
                        {course.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                        {course.document_count} PDF(s) · {course.topic_count} topics
                        {course.average_mastery !== null ? ` · ${course.average_mastery}% mastery` : ''}
                      </p>
                    </div>
                    <Link
                      to={`/app/topic-map?courseId=${course.id}`}
                      className="shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-subtle)]"
                    >
                      Open Map
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
}
