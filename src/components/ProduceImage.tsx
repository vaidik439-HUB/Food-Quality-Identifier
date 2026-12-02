import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO } from '../utils/motionPresets';

interface ProduceImageProps {
  src: string;
  alt: string;
  className?: string;
  isScanning?: boolean;
}

export const ProduceImage: React.FC<ProduceImageProps> = ({
  src,
  alt,
  className = '',
  isScanning = false,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const scanOverlay = (
    <AnimatePresence>
      {isScanning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
          aria-hidden="true"
        >
          <div className="bv-laser-beam absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#34D399] to-transparent shadow-[0_0_18px_4px_rgba(52,211,153,0.65)]" />
          <div className="bv-laser-beam absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-emerald-400/25 to-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (hasError || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#EEF3EE] via-[#FAF8F4] to-[#E3E6DF] dark:from-[#1A2620] dark:via-[#121B16] dark:to-[#0B110E] text-[#565E59] dark:text-[#9CA8A1] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-7 h-7 text-[#15803D] dark:text-[#34D399] mb-2" />
        <span className="text-xs font-medium text-[#1B1E1C] dark:text-[#F2F5F2] line-clamp-2">{alt}</span>
        {scanOverlay}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <motion.img
        key={src}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        initial={{ opacity: 0.4, scale: 1.015 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
        className={className}
      />
      {scanOverlay}
    </div>
  );
};
