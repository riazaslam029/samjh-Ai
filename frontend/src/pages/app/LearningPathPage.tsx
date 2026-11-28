import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, Compass, Sparkles } from 'lucide-react';
import {
  AnimatedProgressBar,
  PageTransition,
  SkeletonBlock,
} from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { Course, LearningPath } from '@/types/api';

export function LearningPathPage() {
  const navigate = useNavigate();
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [courses, setCourses] = useState<Record<number, Course>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [lp, cs] = await Promise.all([api.listLearningPaths(), api.listCourses()]);
        setPaths(lp);
        const map: Record<number, Course> = {};
        cs.forEach((c) => {
          map[c.id] = c;
        });
        setCourses(map);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleToggle = async (pathId: number, activityId: number, nextDone: boolean) => {
    const updated = await api.toggleActivity(activityId, nextDone);
    setPaths((prev) =>
      prev.map((p) =>
        p.id !== pathId
          ? p
          : {
              ...p,
              activities: p.activities.map((a) => (a.id === activityId ? updated : a)),
            }
      )
    );
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
            Personalized Learning Paths
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Prioritized around your weakest concepts and prerequisite gaps. Completion reflects your explicit progress.
          </p>
        </div>
        <Link
          to="/app/assessments"
          className="self-start rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
        >
          Retest to Recalibrate
        </Link>
      </div>

      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : paths.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <Compass className="mx-auto h-8 w-8 text-[var(--brand-primary)]" />
          <p className="font-heading text-lg font-bold">No adaptive roadmap generated yet</p>
          <p className="text-sm text-[var(--text-secondary)]">
            Upload course material and take a diagnostic assessment to build your prioritized roadmap.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {paths.map((path) => {
            const doneCount = path.activities.filter((a) => a.is_completed).length;
            const total = path.activities.length || 1;
            const course = courses[path.course_id];
            return (
              <div
                key={path.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] space-y-5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--brand-primary)]">
                      {course ? `${course.code ? `${course.code} · ` : ''}${course.title}` : `Course #${path.course_id}`}
                    </p>
                    <h2 className="font-heading text-xl font-bold">{path.title}</h2>
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                    {doneCount} / {path.activities.length} steps completed
                  </span>
                </div>

                <AnimatedProgressBar
                  value={(doneCount / total) * 100}
                  color="var(--samajhai-teal)"
                />

                <div className="space-y-3">
                  {path.activities.map((act) => (
                    <div
                      key={act.id}
                      className={`rounded-xl border p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        act.is_completed
                          ? 'border-[var(--status-strong-border)] bg-[var(--status-strong-bg)]/40'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggle(path.id, act.id, !act.is_completed)}
                          aria-label={`Mark ${act.topic_title} ${act.is_completed ? 'incomplete' : 'complete'}`}
                          className="mt-0.5 text-[var(--brand-primary)] cursor-pointer shrink-0"
                        >
                          {act.is_completed ? (
                            <CheckCircle2 className="h-5 w-5 text-[var(--samajhai-teal)]" />
                          ) : (
                            <Circle className="h-5 w-5 text-[var(--text-muted)]" />
                          )}
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
                              #{act.priority_rank}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                act.priority_level === 'high'
                                  ? 'bg-[var(--status-attention-bg)] text-[var(--status-attention-text)]'
                                  : act.priority_level === 'medium'
                                    ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                                    : 'bg-[var(--status-strong-bg)] text-[var(--status-strong-text)]'
                              }`}
                            >
                              {act.priority_level} priority
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] tabular-nums">
                              <Clock className="h-3 w-3" />
                              {act.estimated_minutes} min
                            </span>
                          </div>
                          <p
                            className={`mt-1 font-heading text-sm font-bold ${
                              act.is_completed ? 'line-through opacity-75' : ''
                            }`}
                          >
                            {act.suggested_activity}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{act.reason}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/app/practice?topicId=${act.topic_id}`)}
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                        Open Practice
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
