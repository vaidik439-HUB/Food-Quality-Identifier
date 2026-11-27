import React from 'react';

interface SegmentedMeterProps {
  label: string;
  score: number;
  note: string;
}

export const SegmentedMeter: React.FC<SegmentedMeterProps> = ({ label, score, note }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const activeSegments = Math.round(clamped / 10);

  const fillColor =
    clamped >= 80
      ? 'bg-[#087F5B]'
      : clamped >= 50
        ? 'bg-[#EA7317]'
        : 'bg-[#E11D48]';

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-4 mb-1.5">
        <span className="text-sm font-semibold text-[#1E293B] dark:text-slate-100">{label}</span>
        <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
          {clamped}%
        </span>
      </div>
      <div className="grid grid-cols-10 gap-1 mb-1.5" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, index) => {
          const isFilled = index < activeSegments;
          return (
            <div
              key={index}
              className={`h-2 rounded-xs transition-colors duration-200 ${
                isFilled ? fillColor : 'bg-slate-200/80 dark:bg-slate-800'
              }`}
            />
          );
        })}
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{note}</p>
    </div>
  );
};
