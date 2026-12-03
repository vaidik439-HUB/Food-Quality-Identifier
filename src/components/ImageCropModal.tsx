import React, { useCallback, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { Crop, RotateCw, Check, RefreshCw, Maximize2, X, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import type { SupportedLanguage } from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motionPresets';
import {
  getCroppedImagePayloads,
  type CropPixelRect,
} from '../utils/imageHelpers';

interface ImageCropModalProps {
  open: boolean;
  imageSrc: string | null;
  language: SupportedLanguage;
  onCancel: () => void;
  onRetakeOrReplace: () => void;
  onConfirm: (payload: {
    base64: string;
    mimeType: string;
    previewUrl: string;
    firestoreThumbnailUrl: string;
  }) => void;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  open,
  imageSrc,
  language,
  onCancel,
  onRetakeOrReplace,
  onConfirm,
}) => {
  const s = V2_STRINGS[language].crop;
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<number>(4 / 3);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropPixelRect | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setCroppedAreaPixels(null);
    setCropError(null);
  }, [imageSrc, open]);

  const onCropComplete = useCallback((_croppedArea: Area, areaPixels: Area) => {
    setCroppedAreaPixels({
      x: areaPixels.x,
      y: areaPixels.y,
      width: areaPixels.width,
      height: areaPixels.height,
    });
  }, []);

  if (!open || !imageSrc) return null;

  const handleUseFull = async () => {
    if (isApplying) return;
    setIsApplying(true);
    setCropError(null);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode uploaded photo.'));
        el.src = imageSrc;
      });
      const w = img.naturalWidth || img.width || 640;
      const h = img.naturalHeight || img.height || 480;
      const payloads = await getCroppedImagePayloads(
        imageSrc,
        { x: 0, y: 0, width: w, height: h },
        rotation
      );
      onConfirm(payloads);
    } catch (err) {
      setCropError(err instanceof Error ? err.message : 'Unable to prepare this photo. Please try another image.');
    } finally {
      setIsApplying(false);
    }
  };

  const handleApplyCrop = async () => {
    if (isApplying) return;
    if (!croppedAreaPixels || croppedAreaPixels.width <= 2 || croppedAreaPixels.height <= 2) {
      await handleUseFull();
      return;
    }
    setIsApplying(true);
    setCropError(null);
    try {
      const payloads = await getCroppedImagePayloads(imageSrc, croppedAreaPixels, rotation);
      onConfirm(payloads);
    } catch (err) {
      setCropError(err instanceof Error ? err.message : 'Unable to crop this photo. Try "Use Full Photo".');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
      className="fixed inset-0 z-50 bg-[#0B110E]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={s.title}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_SNAPPY}
        className="fqi-card w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-4 border-b border-[#E3E6DF] dark:border-[#26352D] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-base sm:text-lg font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] flex items-center gap-2">
              <Crop className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
              <span>{s.title}</span>
            </h2>
            <p className="text-xs text-[#565E59] dark:text-[#9CA8A1] mt-0.5">{s.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={s.cancelBtn}
            className="min-h-[36px] min-w-[36px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] flex items-center justify-center text-[#565E59] dark:text-[#9CA8A1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative h-72 sm:h-96 bg-[#0B110E] w-full">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
          />
        </div>

        {cropError && (
          <div
            role="alert"
            className="mx-4 mt-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/35 px-3 py-2 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#B91C1C]" />
            <span>{cropError}</span>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-4 bg-white dark:bg-[#121B16]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <label
                htmlFor="crop-zoom-range"
                className="text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1] whitespace-nowrap"
              >
                {s.zoomLabel}
              </label>
              <input
                id="crop-zoom-range"
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#12382A] dark:accent-[#34D399]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { val: 4 / 3, label: s.aspectFree },
                  { val: 1, label: s.aspectSquare },
                  { val: 16 / 9, label: s.aspectLandscape },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setAspect(opt.val)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    Math.abs(aspect - opt.val) < 0.05
                      ? 'bg-[#12382A] dark:bg-[#15803D] text-white'
                      : 'bg-[#EEF3EE] dark:bg-[#1A2620] text-[#1B1E1C] dark:text-[#E2E8E4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#E2E8E4] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{s.rotateBtn}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E3E6DF] dark:border-[#26352D]">
            <button
              type="button"
              onClick={onRetakeOrReplace}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#E2E8E4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{s.retakeBtn}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleUseFull()}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{s.useFullBtn}</span>
              </button>
              <button
                type="button"
                disabled={isApplying}
                onClick={() => void handleApplyCrop()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{s.analyzeCroppedBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
