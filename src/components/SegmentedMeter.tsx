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
      ? 'bg-[#15803D] dark:bg-[#34D399]'
      : clamped >= 50
        ? 'bg-[#B45309] dark:bg-amber-400'
        : 'bg-[#B91C1C] dark:bg-rose-400';

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-4 mb-1.5">
        <span className="text-sm font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{label}</span>
        <AnimatedNumber
          value={clamped}
          suffix="%"
          className="font-mono text-xs font-semibold tabular-nums text-[#565E59] dark:text-[#9CA8A1]"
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
                isFilled ? fillColor : 'bg-[#E3E6DF] dark:bg-[#26352D]'
              }`}
            />
          );
        })}
      </div>
      <p className="text-xs text-[#565E59] dark:text-[#9CA8A1] leading-relaxed">{note}</p>
    </div>
  );
};
