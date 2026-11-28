import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SamajhaiLogo } from '@/components/brand/SamajhaiLogo';
import { PageTransition, ThemeToggle, UrduConceptBlock } from '@/components/ui/MotionPrimitives';

const PALETTE = [
  { name: 'Midnight Ink', hex: '#111827', role: 'Primary Ink & Dark Surface' },
  { name: 'Samajhai Indigo', hex: '#6857F5', role: 'Primary Brand & Action' },
  { name: 'Insight Violet', hex: '#927BFF', role: 'Secondary Accent & Path Start' },
  { name: 'Clarity Teal', hex: '#27C6B4', role: 'Clarity Spark & Verified Mastery' },
  { name: 'Cloud', hex: '#F7F8FC', role: 'Light Default Canvas' },
  { name: 'Mist', hex: '#E7E9F2', role: 'Hairline Borders & Dividers' },
  { name: 'Slate', hex: '#64748B', role: 'Muted Labels & Metadata' },
];

export function BrandSystemPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ArrowLeft className="h-4 w-4" />
            Back to Samajhai
          </Link>
          <SamajhaiLogo size="md" />
          <ThemeToggle compact />
        </div>
      </header>

      <PageTransition className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
        <div className="max-w-2xl space-y-3">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">
            Samajhai Brand Identity System
          </h1>
          <p className="text-base text-[var(--text-secondary)]">
            Official visual language for Samajhai — &ldquo;Don&apos;t Just Learn. Understand.&rdquo;
          </p>
        </div>

        {/* Logo Matrix */}
        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-bold">Logo Suite</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-[#E7E9F2] bg-[#F7F8FC] p-6 flex flex-col items-start justify-between gap-4">
              <span className="text-xs font-semibold text-[#64748B]">Primary Horizontal · Light</span>
              <SamajhaiLogo variant="horizontal" tone="light-bg" size="lg" />
            </div>
            <div className="rounded-2xl border border-[#243047] bg-[#111827] p-6 flex flex-col items-start justify-between gap-4">
              <span className="text-xs font-semibold text-[#94A3B8]">Primary Horizontal · Dark</span>
              <SamajhaiLogo variant="horizontal" tone="dark-bg" size="lg" />
            </div>
            <div className="rounded-2xl border border-[#E7E9F2] bg-[#FFFFFF] p-6 flex flex-col items-start justify-between gap-4">
              <span className="text-xs font-semibold text-[#64748B]">Monochrome Dark</span>
              <SamajhaiLogo variant="horizontal" tone="mono-dark" size="lg" />
            </div>
            <div className="rounded-2xl border border-[#E7E9F2] bg-[#F7F8FC] p-6 flex flex-col items-center justify-between gap-4">
              <span className="text-xs font-semibold text-[#64748B] self-start">Vertical Stacked</span>
              <SamajhaiLogo variant="vertical" tone="light-bg" size="md" />
            </div>
            <div className="rounded-2xl border border-[#243047] bg-[#111827] p-6 flex flex-col items-center justify-between gap-4">
              <span className="text-xs font-semibold text-[#94A3B8] self-start">Monochrome Light</span>
              <SamajhaiLogo variant="vertical" tone="mono-light" size="md" />
            </div>
            <div className="rounded-2xl border border-[#E7E9F2] bg-[#FFFFFF] p-6 flex flex-col items-center justify-between gap-4">
              <span className="text-xs font-semibold text-[#64748B] self-start">App Icon &amp; Mark</span>
              <div className="flex items-center gap-4">
                <img src="/brand/logos/app-icon/samajhai-app-icon.svg" alt="Samajhai dark app icon" className="h-14 w-14 rounded-2xl" />
                <img src="/brand/logos/app-icon/samajhai-app-icon-light.svg" alt="Samajhai light app icon" className="h-14 w-14 rounded-2xl" />
                <SamajhaiLogo variant="icon" tone="light-bg" size="xl" />
              </div>
            </div>
          </div>
        </section>

        {/* Color System */}
        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-bold">Color System</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PALETTE.map((c) => (
              <div key={c.hex} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
                <div className="h-20 w-full border-b border-[var(--border-subtle)]" style={{ backgroundColor: c.hex }} />
                <div className="p-4">
                  <p className="font-heading text-sm font-bold">{c.name}</p>
                  <p className="text-xs font-mono text-[var(--text-muted)]">{c.hex}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-bold">Typography</h2>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">Manrope — Headings &amp; Wordmark</p>
              <p className="font-heading text-3xl font-extrabold mt-1">
                Don&apos;t Just Learn. Understand.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">Inter — Body &amp; Interface Text</p>
              <p className="mt-1 text-base text-[var(--text-secondary)] max-w-2xl">
                Meet your personal AI learning coach. Discover what you know, identify your
                knowledge gaps, and follow a learning path designed around you.
              </p>
            </div>
            <UrduConceptBlock
              text="سمجھائی آپ کو رٹنے کے بجائے اصل تصور اور بنیادی منطق سمجھنے میں مدد دیتا ہے۔"
              title="Noto Nastaliq Urdu — Optional Bilingual Conceptual Support"
            />
          </div>
        </section>
      </PageTransition>
    </div>
  );
}
