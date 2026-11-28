# Samajhai — Official Brand Guidelines

**Brand Name:** Samajhai  
**Wordmark:** `samajhai.`  
**Official Tagline:** *Don't Just Learn. Understand.*  
**Product Description:** *Your Personal AI Learning Coach.*

---

## 1. Brand Story & Personality

**Samajhai** unites **Samajh** (understanding) with **AI** (Artificial Intelligence). Rather than acting as a passive answer machine or generic chatbot, Samajhai empowers university students to uncover what they actually know, isolate prerequisite knowledge gaps, and move from surface memorization to verified conceptual clarity.

### Brand Traits
- **Intelligent & Evidence-Based** — Separates AI-generated explanations from measured topic mastery.
- **Modern & Minimal** — Calm editorial hierarchy with generous whitespace and tabular metrics.
- **Friendly & International** — Clean global geometry with optional `Noto Nastaliq Urdu` conceptual bridges (`سمجھ`).
- **Trustworthy & Serious** — Zero childish visuals, zero generic AI robots, zero graduation caps, zero overused brain tropes, and zero emoji icons.

---

## 2. Logo System

### Symbol Concept ("Path to Clarity")
The Samajhai emblem encodes an abstract learning journey moving from uncertainty toward verified clarity:
1. **Ascending Inquiry Curve** (`Insight Violet #927BFF`): Initial exploration resolving out of confusion.
2. **Understanding Checkmark** (`Samajhai Indigo #6857F5`): A confident geometric inflection representing verified comprehension.
3. **Clarity Spark** (`Clarity Teal #27C6B4`): A 4-point geometric insight star crowning the apex of understanding.

### Wordmark Specification
- Lowercase geometric lettering: `samajhai.`
- Font: **Manrope ExtraBold (800)**, tracking `-0.04em`, with the terminal period accented in Clarity Teal (`#27C6B4`) on full-color lockups.

### Asset Directory (`frontend/public/brand/logos/`)
| Variant | Light Background | Dark Background | Monochrome |
|---|---|---|---|
| **Primary Horizontal** | `horizontal/samajhai-horizontal-light.svg` | `horizontal/samajhai-horizontal-dark.svg` | `horizontal/samajhai-horizontal-mono-dark.svg`, `samajhai-horizontal-mono-light.svg` |
| **Vertical Stacked** | `vertical/samajhai-vertical-light.svg` | `vertical/samajhai-vertical-dark.svg` | `vertical/samajhai-vertical-mono-dark.svg`, `samajhai-vertical-mono-light.svg` |
| **Icon Only** | `icon-only/samajhai-icon-light.svg` | `icon-only/samajhai-icon-dark.svg` | `monochrome/samajhai-icon-mono-dark.svg`, `samajhai-icon-mono-light.svg` |
| **Wordmark Only** | `wordmark/samajhai-wordmark-light.svg` | `wordmark/samajhai-wordmark-dark.svg` | — |
| **App Icon & Favicon** | `app-icon/samajhai-app-icon-light.svg`, `public/favicon.svg` | `app-icon/samajhai-app-icon.svg` | `public/brand/icons/*.png` |

### Clear Space & Minimum Sizes
- Maintain clear space equal to `0.5x` icon height on all four sides.
- Minimum digital width: `120px` (full horizontal), `24px` (icon only), `16px` (favicon).
- Never stretch, rotate, add drop shadows, apply unauthorized gradients, or alter stroke proportions.

---

## 3. Color System & Design Tokens

Defined in [`frontend/src/styles/tokens.css`](../frontend/src/styles/tokens.css).

### Primary Palette
| Token Name | Hex | Role |
|---|---|---|
| **Midnight Ink** | `#111827` | Primary text on light surfaces; dark-mode card surface |
| **Samajhai Indigo** | `#6857F5` | Primary brand CTA, active states, focus accents |
| **Insight Violet** | `#927BFF` | Secondary path accent, highlights |
| **Clarity Teal** | `#27C6B4` | Clarity spark, verified mastery indicators |

### Supporting Palette
| Token Name | Hex | Role |
|---|---|---|
| **Cloud** | `#F7F8FC` | Default light-mode application canvas |
| **Mist** | `#E7E9F2` | Hairline borders and structural dividers |
| **Slate** | `#64748B` | Muted metadata and secondary captions |

### Accessibility Contrast Rules
- White (`#FFFFFF`) on **Samajhai Indigo** (`#6857F5`) exceeds `4.9:1` WCAG AA contrast.
- On light surfaces (`#F7F8FC` / `#FFFFFF`), small teal labels use `--brand-accent-text` (`#0F766E`) to ensure `>5.3:1` readability, reserving `#27C6B4` for graphic accents, indicators, and dark-surface contrast.
- **Light mode is the default experience**, with full **Dark mode** support (`#0B0F19` canvas / `#111827` Midnight Ink surface).

---

## 4. Typography

| Role | Typeface | Weights | Usage |
|---|---|---|---|
| **Headings & Wordmark** | `Manrope` | 500, 600, 700, 800 | Hero headlines, page titles, section headers, `samajhai.` |
| **Body & Interface** | `Inter` | 400, 500, 600, 700 | Body copy, forms, buttons, tables (`tabular-nums` for scores) |
| **Urdu Conceptual Bridge** | `Noto Nastaliq Urdu` | 400, 700 | Optional RTL Urdu conceptual summaries (`line-height: 2.15`) |

---

## 5. Mastery Status Semantics

| Mastery Band | Criteria | Token |
|---|---|---|
| **Strong** | `80% – 100%` (evidence ≥ 2 questions) | `--status-strong-*` (Teal) |
| **Developing** | `50% – 79%` (evidence ≥ 2 questions) | `--status-developing-*` (Indigo) |
| **Needs Attention** | `< 50%` (evidence ≥ 2 questions) | `--status-attention-*` (Amber) |
| **Not Enough Data** | `< 2` questions assessed | `--status-neutral-*` (Slate) |

---

## 6. Motion Guidelines

- Powered by **Framer Motion** wrapped in `<MotionConfig reducedMotion="user">`.
- Keep transitions purposeful and lightweight (`0.28s–0.55s`, cubic-bezier `[0.22, 1, 0.36, 1]`): page transitions, progress bars, topic map selection, and learning-path draws.
- Respect both OS `prefers-reduced-motion` and the in-app **Minimize Interface Motion** setting.
