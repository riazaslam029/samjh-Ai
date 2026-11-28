import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, MessageSquare, Send, Sparkles, XCircle } from 'lucide-react';
import {
  PageTransition,
  SkeletonBlock,
  UrduConceptBlock,
} from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import type {
  Course,
  PracticeCheckResult,
  PracticeFollowUp,
  QuestionPublic,
  Topic,
  TopicExplanation,
} from '@/types/api';

export function PracticePage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [explanation, setExplanation] = useState<TopicExplanation | null>(null);
  const [questions, setQuestions] = useState<QuestionPublic[]>([]);
  const [checkResults, setCheckResults] = useState<Record<number, PracticeCheckResult>>({});
  const [followUpQ, setFollowUpQ] = useState('');
  const [followUps, setFollowUps] = useState<PracticeFollowUp[]>([]);
  const [includeUrdu, setIncludeUrdu] = useState<boolean>(user?.urdu_assist_enabled ?? true);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const cs: Course[] = await api.listCourses();
        const allChapters = await Promise.all(cs.map((c) => api.getCourseTopics(c.id)));
        const allTopics = allChapters.flat().flatMap((ch) => ch.topics);
        setTopics(allTopics);
        const qp = Number(searchParams.get('topicId'));
        const initial = allTopics.find((t) => t.id === qp)?.id ?? allTopics[0]?.id ?? null;
        setSelectedTopicId(initial);
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedTopicId) return;
    setExplanation(null);
    setFollowUps([]);
    setCheckResults({});
    (async () => {
      const [exp, qs] = await Promise.all([
        api.explainTopic(selectedTopicId),
        api.getTopicPracticeQuestions(selectedTopicId),
      ]);
      setExplanation(exp);
      setQuestions(qs);
    })();
  }, [selectedTopicId]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopicId || !followUpQ.trim()) return;
    setAsking(true);
    try {
      const res = await api.askFollowUp(selectedTopicId, followUpQ.trim(), includeUrdu);
      setFollowUps((prev) => [...prev, res]);
      setFollowUpQ('');
    } finally {
      setAsking(false);
    }
  };

  const handleCheck = async (questionId: number, option: string) => {
    const res = await api.checkPracticeAnswer(questionId, option);
    setCheckResults((prev) => ({ ...prev, [questionId]: res }));
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
            Targeted Practice &amp; AI Coach
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Study source-grounded explanations, ask Socratic follow-up questions, and test your grasp before retesting.
          </p>
        </div>
        {topics.length > 0 && (
          <select
            aria-label="Select topic to practice"
            value={selectedTopicId ?? ''}
            onChange={(e) => setSelectedTopicId(Number(e.target.value))}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium max-w-sm"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <SkeletonBlock className="h-72" />
      ) : topics.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--brand-primary)]" />
          <p className="font-heading text-lg font-bold">No topics available for practice yet</p>
          <Link
            to="/app/uploads"
            className="inline-flex items-center rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Upload Course Notes
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Grounded Explanation + Socratic Follow-up */}
          <div className="lg:col-span-7 space-y-6">
            {explanation ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <span className="text-xs font-semibold text-[var(--brand-primary)]">
                      {explanation.source_page_ref || 'Course Notes'} ·{' '}
                      {explanation.ai_mode === 'gemini' ? 'Gemini Coach' : 'Source-Grounded Mode'}
                    </span>
                    <h2 className="font-heading text-xl font-bold">{explanation.topic_title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIncludeUrdu((prev) => !prev)}
                    className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    {includeUrdu ? 'Urdu Bridge: On' : 'Urdu Bridge: Off'}
                  </button>
                </div>

                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {explanation.explanation}
                </p>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                    Worked Example
                  </p>
                  <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                    {explanation.worked_example}
                  </p>
                </div>

                {includeUrdu && explanation.urdu_summary && (
                  <UrduConceptBlock text={explanation.urdu_summary} />
                )}

                {explanation.grounded_excerpts.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      Source Material Excerpts
                    </p>
                    {explanation.grounded_excerpts.map((ex, i) => (
                      <p key={i} className="text-xs text-[var(--text-secondary)] italic">
                        &ldquo;{ex}&rdquo;
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <SkeletonBlock className="h-64" />
            )}

            {/* Follow-up Coach */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[var(--brand-primary)]" />
                <h3 className="font-heading text-base font-bold">Ask Your Learning Coach</h3>
              </div>

              {followUps.length > 0 && (
                <div className="space-y-3">
                  {followUps.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2"
                    >
                      <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                        {item.answer}
                      </p>
                      {item.urdu_bridge && <UrduConceptBlock text={item.urdu_bridge} />}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAsk} className="flex gap-2">
                <input
                  type="text"
                  value={followUpQ}
                  onChange={(e) => setFollowUpQ(e.target.value)}
                  placeholder="Ask why a step works or request an intuition check..."
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={asking || !followUpQ.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {asking ? 'Thinking...' : 'Ask'}
                </button>
              </form>
            </div>
          </div>

          {/* Targeted Practice Questions */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--brand-accent)]" />
                Concept Check
              </h2>
              <Link
                to="/app/assessments"
                className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Take Full Retest →
              </Link>
            </div>

            {questions.map((q, idx) => {
              const res = checkResults[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
                >
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Practice {idx + 1} · {q.difficulty} {q.source_page_ref ? `· ${q.source_page_ref}` : ''}
                  </p>
                  <p className="font-heading text-sm font-bold">{q.question_text}</p>
                  <div className="space-y-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleCheck(q.id, opt)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-left text-xs hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {res && (
                    <div
                      className={`rounded-xl p-3 text-xs space-y-1 ${
                        res.is_correct
                          ? 'bg-[var(--status-strong-bg)] text-[var(--status-strong-text)]'
                          : 'bg-[var(--status-attention-bg)] text-[var(--status-attention-text)]'
                      }`}
                    >
                      <p className="font-bold inline-flex items-center gap-1.5">
                        {res.is_correct ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {res.is_correct ? 'Verified Understanding' : `Review needed — Correct: ${res.correct_answer}`}
                      </p>
                      <p className="opacity-90">{res.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
