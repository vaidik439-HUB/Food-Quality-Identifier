import React from 'react';
import { motion } from 'motion/react';
import { EASE_OUT_EXPO } from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';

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
        <AnimatedNumber
          value={clamped}
          suffix="%"
          className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300"
        />
      </div>
      <div className="grid grid-cols-10 gap-1 mb-1.5" aria-hidden="true">
        {Array.from({ length: 10 }).map((_, index) => {
          const isFilled = index < activeSegments;
          return (
            <motion.div
              key={`${index}-${isFilled ? 'on' : 'off'}`}
              initial={isFilled ? { scaleY: 0.35, opacity: 0.3 } : false}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{
                duration: 0.28,
                delay: isFilled ? index * 0.024 : 0,
                ease: EASE_OUT_EXPO,
              }}
              className={`h-2 rounded-xs transition-colors duration-200 origin-bottom ${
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
