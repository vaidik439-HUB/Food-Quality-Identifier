import React from 'react';
import { motion } from 'motion/react';
import { EASE_OUT_EXPO } from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';

interface FreshnessRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

export function getVerdictColor(score: number): {
  stroke: string;
  text: string;
  surfaceTint: string;
  borderTint: string;
} {
  if (score >= 85) {
    return {
      stroke: '#15803D',
      text: 'text-[#12382A]',
      surfaceTint: 'bg-[#E6EFE8]',
      borderTint: 'border-[#15803D]/25',
    };
  }
  if (score >= 50) {
    return {
      stroke: '#B45309',
      text: 'text-[#B45309]',
      surfaceTint: 'bg-amber-50',
      borderTint: 'border-[#B45309]/30',
    };
  }
  return {
    stroke: '#B91C1C',
    text: 'text-[#B91C1C]',
    surfaceTint: 'bg-rose-50',
    borderTint: 'border-[#B91C1C]/30',
  };
}

export const FreshnessRing: React.FC<FreshnessRingProps> = ({
  score,
  size = 96,
  strokeWidth = 8,
  showLabel = true,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const palette = getVerdictColor(clamped);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-[#E3E6DF] dark:stroke-[#26352D]"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <AnimatedNumber
          value={clamped}
          className={`font-mono font-bold tabular-nums leading-none ${
            size >= 88 ? 'text-2xl' : size >= 56 ? 'text-sm' : 'text-xs'
          } text-[var(--fqi-ink)]`}
        />
        {showLabel && size >= 80 && (
          <span className="font-mono text-[10px] font-semibold text-[var(--fqi-ink-muted)] mt-1">
            / 100
          </span>
        )}
      </div>
    </div>
  );
};
