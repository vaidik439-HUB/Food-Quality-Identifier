import React from 'react';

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
      stroke: '#0D9F6E',
      text: 'text-[#006947]',
      surfaceTint: 'bg-[#0D9F6E]/10',
      borderTint: 'border-[#0D9F6E]/25',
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
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-mono font-bold tabular-nums leading-none ${
            size >= 88 ? 'text-2xl' : size >= 56 ? 'text-sm' : 'text-xs'
          } text-[#1E293B] dark:text-slate-100`}
        >
          {clamped}
        </span>
        {showLabel && size >= 80 && (
          <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            / 100
          </span>
        )}
      </div>
    </div>
  );
};
