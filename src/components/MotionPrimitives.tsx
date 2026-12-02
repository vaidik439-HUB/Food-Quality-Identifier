import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motionPresets';

/**
 * Aceternity UI — Card Spotlight
 * Tracks cursor position via MotionValues (zero React re-renders) to project
 * a soft emerald radial spotlight across interactive cards.
 */
interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  whileHoverY?: number;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  spotlightColor = 'rgba(34, 197, 94, 0.14)',
  whileHoverY = -4,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);

  const background = useMotionTemplate`radial-gradient(360px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !cardRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      whileHover={shouldReduceMotion ? undefined : { y: whileHoverY }}
      transition={SPRING_SNAPPY}
      className={`group relative overflow-hidden ${className}`}
    >
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background }}
        />
      )}
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </motion.div>
  );
};

/**
 * Aceternity UI — Moving Border CTA Button
 * Wraps the primary CTA in a crisp rotating emerald-lime conic border trace.
 */
interface MovingBorderButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  containerClassName?: string;
  innerClassName?: string;
}

export const MovingBorderButton: React.FC<MovingBorderButtonProps> = ({
  children,
  containerClassName = '',
  innerClassName = '',
  className = '',
  ...props
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      transition={SPRING_SNAPPY}
      className={`relative inline-flex rounded-[14px] p-[1.5px] overflow-hidden shadow-[0_12px_28px_-10px_rgba(18,56,42,0.52)] ${containerClassName}`}
    >
      {/* Rotating gradient perimeter */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[100%] ${
          shouldReduceMotion ? 'bg-[#34D399]' : 'bv-moving-border-spin'
        }`}
        style={
          shouldReduceMotion
            ? undefined
            : {
                background:
                  'conic-gradient(from 0deg, transparent 0deg 230deg, #15803D 280deg, #34D399 325deg, transparent 360deg)',
              }
        }
      />
      <button
        {...props}
        className={`relative z-10 bv-btn-sheen min-h-[48px] px-6 py-3 rounded-[12.5px] bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12382A] ${innerClassName} ${className}`}
      >
        {children}
      </button>
    </motion.div>
  );
};

/**
 * Aceternity UI + Animaster — Luminous Moving Border Frame
 * Adds an ambient traveling emerald/lime rim highlight around hero showcases.
 */
export const MovingBorderFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className={`relative rounded-[26px] p-[1.5px] overflow-hidden ${className}`}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[80%] ${
          shouldReduceMotion ? 'opacity-40' : 'bv-moving-border-spin opacity-80'
        }`}
        style={{
          background:
            'conic-gradient(from 90deg, rgba(148,163,184,0.18) 0deg 250deg, rgba(34,197,94,0.75) 300deg, rgba(190,242,100,0.9) 335deg, rgba(148,163,184,0.18) 360deg)',
        }}
      />
      <div className="relative z-10 rounded-[24px] overflow-hidden bg-[#0B110E] h-full w-full">
        {children}
      </div>
    </div>
  );
};

/**
 * Skiper UI — Dual-Layer Text Roll
 * Translates whole label vertically on parent group-hover while remaining
 * 100% ligature-safe for Hindi, Gujarati, Arabic RTL, Spanish, French, and English.
 */
export const TextRoll: React.FC<{
  children: string;
  className?: string;
  accentClassName?: string;
}> = ({ children, className = '', accentClassName = 'text-[#12382A] dark:text-[#34D399]' }) => {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <span className={className}>{children}</span>;
  }
  return (
    <span className={`relative inline-flex overflow-hidden leading-[1.2] ${className}`}>
      <span className="inline-block transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-[115%]">
        {children}
      </span>
      <span
        aria-hidden="true"
        className={`absolute inset-0 inline-block translate-y-[115%] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 ${accentClassName}`}
      >
        {children}
      </span>
    </span>
  );
};

/**
 * Animaster / Animata — Word-Level Blur Reveal
 * Animates each word cleanly with blur + vertical settle while keeping
 * Indic/Arabic word ligatures intact.
 */
export const BlurTextReveal: React.FC<{
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p';
}> = ({ text, className = '', as = 'h1' }) => {
  const shouldReduceMotion = useReducedMotion();
  const words = text.trim().split(/\s+/);
  const Tag = as === 'h2' ? motion.h2 : as === 'p' ? motion.p : motion.h1;

  if (shouldReduceMotion) {
    const PlainTag = as;
    return <PlainTag className={className}>{text}</PlainTag>;
  }

  return (
    <Tag
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
          },
        },
      }}
      className={className}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          variants={{
            hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
            visible: {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: { duration: 0.44, ease: EASE_OUT_EXPO },
            },
          }}
          className="inline-block me-[0.26em]"
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
};
