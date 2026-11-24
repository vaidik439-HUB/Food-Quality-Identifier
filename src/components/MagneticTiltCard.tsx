import React, { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

interface MagneticTiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowTone?: 'emerald' | 'amber' | 'rose';
  maxTilt?: number;
}

export const MagneticTiltCard: React.FC<MagneticTiltCardProps> = ({
  children,
  className = '',
  glowTone = 'emerald',
  maxTilt = 3.5,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24, mass: 0.5 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !cardRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateX.set(-py * maxTilt * 2);
    rawRotateY.set(px * maxTilt * 2);
  };

  const handleMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const hoverGlowClass =
    glowTone === 'rose'
      ? 'hover:shadow-[0_14px_34px_-12px_rgba(225,29,72,0.28)]'
      : glowTone === 'amber'
        ? 'hover:shadow-[0_14px_34px_-12px_rgba(234,115,23,0.28)]'
        : 'hover:shadow-[0_14px_34px_-12px_rgba(13,159,110,0.26)]';

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        shouldReduceMotion
          ? undefined
          : {
              transformPerspective: 920,
              rotateX,
              rotateY,
            }
      }
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={`transition-shadow duration-200 ${hoverGlowClass} ${className}`}
    >
      {children}
    </motion.div>
  );
};
