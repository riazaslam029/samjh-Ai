import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileText,
  Languages,
  Layers,
  Network,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SamajhaiLogo } from '@/components/brand/SamajhaiLogo';
import {
  AnimatedProgressBar,
  MasteryBadge,
  ThemeToggle,
  UrduConceptBlock,
} from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';

const PATH_STAGES = [
  {
    id: 'upload',
    step: '1',
    title: 'Lecture Material',
    status: 'Extracted · 14 pages',
    summary:
      'Upload syllabus PDFs or lecture slides. PyMuPDF preserves exact page references for every concept.',
    metric: '100% source-grounded',
    tone: 'var(--brand-secondary)',
  },
  {
    id: 'diagnose',
    step: '2',
    title: 'Diagnostic Check',
    status: '6 conceptual questions',
    summary:
      'Targeted MCQ, conceptual, and application items probe real understanding — never generic trivia.',
    metric: 'Evidence threshold ≥ 2',
    tone: 'var(--brand-primary)',
  },
  {
    id: 'gap',
    step: '3',
    title: 'Gap Detected',
    status: 'Needs Attention · 35%',
    summary:
      'Samajhai pinpoints the exact prerequisite gap holding you back instead of making you re-read everything.',
    metric: 'Prerequisite isolated',
    tone: '#D97706',
  },
  {
    id: 'clarity',
    step: '4',
    title: 'Verified Clarity',
    status: 'Retest Strong · 90%',
    summary:
      'Practice with Socratic coaching, optional Urdu conceptual bridges, and verify growth on a fresh retest.',
    metric: '+55% measured delta',
    tone: 'var(--samajhai-teal)',
  },
];

const WORKBENCH_MODULES = [
  {
    num: '01',
    tag: 'INGESTION ENGINE',
    title: 'PyMuPDF Grounded Topic Extractor',
    sub: 'Turns raw lecture PDFs & notes into structured, page-cited topic hierarchies.',
    bullets: [
      'Preserves exact page numbers ([p. 1], [p. 4]) for zero-hallucination study',
      'Automatically separates parent units from prerequisite sub-concepts',
      'Links every extracted node to diagnostics and practice sessions',
    ],
    kpiLabel: 'Source Fidelity',
    kpiValue: 'Page-Cited',
    sampleTitle: 'MATH-204 · Week 4 Eigenvalues.pdf',
    sampleItems: [
      { name: 'Determinants & Singular Matrices', meta: 'p. 1–2 · Prereq', tone: 'teal' },
      { name: 'Characteristic Polynomial det(A - λI)', meta: 'p. 3–5 · Core', tone: 'indigo' },
      { name: 'Matrix Diagonalization Conditions', meta: 'p. 6–8 · Target', tone: 'violet' },
    ],
  },
  {
    num: '02',
    tag: 'DIAGNOSTIC CHECKS',
    title: 'Server-Scored Concept Assessments',
    sub: 'Replaces surface quizzes with multi-format conceptual & application diagnostics.',
    bullets: [
      'Balances MCQ, conceptual reasoning, and applied edge-case items',
      'Enforces a ≥ 2-question evidence floor before labeling mastery',
      'Captures misconception rationale directly from student answers',
    ],
    kpiLabel: 'Scoring Engine',
    kpiValue: 'Deterministic',
    sampleTitle: 'Diagnostic Attempt #14 · MATH-204',
    sampleItems: [
      { name: 'Conceptual: det(A - λI) = 0 meaning', meta: 'Missed · 1/2', tone: 'amber' },
      { name: 'Edge Case: Zero eigenvalue vs v = 0', meta: 'Missed · 0/1', tone: 'amber' },
      { name: 'Trace & Determinant Invariant', meta: 'Verified · 2/2', tone: 'teal' },
    ],
  },
  {
    num: '03',
    tag: 'MASTERY ENGINE',
    title: 'Prerequisite Gap Isolation',
    sub: 'Pinpoints the exact missing building block instead of re-studying entire chapters.',
    bullets: [
      'Deterministic buckets: Strong (80%+), Developing (50–79%), Needs Attention (<50%)',
      'Never guesses mastery when assessment evidence is below threshold',
      'Updates live across Topic Maps, Mastery Matrix, and Sidebar Gap Counter',
    ],
    kpiLabel: 'Status Threshold',
    kpiValue: '80% Strong',
    sampleTitle: 'Live Knowledge State · 3 Topics',
    sampleItems: [
      { name: 'Determinants & Invertibility', meta: '86% · Strong', tone: 'teal' },
      { name: 'Eigenvalue Foundations', meta: '35% · Needs Attention', tone: 'amber' },
      { name: 'Diagonalization Criteria', meta: '0/2 · Not Enough Data', tone: 'indigo' },
    ],
  },
  {
    num: '04',
    tag: 'ADAPTIVE COACH',
    title: 'Socratic & Bilingual Practice Studio',
    sub: 'Step-by-step hints + optional Noto Nastaliq Urdu conceptual intuition.',
    bullets: [
      'Choose Socratic, Step-by-Step, or Concise explanations in Settings',
      'Toggle Bilingual Urdu Conceptual Bridge on any weak concept',
      'Generates fresh targeted drills tied directly to diagnosed errors',
    ],
    kpiLabel: 'Tutor Modes',
    kpiValue: '3 Styles + اردو',
    sampleTitle: 'Coach Hint · Why det(A - λI) = 0',
    sampleItems: [
      { name: 'Step 1 · Geometric Meaning', meta: 'Nonzero v collapses along λ', tone: 'indigo' },
      { name: 'Step 2 · Urdu Intuition Bridge', meta: 'صفر ڈیٹرمیننٹ کا مطلب', tone: 'teal' },
      { name: 'Step 3 · Targeted Follow-up Drill', meta: 'Ready to verify (+retest)', tone: 'violet' },
    ],
  },
  {
    num: '05',
    tag: 'GROWTH TELEMETRY',
    title: 'Verified Retest Delta & Path Engine',
    sub: 'Ranks tonight’s study order and proves mastery uplift with pre/post deltas.',
    bullets: [
      'Orders your adaptive learning path by prerequisite urgency & time budget',
      'Compares baseline accuracy against retest accuracy per topic',
      'Tracks course velocity across weeks in interactive Recharts visuals',
    ],
    kpiLabel: 'Proof of Learning',
    kpiValue: '+55% Retest Δ',
    sampleTitle: 'Adaptive Study Plan · Tonight',
    sampleItems: [
      { name: '#1 Repair Eigenvalue Foundations', meta: '25 min · High Priority', tone: 'amber' },
      { name: '#2 Determinant Edge Cases Drill', meta: '18 min · Medium', tone: 'indigo' },
      { name: '#3 Retest Verification Check', meta: '12 min · Lock Strong', tone: 'teal' },
    ],
  },
];

const GAP_DEMO_ITEMS = [
  {
    id: 'eigen',
    course: 'MATH-204 · Linear Algebra',
    topic: 'Eigenvalues & Characteristic Equations',
    accuracy: 35,
    level: 'needs_attention' as const,
    prereq: 'Determinants & Singular Matrices (p. 2)',
    diagnosis:
      'Repeated error on det(A - λI) = 0: treating zero-determinant matrices as invertible and forgetting eigenvectors must be nonzero.',
    coachFix:
      'An eigenvector keeps its direction under A. Scaling without rotating means (A - λI) collapses at least one direction to zero — which only happens when det(A - λI) = 0.',
    urdu:
      'آئیگن ویکٹر وہ سمت ہے جو میٹرکس لگنے کے بعد بھی نہیں بدلتی؛ صرف اس کی لمبائی تبدیل ہوتی ہے۔ صفر ڈیٹرمیننٹ کا مطلب ہے کہ (A - λI) نے کسی غیر صفر سمت کو صفر کر دیا ہے۔',
  },
  {
    id: 'os',
    course: 'CS-301 · Operating Systems',
    topic: 'Round Robin Quantum Selection',
    accuracy: 58,
    level: 'developing' as const,
    prereq: 'Context Switch Overhead (p. 1)',
    diagnosis:
      'Confused turnaround latency with context-switch thrashing when quantum approaches zero.',
    coachFix:
      'Shrinking the time quantum improves interactive response up to a floor — once quantum approaches context-switch duration, CPU cycles are spent saving registers instead of running jobs.',
    urdu:
      'اگر ٹائم کوانٹم بہت چھوٹا ہو جائے تو CPU اصل کام کے بجائے بار بار پروسیس بدلنے (Context Switch) میں وقت ضائع کرنے لگتا ہے۔',
  },
  {
    id: 'thermo',
    course: 'CHEM-112 · Physical Chemistry',
    topic: 'Gibbs Free Energy & Spontaneity',
    accuracy: 88,
    level: 'strong' as const,
    prereq: 'Enthalpy vs. Entropy Coupling (p. 4)',
    diagnosis:
      'Consistently distinguishes ΔG < 0 thermodynamic favorability from reaction rate kinetics across temperature regimes.',
    coachFix:
      'Strong conceptual mastery verified across 5 assessment questions. Scheduled for a light 10-minute spaced retention check next week.',
    urdu:
      'آپ نے ΔG کے تصوراتی فرق کو اچھی طرح سمجھ لیا ہے — اب صرف مختصر دہرائی کافی ہے۔',
  },
];

const DASHBOARD_TABS = [
  { id: 'mastery', label: 'Mastery Matrix' },
  { id: 'map', label: 'Topic Hierarchy' },
  { id: 'roadmap', label: 'Adaptive Path' },
] as const;

const CAPABILITY_CARDS = [
  {
    title: 'PDF-Grounded Ingestion',
    desc: 'Extract course outlines and topic hierarchies straight from uploaded PDFs with verifiable page citations.',
    icon: FileText,
    accent: 'k-indigo',
    tag: 'PyMuPDF Engine',
  },
  {
    title: 'Multi-Format Diagnostics',
    desc: 'Diagnostic quizzes balance conceptual reasoning and real edge cases instead of memorizable multiple choice.',
    icon: ClipboardCheck,
    accent: 'k-teal',
    tag: 'Server-Scored',
  },
  {
    title: 'Deterministic Mastery Rules',
    desc: 'Clear 80% / 50% classification with a minimum evidence gate eliminates false confidence and premature labels.',
    icon: BarChart3,
    accent: 'k-amber',
    tag: 'Evidence ≥ 2',
  },
  {
    title: 'Interactive Topic Maps',
    desc: 'Inspect parent modules, sub-topics, and prerequisite links side-by-side to see exactly what unlocks what.',
    icon: Network,
    accent: 'k-violet',
    tag: 'Knowledge Graph',
  },
  {
    title: 'Bilingual Urdu Support',
    desc: 'Optional Noto Nastaliq Urdu intuition blocks clarify abstract STEM ideas without leaving academic rigor.',
    icon: Languages,
    accent: 'k-teal',
    tag: 'Noto Nastaliq',
  },
  {
    title: 'Adaptive Study Roadmap',
    desc: 'Follow a ranked priority queue calibrated to close your highest-impact conceptual gaps first.',
    icon: Compass,
    accent: 'k-indigo',
    tag: 'Retest Verified',
  },
];

const FAQ_ITEMS = [
  {
    q: 'How is Samajhai different from a general-purpose AI chatbot?',
    a: 'Generic chatbots answer one prompt at a time without tracking whether you grasped the underlying prerequisite. Samajhai extracts structured topics from your PDFs, administers server-scored diagnostics, isolates weak foundations, and verifies real improvement on retests.',
  },
  {
    q: 'How does Samajhai calculate topic mastery?',
    a: 'Mastery is calculated deterministically by our scoring engine from your actual assessment answers (Strong: 80–100%, Developing: 50–79%, Needs Attention: <50%), with an explicit minimum evidence threshold of 2 assessed questions before assigning a status.',
  },
  {
    q: 'Can I upload my own university PDFs and lecture notes?',
    a: 'Yes. Upload unencrypted PDFs inside Document Uploads. PyMuPDF extracts text page-by-page preserving exact page references so every topic, explanation, and practice check stays grounded in your course.',
  },
  {
    q: 'How does the optional Urdu conceptual support work?',
    a: 'International learners often build deepest intuition in their first language while studying technical English coursework. Toggle Urdu Conceptual Bridges anytime in Settings, Practice, or the demo above to view concise summaries in Noto Nastaliq Urdu.',
  },
];

const MARQUEE_TOKENS = [
  'PYMUPDF PAGE GROUNDING',
  'SERVER-SCORED DIAGNOSTICS',
  'PREREQUISITE GAP ISOLATION',
  'SOCRATIC PRACTICE COACH',
  'URDU CONCEPTUAL BRIDGE',
  'VERIFIED RETEST DELTAS',
];

function NavDrawLine() {
  return (
    <span className="draw-line-box" aria-hidden="true">
      <svg viewBox="0 0 120 10" preserveAspectRatio="none" className="w-full h-full">
        <path
          d="M2,7 C35,2 85,2 118,7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function LandingPage() {
  const { isAuthenticated, loginDemo } = useAuth();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [activeStage, setActiveStage] = useState(0);
  const [activeModule, setActiveModule] = useState(0);
  const [activeTab, setActiveTab] = useState<(typeof DASHBOARD_TABS)[number]['id']>('mastery');
  const [selectedGapIdx, setSelectedGapIdx] = useState(0);
  const [showUrduDemo, setShowUrduDemo] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);

  const selectedGap = GAP_DEMO_ITEMS[selectedGapIdx];
  const currentModule = WORKBENCH_MODULES[activeModule];

  const handleDemoEnter = async () => {
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/app/dashboard');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid-paper text-[var(--text-primary)] overflow-x-clip">
      {/* Floating SehatStock-Style Pill Navigation */}
      <header className="site-nav">
        <Link
          to="/"
          className="flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3.5 py-1.5 shadow-[var(--shadow-sm)] focus:outline-none"
        >
          <SamajhaiLogo size="md" animated />
        </Link>

        <nav className="nav-center-pill" aria-label="Primary navigation">
          <div className="nav-links">
            <a href="#modules" className="nav-link">
              <span className="nav-link-text">Modules</span>
              <NavDrawLine />
            </a>
            <a href="#gap-demo" className="nav-link">
              <span className="nav-link-text">Gap Engine</span>
              <NavDrawLine />
            </a>
            <a href="#preview" className="nav-link">
              <span className="nav-link-text">Workspace</span>
              <NavDrawLine />
            </a>
            <a href="#faq" className="nav-link">
              <span className="nav-link-text">FAQ</span>
              <NavDrawLine />
            </a>
            <Link to="/brand" className="nav-link">
              <span className="nav-link-text">Brand System</span>
              <NavDrawLine />
            </Link>
          </div>
        </nav>

        <div className="nav-actions">
          <ThemeToggle compact />
          {isAuthenticated ? (
            <Link to="/app/dashboard" className="nav-launch-btn">
              <span className="nav-dot" />
              Open Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/auth"
                className="hidden sm:inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--brand-primary)] transition-colors"
              >
                Sign in
              </Link>
              <Link to="/auth?mode=signup" className="nav-launch-btn">
                <span className="nav-dot" />
                Start Learning
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Editorial Canvas */}
      <section className="hero-editorial">
        <div className="hero-margin-rule" aria-hidden="true" />
        <div className="hero-content-wrap">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <motion.div
              className="lg:col-span-6 space-y-6"
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="hero-eyebrow">
                <span className="h-2 w-2 rounded-full bg-[var(--brand-accent)]" />
                <span>Your Personal AI Learning Coach</span>
              </div>

              <h1 className="h-hero-editorial">Don&apos;t Just Learn. Understand.</h1>

              <p className="max-w-xl text-base text-[var(--text-secondary)] sm:text-lg leading-relaxed">
                Upload real course PDFs, measure conceptual accuracy{' '}
                <span className="hl-swipe font-bold text-[var(--text-primary)]">
                  topic-by-topic
                </span>
                , isolate prerequisite gaps, and verify clarity through adaptive Socratic retests.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/auth?mode=signup" className="hero-cta-primary">
                  Start Learning
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#modules" className="hero-cta-secondary">
                  Explore How It Works
                </a>
                <button
                  type="button"
                  onClick={handleDemoEnter}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {demoLoading ? 'Opening Demo...' : 'Try Interactive Demo'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    01 · Grounded
                  </p>
                  <p className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
                    PDF Page Citations
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">Every topic links back to source</p>
                </div>
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-accent-text)]">
                    02 · Measured
                  </p>
                  <p className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
                    Deterministic Gaps
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">Evidence threshold ≥ 2 items</p>
                </div>
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-secondary)]">
                    03 · Bilingual
                  </p>
                  <p className="mt-1 font-heading text-sm font-bold text-[var(--text-primary)]">
                    Urdu Samajh Bridge
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">Clear native intuition cues</p>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Learning Loop Card */}
            <motion.div
              className="lg:col-span-6"
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="panel-card-ink p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27c6b4]" />
                    <span className="ml-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Samajh-Loop · Diagnostic Cycle
                    </span>
                  </div>
                  <MasteryBadge level={activeStage === 3 ? 'strong' : activeStage === 2 ? 'needs_attention' : 'developing'} score={activeStage === 3 ? 90 : activeStage === 2 ? 35 : 68} />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-4 pt-4">
                  {PATH_STAGES.map((stage, idx) => {
                    const isActive = activeStage === idx;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => setActiveStage(idx)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isActive
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] shadow-xs'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[var(--text-muted)]">
                          <span>0{stage.step}</span>
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: stage.tone }}
                          />
                        </div>
                        <p className="mt-1.5 font-heading text-xs font-bold text-[var(--text-primary)] leading-snug">
                          {stage.title}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                        Stage 0{PATH_STAGES[activeStage].step} · {PATH_STAGES[activeStage].status}
                      </p>
                      <h3 className="mt-0.5 font-heading text-base font-extrabold text-[var(--text-primary)]">
                        {PATH_STAGES[activeStage].title}
                      </h3>
                    </div>
                    <span className="editorial-badge border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                      {PATH_STAGES[activeStage].metric}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {PATH_STAGES[activeStage].summary}
                  </p>
                  <AnimatedProgressBar
                    value={activeStage === 0 ? 25 : activeStage === 1 ? 52 : activeStage === 2 ? 35 : 90}
                    color={PATH_STAGES[activeStage].tone}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Tilted Obsidian Marquee Strip */}
      <div
        className="marquee-band"
        style={{ transform: 'rotate(-0.65deg) scale(1.015)', margin: '0.5rem 0' }}
        aria-label="Samajhai core capabilities"
      >
        <div className="marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="marquee-group" aria-hidden={dup === 1}>
              {MARQUEE_TOKENS.map((item) => (
                <span key={`${dup}-${item}`} className="marquee-item">
                  <span className="marquee-dot" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 01-05 Interactive Modules Workbench (SehatStock Signature) */}
      <section id="modules" className="modules-section">
        <div id="how-it-works" className="margin-line mb-10 max-w-2xl">
          <p className="eyebrow-s">01 — 05 Modular Architecture</p>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            One closed-loop engine from PDF upload to verified mastery.
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)]">
            Every step writes deterministic evidence to Neon PostgreSQL — click each module to
            inspect its live contract.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Module Selector Rail */}
          <div className="lg:col-span-5 space-y-2.5">
            {WORKBENCH_MODULES.map((mod, idx) => {
              const selected = activeModule === idx;
              return (
                <button
                  key={mod.num}
                  type="button"
                  onClick={() => setActiveModule(idx)}
                  className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--samajhai-midnight-ink)] bg-[var(--bg-surface)] shadow-[4px_4px_0_var(--brand-primary)] dark:border-[var(--brand-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                      {mod.num} · {mod.tag}
                    </span>
                    <span className="editorial-badge bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                      {mod.kpiValue}
                    </span>
                  </div>
                  <p className="mt-1 font-heading text-base font-bold text-[var(--text-primary)]">
                    {mod.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {mod.sub}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Spotlight Preview Card */}
          <div className="lg:col-span-7 panel-card-ink overflow-hidden">
            <div className="bg-gradient-to-r from-[#111827] via-[#1c2344] to-[#2e2478] p-6 text-[#F7F8FC]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#27C6B4]">
                  Module {currentModule.num} · {currentModule.tag}
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5 font-mono text-[11px] font-semibold">
                  {currentModule.kpiLabel}: {currentModule.kpiValue}
                </span>
              </div>
              <h3 className="mt-2 font-heading text-2xl font-extrabold text-white">
                {currentModule.title}
              </h3>
              <p className="mt-1.5 text-sm text-[#CBD5E1]">{currentModule.sub}</p>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-2.5">
                {currentModule.bullets.map((b) => (
                  <div key={b} className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent-text)]" />
                    <span>{b}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  Live Record Preview — {currentModule.sampleTitle}
                </p>
                <div className="space-y-2">
                  {currentModule.sampleItems.map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[var(--text-primary)]">{row.name}</span>
                      <span
                        className={`editorial-badge ${
                          row.tone === 'teal'
                            ? 'bg-[var(--status-strong-bg)] text-[var(--status-strong-text)]'
                            : row.tone === 'amber'
                            ? 'bg-[var(--status-attention-bg)] text-[var(--status-attention-text)]'
                            : 'bg-[var(--status-developing-bg)] text-[var(--status-developing-text)]'
                        }`}
                      >
                        {row.meta}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Diagnostic Gap & Urdu Conceptual Bridge Interactive Demo */}
      <section id="gap-demo" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="panel-card-ink p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
            <div>
              <p className="eyebrow-s">Live Concept Gap Inspector</p>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                See how Samajhai diagnoses exact misconceptions
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {GAP_DEMO_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedGapIdx(idx)}
                  className={`saas-btn ${selectedGapIdx === idx ? 'primary' : ''}`}
                >
                  {item.course.split('·')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--text-muted)]">
                    {selectedGap.course}
                  </p>
                  <h3 className="font-heading text-xl font-extrabold text-[var(--text-primary)]">
                    {selectedGap.topic}
                  </h3>
                </div>
                <MasteryBadge level={selectedGap.level} score={selectedGap.accuracy} />
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--status-attention-text)]">
                  Identified Misconception · Prereq: {selectedGap.prereq}
                </p>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {selectedGap.diagnosis}
                </p>
              </div>

              <AnimatedProgressBar
                value={selectedGap.accuracy}
                color={
                  selectedGap.level === 'strong'
                    ? 'var(--samajhai-teal)'
                    : selectedGap.level === 'developing'
                    ? 'var(--brand-primary)'
                    : '#D97706'
                }
              />
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    Samajhai Socratic Coach Breakdown
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowUrduDemo((prev) => !prev)}
                    className="saas-btn text-xs"
                  >
                    <Languages className="h-3.5 w-3.5 text-[var(--brand-accent-text)]" />
                    {showUrduDemo ? 'Hide' : 'Show'} Urdu Conceptual Bridge
                  </button>
                </div>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {selectedGap.coachFix}
                </p>
              </div>

              {showUrduDemo && (
                <UrduConceptBlock text={selectedGap.urdu} title="Conceptual Clarity Bridge (اردو)" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dark Midnight Ink Interactive Product Showcase */}
      <section id="preview" className="bg-[#111827] py-20 text-[#F7F8FC] border-y border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#27C6B4]">
                Workspace Showcase
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Built for calm, diagnostic study focus
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-white/15 bg-white/5 p-1 gap-1">
              {DASHBOARD_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#6857F5] text-white'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0b0f19] p-5 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#ef4444]" />
                <span className="h-3 w-3 rounded-full bg-[#f59e0b]" />
                <span className="h-3 w-3 rounded-full bg-[#27c6b4]" />
                <span className="ml-2 font-mono text-xs text-[#94a3b8]">
                  samajhai.app / {activeTab}
                </span>
              </div>
              <span className="rounded-full bg-[#27C6B4]/15 border border-[#27C6B4]/30 px-3 py-0.5 font-mono text-[11px] font-bold text-[#5EEAD4]">
                Live PostgreSQL Synced
              </span>
            </div>

            {activeTab === 'mastery' && (
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { topic: 'Eigenvalues & Spectra', pct: 35, level: 'needs_attention' as const },
                  { topic: 'Linear Transformations', pct: 68, level: 'developing' as const },
                  { topic: 'Determinants & Rank', pct: 91, level: 'strong' as const },
                ].map((row) => (
                  <div
                    key={row.topic}
                    className="rounded-xl border border-white/10 bg-[#111827] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-heading text-sm font-bold text-white">{row.topic}</p>
                      <MasteryBadge level={row.level} score={row.pct} />
                    </div>
                    <AnimatedProgressBar
                      value={row.pct}
                      color={
                        row.level === 'strong'
                          ? '#27C6B4'
                          : row.level === 'developing'
                          ? '#6857F5'
                          : '#F59E0B'
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'map' && (
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    ref: 'Pages 1–3',
                    topic: 'Determinant Foundations',
                    lvl: 'strong' as const,
                    sub: ['Cofactor expansion', 'Invertibility theorem'],
                  },
                  {
                    ref: 'Pages 4–7',
                    topic: 'Eigenvalues & Spectra',
                    lvl: 'needs_attention' as const,
                    sub: ['det(A - λI) = 0', 'Nullspace nontriviality'],
                  },
                  {
                    ref: 'Pages 8–10',
                    topic: 'Diagonalization',
                    lvl: 'not_assessed' as const,
                    sub: ['Algebraic multiplicity', 'Independent eigenbasis'],
                  },
                ].map((node) => (
                  <div
                    key={node.topic}
                    className="rounded-xl border border-white/10 bg-[#111827] p-4 space-y-3"
                  >
                    <span className="font-mono text-[11px] font-semibold text-[#94a3b8]">
                      {node.ref}
                    </span>
                    <p className="font-heading text-base font-bold text-white">{node.topic}</p>
                    <MasteryBadge level={node.lvl} />
                    <ul className="space-y-1.5 pt-2 border-t border-white/10 text-xs text-[#CBD5E1]">
                      {node.sub.map((s) => (
                        <li key={s} className="flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5 text-[#927BFF]" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'roadmap' && (
              <div className="space-y-3">
                {[
                  {
                    rank: 1,
                    priority: 'High Priority',
                    title: 'Review grounded notes & targeted practice for Eigenvalues',
                    time: '25 min',
                    reason:
                      '35% accuracy across 2 missed conceptual checks; prerequisite for Diagonalization.',
                  },
                  {
                    rank: 2,
                    priority: 'Medium Priority',
                    title: 'Work through determinant edge cases (det = 0)',
                    time: '18 min',
                    reason: '64% accuracy — close to the 80% Strong mastery threshold.',
                  },
                  {
                    rank: 3,
                    priority: 'Diagnostic',
                    title: 'Complete initial evidence check on Matrix Diagonalization',
                    time: '12 min',
                    reason: 'Insufficient assessment data (0/2 questions assessed).',
                  },
                ].map((step) => (
                  <div
                    key={step.rank}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111827] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6857F5]/25 text-xs font-bold text-[#A5B4FC] tabular-nums">
                        #{step.rank}
                      </span>
                      <div>
                        <p className="font-heading text-sm font-bold text-white">{step.title}</p>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">{step.reason}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs font-semibold">
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[#E2E8F0]">
                        {step.priority}
                      </span>
                      <span className="text-[#94A3B8] tabular-nums">{step.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6-Card Capability Grid (Top-Accent KPI Cards) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="margin-line mb-10 max-w-2xl">
          <p className="eyebrow-s">Core Capabilities</p>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight">
            Built like serious study software, not a noisy toy.
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className={`kpi-card ${card.accent} space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="editorial-badge bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                    {card.tag}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                  {card.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="eyebrow-s">Questions & Answers</p>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight">
            Frequently asked questions
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Clear answers on how Samajhai measures mastery and keeps your study grounded.
          </p>
        </div>
        <div className="panel-card-ink divide-y divide-[var(--border-subtle)] overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="p-5 sm:p-6">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-heading text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Editorial CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#111827] bg-gradient-to-br from-[#111827] via-[#192042] to-[#32278a] px-6 py-14 text-center text-[#F7F8FC] sm:px-12 shadow-[6px_6px_0_var(--brand-accent)]">
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex justify-center">
              <SamajhaiLogo variant="icon" tone="dark-bg" size="lg" />
            </div>
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Study with clarity, not guesswork.
            </h2>
            <p className="text-base text-[#CBD5E1]">
              Upload your next lecture PDF, run a 5-minute diagnostic, and let Samajhai show you
              exactly what deserves your focus tonight.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#6857F5] px-6 py-3.5 text-sm font-bold text-white shadow-[3px_3px_0_#27C6B4] transition-transform hover:-translate-y-0.5 hover:bg-[#927BFF]"
              >
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemoEnter}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:border-[#27C6B4] cursor-pointer"
              >
                <TrendingUp className="h-4 w-4 text-[#27C6B4]" />
                Explore Demo Workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SehatStock-Style Midnight Ink 4-Column Footer */}
      <footer className="bg-[#111827] text-[#F7F8FC] border-t border-white/10 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <SamajhaiLogo tone="dark-bg" size="md" />
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Don&apos;t Just Learn. Understand. — Evidence-based AI coaching grounded in your real
              lecture PDFs.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#27C6B4]">
              Product Modules
            </p>
            <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
              <li>
                <a href="#modules" className="hover:text-white">
                  PyMuPDF Topic Extractor
                </a>
              </li>
              <li>
                <a href="#gap-demo" className="hover:text-white">
                  Diagnostic Gap Engine
                </a>
              </li>
              <li>
                <a href="#preview" className="hover:text-white">
                  Adaptive Study Path
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#927BFF]">
              Workspace Access
            </p>
            <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
              <li>
                <Link to="/auth" className="hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=signup" className="hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/brand" className="hover:text-white">
                  Brand System
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#38BDF8]">
              Architecture
            </p>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              React 19 · FastAPI · Neon PostgreSQL · PyMuPDF · Deterministic Mastery Scoring.
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#27C6B4]">
              <BookOpen className="h-3.5 w-3.5" />
              Evidence-First EdTech
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
