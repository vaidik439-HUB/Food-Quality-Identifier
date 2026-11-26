import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';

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

  const scanOverlay = isScanning ? (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      aria-hidden="true"
    >
      <div className="bv-laser-beam absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#34D399] to-transparent shadow-[0_0_18px_4px_rgba(52,211,153,0.65)]" />
      <div className="bv-laser-beam absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-emerald-400/20 to-transparent" />
    </div>
  ) : null;

  if (hasError || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-950 text-slate-500 dark:text-slate-400 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-7 h-7 text-[#0D9F6E] dark:text-emerald-400 mb-2" />
        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 line-clamp-2">{alt}</span>
        {scanOverlay}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
      {scanOverlay}
    </div>
  );
};
