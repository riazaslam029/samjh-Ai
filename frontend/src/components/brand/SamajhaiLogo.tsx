import { motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';

export type LogoVariant = 'horizontal' | 'vertical' | 'icon' | 'wordmark';
export type LogoTone = 'auto' | 'light-bg' | 'dark-bg' | 'mono-dark' | 'mono-light';

interface SamajhaiLogoProps {
  variant?: LogoVariant;
  tone?: LogoTone;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: 24,
  md: 30,
  lg: 38,
  xl: 48,
};

const WORDMARK_CLASSES = {
  sm: 'text-[1.15rem]',
  md: 'text-[1.38rem]',
  lg: 'text-[1.72rem]',
  xl: 'text-[2.15rem]',
};

export function SamajhaiMark({
  size = 32,
  tone = 'auto',
  animated = false,
}: {
  size?: number;
  tone?: LogoTone;
  animated?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const prefersReduced = useReducedMotion();
  const effectiveTone =
    tone === 'auto' ? (resolvedTheme === 'dark' ? 'dark-bg' : 'light-bg') : tone;

  const isMonoDark = effectiveTone === 'mono-dark';
  const isMonoLight = effectiveTone === 'mono-light';
  const isDarkBg = effectiveTone === 'dark-bg';

  const waveStroke = isMonoDark
    ? '#111827'
    : isMonoLight
      ? '#F7F8FC'
      : isDarkBg
        ? '#6857F5'
        : '#927BFF';
  const checkStroke = isMonoDark
    ? '#111827'
    : isMonoLight
      ? '#F7F8FC'
      : isDarkBg
        ? '#927BFF'
        : '#6857F5';
  const sparkFill = isMonoDark ? '#111827' : isMonoLight ? '#F7F8FC' : '#27C6B4';

  const shouldAnimate = animated && !prefersReduced;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <motion.path
        d="M7.5 31.5C9.8 25.8 13.2 25.8 15.8 31.5L19.5 37.5"
        stroke={waveStroke}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0.2, opacity: 0.5 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M15.8 31.5L19.5 37.5L31.8 21"
        stroke={checkStroke}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0.2, opacity: 0.5 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M36 9.2C36.3 12.6 37.9 14.2 41.3 14.5C37.9 14.8 36.3 16.4 36 19.8C35.7 16.4 34.1 14.8 30.7 14.5C34.1 14.2 35.7 12.6 36 9.2Z"
        fill={sparkFill}
        initial={shouldAnimate ? { scale: 0.6, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function SamajhaiLogo({
  variant = 'horizontal',
  tone = 'auto',
  size = 'md',
  animated = false,
  className = '',
}: SamajhaiLogoProps) {
  const { resolvedTheme } = useTheme();
  const effectiveTone =
    tone === 'auto' ? (resolvedTheme === 'dark' ? 'dark-bg' : 'light-bg') : tone;

  const textColor =
    effectiveTone === 'dark-bg' || effectiveTone === 'mono-light'
      ? 'text-[#F7F8FC]'
      : 'text-[#111827]';

  const dotColor =
    effectiveTone === 'mono-dark'
      ? 'text-[#111827]'
      : effectiveTone === 'mono-light'
        ? 'text-[#F7F8FC]'
        : 'text-[#27C6B4]';

  const iconPx = ICON_SIZES[size];

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center ${className}`} aria-label="Samajhai">
        <SamajhaiMark size={iconPx} tone={effectiveTone} animated={animated} />
      </span>
    );
  }

  const wordmark = (
    <span
      className={`font-heading font-extrabold tracking-[-0.04em] leading-none select-none ${WORDMARK_CLASSES[size]} ${textColor}`}
    >
      samajhai<span className={dotColor}>.</span>
    </span>
  );

  if (variant === 'wordmark') {
    return <span className={`inline-flex items-center ${className}`}>{wordmark}</span>;
  }

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <SamajhaiMark size={Math.round(iconPx * 1.25)} tone={effectiveTone} animated={animated} />
        {wordmark}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SamajhaiMark size={iconPx} tone={effectiveTone} animated={animated} />
      {wordmark}
    </span>
  );
}
