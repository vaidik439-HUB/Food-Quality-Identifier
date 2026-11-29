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
      stroke: '#087F5B',
      text: 'text-[#066346]',
      surfaceTint: 'bg-[#087F5B]/10',
      borderTint: 'border-[#087F5B]/25',
    };
  }
  if (score >= 50) {
    return {
      stroke: '#EA7317',
      text: 'text-[#9A4600]',
      surfaceTint: 'bg-[#EA7317]/10',
      borderTint: 'border-[#EA7317]/30',
    };
  }
  return {
    stroke: '#E11D48',
    text: 'text-[#BA1A1A]',
    surfaceTint: 'bg-[#E11D48]/10',
    borderTint: 'border-[#E11D48]/30',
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
          className="stroke-slate-200 dark:stroke-slate-800"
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
          } text-[#1E293B] dark:text-slate-100`}
        />
        {showLabel && size >= 80 && (
          <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            / 100
          </span>
        )}
      </div>
    </div>
  );
};
