import type { SupportedLanguage } from '../i18n/translations';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/gif',
]);

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB raw image limit
export const FAST_ANALYSIS_MAX_DIM = 640;
export const FAST_ANALYSIS_JPEG_QUALITY = 0.8;

export function validateImageFile(file: File, language: SupportedLanguage = 'en'): void {
  const errStr = UPGRADE_STRINGS[language].errors;
  if (!file) {
    throw new Error(errStr.choosePhoto);
  }
  const normalizedType = (file.type || '').toLowerCase();
  if (!normalizedType.startsWith('image/') || (normalizedType && !ALLOWED_IMAGE_MIME_TYPES.has(normalizedType))) {
    throw new Error(errStr.photoFormat);
  }
  if (file.size <= 0) {
    throw new Error(errStr.photoEmpty);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(errStr.photoTooLarge);
  }
}

export async function imageUrlToBase64(
  url: string
): Promise<{ base64: string; mimeType: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not read selected image source.');
  }
  const blob = await response.blob();
  return blobToAnonymizedCompressedBase64(
    blob,
    FAST_ANALYSIS_MAX_DIM,
    FAST_ANALYSIS_JPEG_QUALITY
  );
}

/**
 * Compresses and re-encodes uploaded photos via an offscreen HTML5 Canvas
 * to max 640px JPEG (quality 0.8) — stripping EXIF GPS/camera metadata
 * and cutting payload size by ~85% for 1-2s scans.
 */
export async function fileToCompressedBase64(
  file: File,
  language: SupportedLanguage = 'en'
): Promise<{ base64: string; mimeType: string; previewUrl: string; firestoreThumbnailUrl: string }> {
  validateImageFile(file, language);
  const [{ base64, mimeType }, thumb] = await Promise.all([
    blobToAnonymizedCompressedBase64(file, FAST_ANALYSIS_MAX_DIM, FAST_ANALYSIS_JPEG_QUALITY),
    blobToAnonymizedCompressedBase64(file, 420, 0.65),
  ]);
  const previewUrl = `data:${mimeType};base64,${base64}`;
  const firestoreThumbnailUrl = `data:${thumb.mimeType};base64,${thumb.base64}`;
  return { base64, mimeType, previewUrl, firestoreThumbnailUrl };
}

export async function canvasToFastScanPayloads(
  sourceCanvas: HTMLCanvasElement
): Promise<{ base64: string; mimeType: string; firestoreThumbnailUrl: string }> {
  const scale = Math.min(
    1,
    FAST_ANALYSIS_MAX_DIM / Math.max(sourceCanvas.width, sourceCanvas.height)
  );
  const targetWidth = Math.max(1, Math.round(sourceCanvas.width * scale));
  const targetHeight = Math.max(1, Math.round(sourceCanvas.height * scale));

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = targetWidth;
  scanCanvas.height = targetHeight;
  const sCtx = scanCanvas.getContext('2d');
  if (!sCtx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  sCtx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
  const dataUrl = scanCanvas.toDataURL('image/jpeg', FAST_ANALYSIS_JPEG_QUALITY);
  const base64 = dataUrl.split(',')[1] || '';

  const thumbScale = Math.min(1, 420 / Math.max(sourceCanvas.width, sourceCanvas.height));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = Math.max(1, Math.round(sourceCanvas.width * thumbScale));
  thumbCanvas.height = Math.max(1, Math.round(sourceCanvas.height * thumbScale));
  const tCtx = thumbCanvas.getContext('2d');
  tCtx?.drawImage(sourceCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const firestoreThumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);

  return { base64, mimeType: 'image/jpeg', firestoreThumbnailUrl };
}

async function blobToAnonymizedCompressedBase64(
  blob: Blob,
  maxDim: number,
  quality: number
): Promise<{ base64: string; mimeType: string }> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1] || '';
  return { base64, mimeType: 'image/jpeg' };
}

export async function computeSha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}-${input.length}`;
}

export function formatRelativeTime(
  isoString: string,
  language: SupportedLanguage = 'en'
): string {
  const labels = UPGRADE_STRINGS[language].time;
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return labels.justNow;
  if (minutes < 60) return `${minutes}${labels.minutesSuffix}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}${labels.hoursSuffix}`;
  const days = Math.floor(hours / 24);
  return `${days}${labels.daysSuffix}`;
}
