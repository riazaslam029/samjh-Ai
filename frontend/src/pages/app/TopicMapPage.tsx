import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Layers, Network, Sparkles } from 'lucide-react';
import {
  MasteryBadge,
  PageTransition,
  SkeletonBlock,
  UrduConceptBlock,
} from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { Chapter, Course, Topic } from '@/types/api';

const STATUS_STROKE: Record<string, string> = {
  strong: '#27C6B4',
  developing: '#6857F5',
  needs_attention: '#D97706',
  not_assessed: '#64748B',
};

export function TopicMapPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [filter, setFilter] = useState<'all' | 'needs_attention' | 'developing' | 'strong'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const cs = await api.listCourses();
      setCourses(cs);
      const qp = Number(searchParams.get('courseId'));
      const initial = cs.find((c) => c.id === qp)?.id ?? cs[0]?.id ?? null;
      setSelectedCourseId(initial);
      setLoading(false);
    })();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedCourseId) return;
    (async () => {
      const chs = await api.getCourseTopics(selectedCourseId);
      setChapters(chs);
      const firstTopic = chs.flatMap((c) => c.topics)[0] ?? null;
      setSelectedTopic(firstTopic);
    })();
  }, [selectedCourseId]);

  const allTopics = useMemo(() => chapters.flatMap((c) => c.topics), [chapters]);
  const topicLookup = useMemo(() => new Map(allTopics.map((t) => [t.id, t.title])), [allTopics]);

  // Compute clean horizontal/staggered coordinates for the interactive SVG Prerequisite Graph
  const graphLayout = useMemo(() => {
    const visible = allTopics.filter((t) => filter === 'all' || t.mastery_level === filter);
    const cols = Math.max(1, visible.length);
    const width = Math.max(560, cols * 165);
    const positions = new Map<number, { x: number; y: number }>();
    visible.forEach((t, idx) => {
      const x = Math.round(((idx + 0.5) / cols) * (width - 80) + 40);
      const y = idx % 2 === 0 ? 96 : 168;
      positions.set(t.id, { x, y });
    });

    const edges: { from: Topic; to: Topic; p1: { x: number; y: number }; p2: { x: number; y: number } }[] = [];
    visible.forEach((node) => {
      node.prerequisite_topic_ids.forEach((pid) => {
        const parent = visible.find((t) => t.id === pid);
        const p1 = positions.get(pid);
        const p2 = positions.get(node.id);
        if (parent && p1 && p2) {
          edges.push({ from: parent, to: node, p1, p2 });
        }
      });
    });

    return { visible, width, positions, edges };
  }, [allTopics, filter]);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Interactive Topic Map</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Prerequisite dependency graph + Course → Chapter → Topic → Subtopic → Learning Objectives.
          </p>
        </div>
        {courses.length > 0 && (
          <select
            aria-label="Course for topic map"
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

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All Topics'],
            ['needs_attention', 'Needs Attention'],
            ['developing', 'Developing'],
            ['strong', 'Strong'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === key
                ? 'bg-[var(--brand-primary)] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonBlock className="h-72" />
      ) : chapters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <Network className="mx-auto h-8 w-8 text-[var(--brand-primary)]" />
          <p className="font-heading text-lg font-bold">No topics extracted yet</p>
          <p className="text-sm text-[var(--text-secondary)]">
            Upload a lecture PDF to automatically construct the structured topic hierarchy.
          </p>
          <Link
            to={`/app/uploads${selectedCourseId ? `?courseId=${selectedCourseId}` : ''}`}
            className="inline-flex items-center rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Upload Course PDF
          </Link>
        </div>
      ) : (
        <>
          {/* Interactive SVG Prerequisite Dependency Graph */}
          {graphLayout.visible.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 mb-3">
                <div>
                  <h2 className="font-heading text-base font-bold">Prerequisite Dependency Graph</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Select any node to trace upstream prerequisites and inspect subtopics below.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27C6B4]" /> Strong
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#6857F5]" /> Developing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Needs Attention
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" /> Not Enough Data
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${graphLayout.width} 245`}
                  className="w-full min-w-[540px] h-56"
                  role="img"
                  aria-label="Course prerequisite dependency graph"
                >
                  <defs>
                    <marker
                      id="tm-arrow-muted"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#94A3B8" />
                    </marker>
                    <marker
                      id="tm-arrow-active"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#6857F5" />
                    </marker>
                  </defs>

                  {graphLayout.edges.map(({ from, to, p1, p2 }) => {
                    const isRelated =
                      selectedTopic && (from.id === selectedTopic.id || to.id === selectedTopic.id);
                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;
                    const len = Math.hypot(dx, dy) || 1;
                    const offset = 26;
                    return (
                      <motion.line
                        key={`${from.id}-${to.id}`}
                        x1={p1.x + (dx / len) * offset}
                        y1={p1.y + (dy / len) * offset}
                        x2={p2.x - (dx / len) * (offset + 4)}
                        y2={p2.y - (dy / len) * (offset + 4)}
                        stroke={isRelated ? '#6857F5' : '#94A3B8'}
                        strokeOpacity={isRelated ? 0.92 : 0.42}
                        strokeWidth={isRelated ? 2.5 : 1.75}
                        markerEnd={isRelated ? 'url(#tm-arrow-active)' : 'url(#tm-arrow-muted)'}
                        initial={prefersReduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.4 }}
                      />
                    );
                  })}

                  {graphLayout.visible.map((node, idx) => {
                    const pos = graphLayout.positions.get(node.id)!;
                    const isSelected = selectedTopic?.id === node.id;
                    const strokeColor = STATUS_STROKE[node.mastery_level] || '#64748B';
                    const shortLabel =
                      node.title.length > 22 ? `${node.title.slice(0, 20)}…` : node.title;
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => setSelectedTopic(node)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTopic(node);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect topic ${node.title}`}
                        className="cursor-pointer outline-none"
                      >
                        {isSelected && <circle r="28" fill={strokeColor} fillOpacity="0.16" />}
                        <circle
                          r={isSelected ? 19 : 16}
                          fill="var(--bg-surface)"
                          stroke={strokeColor}
                          strokeWidth={isSelected ? 3.5 : 2.5}
                        />
                        <text
                          y="4"
                          textAnchor="middle"
                          className="fill-[var(--text-primary)] text-[11px] font-bold select-none tabular-nums"
                        >
                          {node.evidence_sufficient && node.accuracy_percent !== null
                            ? `${Math.round(node.accuracy_percent)}%`
                            : `T${idx + 1}`}
                        </text>
                        <text
                          y={pos.y < 130 ? -28 : 34}
                          textAnchor="middle"
                          className="fill-[var(--text-secondary)] text-[11px] font-semibold select-none"
                        >
                          {shortLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Hierarchy Tree */}
            <div className="lg:col-span-7 space-y-4">
              {chapters.map((chapter) => {
                const filteredTopics = chapter.topics.filter(
                  (t) => filter === 'all' || t.mastery_level === filter
                );
                if (filteredTopics.length === 0) return null;

                return (
                  <div
                    key={chapter.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <div>
                        <p className="text-xs font-semibold text-[var(--brand-primary)]">
                          Chapter {chapter.order_index}
                          {chapter.source_page_start
                            ? ` · pp. ${chapter.source_page_start}-${chapter.source_page_end}`
                            : ''}
                        </p>
                        <h2 className="font-heading text-base font-bold">{chapter.title}</h2>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {filteredTopics.map((topic) => {
                        const active = selectedTopic?.id === topic.id;
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => setSelectedTopic(topic)}
                            className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                              active
                                ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/50'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-heading text-sm font-bold text-[var(--text-primary)]">
                                {topic.title}
                              </span>
                              <MasteryBadge
                                level={topic.mastery_level}
                                score={topic.accuracy_percent}
                              />
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                              {topic.description}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                              <span>{topic.subtopics.length} subtopics</span>
                              <span>{topic.learning_objectives.length} objectives</span>
                              {topic.source_page_ref && <span>Source: {topic.source_page_ref}</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detail Inspector */}
            <div className="lg:col-span-5">
              {selectedTopic ? (
                <div className="sticky top-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-md)] space-y-5">
                  <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {selectedTopic.source_page_ref || 'Course Material'}
                      </span>
                      <MasteryBadge
                        level={selectedTopic.mastery_level}
                        score={selectedTopic.accuracy_percent}
                      />
                    </div>
                    <h2 className="font-heading text-xl font-bold">{selectedTopic.title}</h2>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {selectedTopic.description}
                    </p>
                  </div>

                  {selectedTopic.prerequisite_topic_ids.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Prerequisites ({selectedTopic.prerequisite_source.replace('_', ' ')})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedTopic.prerequisite_topic_ids.map((pid) => (
                          <span
                            key={pid}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium"
                          >
                            {topicLookup.get(pid) || `Topic #${pid}`}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                      Subtopics
                    </p>
                    <ul className="space-y-2">
                      {selectedTopic.subtopics.map((s) => (
                        <li
                          key={s.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span className="inline-flex items-center gap-1.5">
                              <Layers className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                              {s.title}
                            </span>
                            <span className="text-[var(--text-muted)]">{s.source_page_ref}</span>
                          </div>
                          <p className="mt-1 text-[var(--text-secondary)]">{s.summary}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                      Learning Objectives
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--text-secondary)]">
                      {selectedTopic.learning_objectives.map((o) => (
                        <li key={o.id}>{o.statement}</li>
                      ))}
                    </ul>
                  </div>

                  {selectedTopic.urdu_summary && (
                    <UrduConceptBlock text={selectedTopic.urdu_summary} title="Urdu Summary (سمجھ)" />
                  )}

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/app/practice?topicId=${selectedTopic.id}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Practice Concept
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/app/assessments?courseId=${selectedTopic.course_id}`)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-xs font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                    >
                      Test Mastery
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
}
