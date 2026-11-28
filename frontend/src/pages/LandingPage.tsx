import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileText,
  Layers,
  Network,
  RefreshCw,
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
    summary: 'Upload syllabus PDFs or lecture slides. PyMuPDF preserves exact page references for every concept.',
    metric: '100% source-grounded',
    tone: 'var(--brand-secondary)',
  },
  {
    id: 'diagnose',
    step: '2',
    title: 'Diagnostic Check',
    status: '6 conceptual questions',
    summary: 'Targeted MCQ, conceptual, and application items probe real understanding — never generic trivia.',
    metric: 'Evidence threshold ≥ 2',
    tone: 'var(--brand-primary)',
  },
  {
    id: 'gap',
    step: '3',
    title: 'Gap Detected',
    status: 'Needs Attention · 35%',
    summary: 'Samajhai pinpoints the exact prerequisite gap holding you back instead of making you re-read everything.',
    metric: 'Prerequisite isolated',
    tone: '#D97706',
  },
  {
    id: 'clarity',
    step: '4',
    title: 'Verified Clarity',
    status: 'Retest Strong · 90%',
    summary: 'Practice with Socratic coaching, optional Urdu conceptual bridges, and verify growth on a fresh retest.',
    metric: '+55% measured delta',
    tone: 'var(--samajhai-teal)',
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

export function LandingPage() {
  const { isAuthenticated, loginDemo } = useAuth();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [activeStage, setActiveStage] = useState(0);
  const [activeTab, setActiveTab] = useState<(typeof DASHBOARD_TABS)[number]['id']>('mastery');
  const [selectedGapIdx, setSelectedGapIdx] = useState(0);
  const [showUrduDemo, setShowUrduDemo] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);

  const selectedGap = GAP_DEMO_ITEMS[selectedGapIdx];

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
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Header Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <SamajhaiLogo size="md" animated />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition-colors">
              How It Works
            </a>
            <a href="#gap-demo" className="hover:text-[var(--text-primary)] transition-colors">
              Gap Detection
            </a>
            <a href="#preview" className="hover:text-[var(--text-primary)] transition-colors">
              Product
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition-colors">
              FAQ
            </a>
            <Link to="/brand" className="hover:text-[var(--text-primary)] transition-colors">
              Brand System
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden sm:inline-flex items-center rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
                >
                  Start Learning
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div
          className="pointer-events-none absolute inset-x-0 -top-24 h-80 opacity-45"
          style={{
            background:
              'radial-gradient(60% 60% at 50% 0%, rgba(104,87,245,0.16) 0%, rgba(39,198,180,0.08) 55%, transparent 100%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              className="lg:col-span-6 space-y-6"
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--brand-accent)]" />
                <span>Your Personal AI Learning Coach</span>
              </div>

              <h1 className="font-heading text-4xl font-extrabold tracking-[-0.035em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                Don&apos;t Just Learn. Understand.
              </h1>

              <p className="max-w-xl text-base text-[var(--text-secondary)] sm:text-lg leading-relaxed">
                Meet your personal AI learning coach. Discover what you know, identify your
                knowledge gaps, and follow a learning path designed around you.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/auth?mode=signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-6 py-3.5 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-all hover:bg-[var(--brand-primary-hover)]"
                >
                  Start Learning
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-subtle)]"
                >
                  Explore How It Works
                </a>
                <button
                  type="button"
                  onClick={handleDemoEnter}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3.5 text-sm font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {demoLoading ? 'Opening Demo...' : 'Try Interactive Demo'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs">
                <div>
                  <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                    PDF-Grounded
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">
                    Page citations for every concept
                  </p>
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                    Measured Mastery
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">
                    Deterministic gap classification
                  </p>
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                    Bilingual Bridge
                  </p>
                  <p className="mt-0.5 text-[var(--text-muted)]">
                    Optional Urdu conceptual cues
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Animated Learning-Path Visualization */}
            <motion.div
              className="lg:col-span-6"
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 shadow-[var(--shadow-lg)]">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Clarity Trajectory
                    </p>
                    <p className="font-heading text-base font-bold text-[var(--text-primary)]">
                      From scattered notes to verified understanding
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--brand-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-accent-text)]">
                    Live Model
                  </span>
                </div>

                {/* SVG Animated Trajectory */}
                <div className="my-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <svg viewBox="0 0 420 120" className="w-full h-28 overflow-visible" aria-hidden="true">
                    {/* Subtle architectural grid lines */}
                    {[30, 62, 94].map((y) => (
                      <line
                        key={y}
                        x1="12"
                        y1={y}
                        x2="408"
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeDasharray="3 5"
                        strokeWidth="1"
                      />
                    ))}
                    {/* Faded confusion/distraction branches */}
                    <path
                      d="M 28 84 C 72 42, 108 32, 148 44"
                      fill="none"
                      stroke="#927BFF"
                      strokeOpacity="0.3"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    <path
                      d="M 165 70 C 208 102, 244 100, 276 82"
                      fill="none"
                      stroke="#64748B"
                      strokeOpacity="0.28"
                      strokeWidth="1.75"
                      strokeDasharray="3 4"
                    />
                    <path
                      d="M 28 84 C 80 41, 110 94, 165 70 C 220 46, 240 88, 292 54 L 386 24"
                      fill="none"
                      stroke="var(--border-subtle)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                    <motion.path
                      d="M 28 84 C 80 41, 110 94, 165 70 C 220 46, 240 88, 292 54 L 386 24"
                      fill="none"
                      stroke="url(#samajhaiPathGrad)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      initial={prefersReduced ? false : { pathLength: 0.25 }}
                      animate={{ pathLength: (activeStage + 1) / PATH_STAGES.length }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    />
                    {/* Clarity spark at final node */}
                    <path
                      d="M 402 5 L 404.5 11.5 L 411 14 L 404.5 16.5 L 402 23 L 399.5 16.5 L 393 14 L 399.5 11.5 Z"
                      fill="#27C6B4"
                      opacity={activeStage === 3 ? 1 : 0.4}
                    />
                    <defs>
                      <linearGradient id="samajhaiPathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#927BFF" />
                        <stop offset="60%" stopColor="#6857F5" />
                        <stop offset="100%" stopColor="#27C6B4" />
                      </linearGradient>
                    </defs>
                    {[
                      { x: 28, y: 84 },
                      { x: 165, y: 70 },
                      { x: 292, y: 54 },
                      { x: 386, y: 24 },
                    ].map((pt, idx) => {
                      const isCurrent = idx === activeStage;
                      const isReached = idx <= activeStage;
                      return (
                        <g
                          key={idx}
                          className="cursor-pointer"
                          onClick={() => setActiveStage(idx)}
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isCurrent ? 10 : 7}
                            fill={isReached ? PATH_STAGES[idx].tone : 'var(--bg-surface)'}
                            stroke={isReached ? 'var(--bg-surface)' : 'var(--border-strong)'}
                            strokeWidth="2.5"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Interactive Stage Selector */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {PATH_STAGES.map((st, idx) => {
                    const selected = idx === activeStage;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setActiveStage(idx)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--brand-primary)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
                            style={{ backgroundColor: st.tone }}
                          >
                            {st.step}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                          {st.title}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                      {PATH_STAGES[activeStage].title}
                    </p>
                    <span className="rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-primary)] tabular-nums">
                      {PATH_STAGES[activeStage].status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    {PATH_STAGES[activeStage].summary}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Hours of highlighting feel productive — until the exam changes the framing.
            </h2>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">
              Most students don&apos;t struggle from lack of effort. They struggle because one
              quietly misunderstood prerequisite two lectures back causes advanced topics built on
              top of it to collapse into fragile memorization.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="font-heading text-sm font-bold">Passive Repetition</p>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                Re-reading familiar chapters hides blind spots behind surface recognition.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <p className="font-heading text-sm font-bold text-[var(--brand-accent-text)]">
                Prerequisite Clarity
              </p>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                Samajhai tests reasoning directly, isolating the exact missing link in minutes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Samajhai vs Generic AI + How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Built for genuine conceptual mastery — not passive chat.
          </h2>
          <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
            Generic AI tools hand you answers without checking what you actually grasp. Samajhai
            maps your syllabus, tests your reasoning, isolates weak prerequisites, and verifies real
            improvement over time.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: FileText,
              title: 'Upload Course Materials',
              desc: 'Drop lecture slides or textbook PDFs. Every extracted chapter, topic, and objective keeps its source page reference.',
            },
            {
              icon: Network,
              title: 'Explore Topic Maps',
              desc: 'See how concepts depend on each other so you never waste exam prep memorizing advanced chapters on shaky basics.',
            },
            {
              icon: ClipboardCheck,
              title: 'Diagnose Knowledge Gaps',
              desc: 'Take structured MCQ, conceptual, and application checks scored by a transparent deterministic mastery engine.',
            },
            {
              icon: RefreshCw,
              title: 'Practice & Retest',
              desc: 'Follow an adaptive roadmap, learn with Socratic guidance, and compare before-and-after accuracy on retests.',
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)]"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-bold text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Knowledge-Gap Detection Demonstration */}
      <section
        id="gap-demo"
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                See how knowledge-gap detection works
              </h2>
              <p className="mt-2 text-base text-[var(--text-secondary)]">
                Inspect a concept below to see how Samajhai separates measured accuracy from AI
                explanations and turns missed questions into targeted recovery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUrduDemo((prev) => !prev)}
              className="self-start rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer transition-colors"
            >
              {showUrduDemo ? 'Hide Urdu Conceptual Bridge' : 'Show Urdu Conceptual Bridge (اردو)'}
            </button>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              {GAP_DEMO_ITEMS.map((item, idx) => {
                const active = idx === selectedGapIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedGapIdx(idx)}
                    className={`w-full rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--bg-canvas)] shadow-[var(--shadow-md)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {item.course}
                      </span>
                      <MasteryBadge level={item.level} score={item.accuracy} />
                    </div>
                    <p className="mt-2 font-heading text-base font-bold text-[var(--text-primary)]">
                      {item.topic}
                    </p>
                    <div className="mt-3">
                      <AnimatedProgressBar
                        value={item.accuracy}
                        color={
                          item.level === 'strong'
                            ? 'var(--samajhai-teal)'
                            : item.level === 'developing'
                              ? 'var(--brand-primary)'
                              : '#D97706'
                        }
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Prerequisite Link · {selectedGap.prereq}
                  </p>
                  <h3 className="font-heading text-xl font-bold text-[var(--text-primary)]">
                    {selectedGap.topic}
                  </h3>
                </div>
                <MasteryBadge level={selectedGap.level} score={selectedGap.accuracy} />
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Measured Evidence &amp; Misconception
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--text-primary)] leading-relaxed">
                    {selectedGap.diagnosis}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                    AI Coach Targeted Explanation
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {selectedGap.coachFix}
                  </p>
                </div>

                {showUrduDemo && (
                  <UrduConceptBlock text={selectedGap.urdu} title="Optional Urdu Bridge (سمجھ)" />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Dashboard Preview */}
      <section id="preview" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Inside your Samajhai workspace
            </h2>
            <p className="mt-2 max-w-2xl text-base text-[var(--text-secondary)]">
              Every course, uploaded document, concept graph, and diagnostic retest stays
              connected in one calm, focused study environment.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {DASHBOARD_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[var(--brand-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-lg)]">
          {activeTab === 'mastery' && (
            <div className="grid gap-6 md:grid-cols-3">
              <div className="md:col-span-2 space-y-3">
                <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                  Course Topic Mastery — MATH-204
                </h3>
                {[
                  { name: 'Vector Spaces & Linear Transformations', acc: 92, lvl: 'strong' as const },
                  { name: 'Determinants & Invertibility', acc: 64, lvl: 'developing' as const },
                  { name: 'Eigenvalues & Characteristic Equations', acc: 35, lvl: 'needs_attention' as const },
                  { name: 'Matrix Diagonalization', acc: 0, lvl: 'not_assessed' as const },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[var(--text-primary)]">{row.name}</p>
                      <div className="mt-2 w-48 max-w-full">
                        <AnimatedProgressBar
                          value={row.lvl === 'not_assessed' ? 0 : row.acc}
                          color={
                            row.lvl === 'strong'
                              ? 'var(--samajhai-teal)'
                              : row.lvl === 'developing'
                                ? 'var(--brand-primary)'
                                : '#D97706'
                          }
                        />
                      </div>
                    </div>
                    <MasteryBadge level={row.lvl} score={row.acc} />
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent-text)]">
                    <TrendingUp className="h-4 w-4" />
                    Progress Tracking
                  </div>
                  <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                    50% → 86%
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Measured accuracy jump after closing the Eigenvalues prerequisite gap and
                    completing a verified retest.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDemoEnter}
                  className="mt-6 w-full rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer transition-colors"
                >
                  Explore Live Workspace
                </button>
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  ch: 'Chapter 1 · Foundations',
                  topic: 'Linear Transformations',
                  ref: 'p. 1',
                  sub: ['Basis & Coordinates', 'Column Space & Null Space'],
                  lvl: 'strong' as const,
                },
                {
                  ch: 'Chapter 2 · Invertibility',
                  topic: 'Determinants & Volume',
                  ref: 'p. 2',
                  sub: ['Signed Volume Scaling', 'Singular Matrix Collapse'],
                  lvl: 'developing' as const,
                },
                {
                  ch: 'Chapter 3 · Spectral Theory',
                  topic: 'Eigenvalues & Eigenvectors',
                  ref: 'p. 3',
                  sub: ['Invariant Directions', 'Characteristic Polynomial'],
                  lvl: 'needs_attention' as const,
                },
              ].map((node) => (
                <div
                  key={node.topic}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>{node.ch}</span>
                    <span>{node.ref}</span>
                  </div>
                  <p className="font-heading text-base font-bold text-[var(--text-primary)]">
                    {node.topic}
                  </p>
                  <MasteryBadge level={node.lvl} />
                  <ul className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    {node.sub.map((s) => (
                      <li key={s} className="flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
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
                  reason: '35% accuracy across 2 missed conceptual checks; prerequisite for Diagonalization.',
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary-soft)] text-xs font-bold text-[var(--brand-primary)] tabular-nums">
                      #{step.rank}
                    </span>
                    <div>
                      <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{step.reason}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs font-semibold">
                    <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                      {step.priority}
                    </span>
                    <span className="text-[var(--text-muted)] tabular-nums">{step.time}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight">
            Frequently asked questions
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Clear answers on how Samajhai measures mastery and keeps your study grounded.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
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

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#111827] px-6 py-14 text-center text-[#F7F8FC] sm:px-12 shadow-[var(--shadow-lg)]">
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex justify-center">
              <SamajhaiLogo variant="icon" tone="dark-bg" size="lg" />
            </div>
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[#F7F8FC] sm:text-4xl">
              Study with clarity, not guesswork.
            </h2>
            <p className="text-base text-[#CBD5E1]">
              Upload your next lecture PDF, run a 5-minute diagnostic, and let Samajhai show you
              exactly what deserves your focus tonight.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/auth?mode=signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#6857F5] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#927BFF]"
              >
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemoEnter}
                className="inline-flex items-center gap-2 rounded-xl border border-[#334155] bg-[#182235] px-5 py-3.5 text-sm font-semibold text-[#F7F8FC] transition-colors hover:border-[#927BFF] cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[#27C6B4]" />
                Explore Demo Workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-2">
            <SamajhaiLogo size="md" />
            <p className="text-sm text-[var(--text-secondary)]">
              Don&apos;t Just Learn. Understand. — Your Personal AI Learning Coach.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[var(--text-secondary)]">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)]">
              How It Works
            </a>
            <a href="#gap-demo" className="hover:text-[var(--text-primary)]">
              Gap Engine
            </a>
            <Link to="/brand" className="hover:text-[var(--text-primary)]">
              Brand Guidelines
            </Link>
            <Link to="/auth" className="hover:text-[var(--text-primary)]">
              Sign In
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-accent)]" />
              Evidence-based EdTech
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
