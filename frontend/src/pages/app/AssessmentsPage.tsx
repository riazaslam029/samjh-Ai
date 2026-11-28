import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Plus, RefreshCw, XCircle } from 'lucide-react';
import {
  AnimatedProgressBar,
  MasteryBadge,
  PageTransition,
  SkeletonBlock,
} from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { Assessment, AttemptResult, Course } from '@/types/api';

export function AssessmentsPage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [confidenceMap, setConfidenceMap] = useState<Record<number, number>>({});
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null);

  const [assessType, setAssessType] = useState<'diagnostic' | 'retest' | 'targeted'>('diagnostic');
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const cs = await api.listCourses();
        setCourses(cs);
        const qp = Number(searchParams.get('courseId'));
        setSelectedCourseId(cs.find((c) => c.id === qp)?.id ?? cs[0]?.id ?? null);
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]);

  const loadAssessments = async (cid: number) => {
    const list = await api.listCourseAssessments(cid);
    setAssessments(list);
  };

  useEffect(() => {
    if (selectedCourseId) {
      loadAssessments(selectedCourseId);
      setActiveAssessment(null);
      setAttemptResult(null);
    }
  }, [selectedCourseId]);

  const handleGenerate = async () => {
    if (!selectedCourseId) return;
    setGenerating(true);
    setError('');
    try {
      const created = await api.generateAssessment({
        course_id: selectedCourseId,
        assessment_type: assessType,
        difficulty,
        question_count: 6,
      });
      await loadAssessments(selectedCourseId);
      startAssessment(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const startAssessment = (a: Assessment) => {
    setActiveAssessment(a);
    setAttemptResult(null);
    setSelectedAnswers({});
    const initialConf: Record<number, number> = {};
    a.questions.forEach((q) => {
      initialConf[q.id] = 3;
    });
    setConfidenceMap(initialConf);
  };

  const handleSubmit = async () => {
    if (!activeAssessment) return;
    const answers = activeAssessment.questions
      .filter((q) => selectedAnswers[q.id])
      .map((q) => ({
        question_id: q.id,
        submitted_answer: selectedAnswers[q.id],
        confidence_level: confidenceMap[q.id] ?? 3,
      }));

    if (answers.length < activeAssessment.questions.length) {
      setError('Please answer every question before submitting your diagnostic.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.submitAssessment(activeAssessment.id, answers);
      setAttemptResult(res);
      if (selectedCourseId) await loadAssessments(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = activeAssessment
    ? activeAssessment.questions.filter((q) => Boolean(selectedAnswers[q.id])).length
    : 0;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
            Diagnostic &amp; Mastery Assessments
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Answers are evaluated server-side. Correct answers stay hidden until you submit.
          </p>
        </div>
        {courses.length > 0 && (
          <select
            aria-label="Select course for assessment"
            value={selectedCourseId ?? ''}
            onChange={(e) => setSelectedCourseId(Number(e.target.value))}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `${c.code} — ${c.title}` : c.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-[var(--status-attention-bg)] px-4 py-3 text-xs font-medium text-[var(--status-attention-text)]">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : !selectedCourseId ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <p className="font-heading text-lg font-bold">Create a course first</p>
          <Link
            to="/app/courses"
            className="inline-flex items-center rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Go to Courses
          </Link>
        </div>
      ) : attemptResult ? (
        /* Results & Retest Comparison */
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-md)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent-text)]">
                  Assessment Recorded
                </p>
                <h2 className="font-heading text-3xl font-extrabold tabular-nums mt-1">
                  {attemptResult.score_percent}% ({attemptResult.correct_count}/
                  {attemptResult.total_questions})
                </h2>
                {attemptResult.score_delta_percent !== null && (
                  <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
                    Change from previous attempt:{' '}
                    <span className="font-bold text-[var(--brand-primary)] tabular-nums">
                      {attemptResult.score_delta_percent >= 0 ? '+' : ''}
                      {attemptResult.score_delta_percent}%
                    </span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/app/learning-path"
                  className="rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  Open Updated Learning Path
                </Link>
                <button
                  type="button"
                  onClick={() => setAttemptResult(null)}
                  className="rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  Back to Assessments
                </button>
              </div>
            </div>

            {attemptResult.topic_deltas.length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {attemptResult.topic_deltas.map((td) => (
                  <div
                    key={td.topic_id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-heading text-sm font-bold">{td.topic_title}</p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {td.previous_accuracy !== null
                          ? `${td.previous_accuracy}% → ${td.new_accuracy}%`
                          : `Measured: ${td.new_accuracy}%`}
                      </p>
                    </div>
                    <MasteryBadge level={td.mastery_level} score={td.new_accuracy} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="font-heading text-lg font-bold">Question-by-Question Breakdown</h3>
            {attemptResult.answers.map((ans, idx) => (
              <div
                key={ans.question_id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-heading text-sm font-bold">
                    {idx + 1}. {ans.question_text}
                  </p>
                  {ans.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--samajhai-teal)] shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-[#D97706] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your answer: <span className="font-semibold">{ans.submitted_answer}</span>
                  {!ans.is_correct && (
                    <>
                      {' '}
                      · Correct: <span className="font-semibold text-[var(--brand-accent-text)]">{ans.correct_answer}</span>
                    </>
                  )}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {ans.explanation} {ans.source_page_ref ? `(${ans.source_page_ref})` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : activeAssessment ? (
        /* Active Quiz Runner */
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-bold">{activeAssessment.title}</h2>
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  {answeredCount} of {activeAssessment.questions.length} answered
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveAssessment(null)}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Exit
              </button>
            </div>
            <AnimatedProgressBar
              value={
                activeAssessment.questions.length
                  ? (answeredCount / activeAssessment.questions.length) * 100
                  : 0
              }
            />
          </div>

          {activeAssessment.questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>
                  Question {idx + 1} · {q.topic_title || 'General'}
                </span>
                <span className="rounded-full bg-[var(--bg-surface-subtle)] px-2.5 py-0.5 font-semibold capitalize">
                  {q.question_type} · {q.difficulty} {q.source_page_ref ? `· ${q.source_page_ref}` : ''}
                </span>
              </div>
              <p className="font-heading text-base font-bold">{q.question_text}</p>

              <div className="space-y-2">
                {q.options.map((opt) => {
                  const chosen = selectedAnswers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt }))
                      }
                      className={`w-full rounded-xl border p-3.5 text-left text-sm transition-all cursor-pointer ${
                        chosen
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="rounded-xl bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Scoring & Detecting Gaps...' : 'Submit Assessment'}
            </button>
          </div>
        </div>
      ) : (
        /* Assessment Generator & History */
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="grid gap-4 sm:grid-cols-2 flex-1">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Assessment Mode
                </label>
                <select
                  value={assessType}
                  onChange={(e) => setAssessType(e.target.value as typeof assessType)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="diagnostic">Initial Diagnostic</option>
                  <option value="retest">Progress Retest</option>
                  <option value="targeted">Targeted Gap Check</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                >
                  <option value="mixed">Mixed (Easy → Hard)</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {generating ? 'Generating...' : 'Generate Assessment'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {assessments.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
                <ClipboardCheck className="mx-auto h-7 w-7 text-[var(--brand-primary)]" />
                <p className="font-heading text-base font-bold">No assessments generated yet</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Click &ldquo;Generate Assessment&rdquo; above after uploading a PDF to measure topic understanding.
                </p>
              </div>
            ) : (
              assessments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-primary)] capitalize">
                      {a.assessment_type} · {a.difficulty}
                    </span>
                    <h3 className="mt-2 font-heading text-base font-bold">{a.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                      {a.questions.length} questions · {a.attempt_count} attempt(s)
                      {a.latest_score !== null ? ` · Latest: ${a.latest_score}%` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startAssessment(a)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {a.attempt_count > 0 ? 'Retake Assessment' : 'Start Assessment'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
