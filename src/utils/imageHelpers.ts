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
  'image/bmp',
  'image/avif',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'avif',
  'heic',
  'heif',
]);

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB raw image limit
export const FAST_ANALYSIS_MAX_DIM = 640;
export const FAST_ANALYSIS_JPEG_QUALITY = 0.8;

export interface CropPixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function isProbablyImageFile(file: File): boolean {
  if (!file) return false;
  const normalizedType = (file.type || '').toLowerCase().trim();
  if (normalizedType.startsWith('image/')) {
    return true;
  }
  if (!normalizedType) {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    return ALLOWED_IMAGE_EXTENSIONS.has(ext);
  }
  return ALLOWED_IMAGE_MIME_TYPES.has(normalizedType);
}

async function hasDisallowedMarkupHeader(blob: Blob): Promise<boolean> {
  try {
    const slice = blob.slice(0, 256);
    const bytes = new Uint8Array(await slice.arrayBuffer());
    let ascii = '';
    for (let i = 0; i < bytes.length; i += 1) {
      const c = bytes[i];
      if (c >= 9 && c <= 126) ascii += String.fromCharCode(c).toLowerCase();
    }
    return (
      ascii.includes('<svg') ||
      ascii.includes('<html') ||
      ascii.includes('<!doctype') ||
      ascii.includes('<script') ||
      ascii.includes('<?xml')
    );
  } catch {
    return false;
  }
}

async function hasImageMagicBytes(blob: Blob): Promise<boolean> {
  try {
    if (await hasDisallowedMarkupHeader(blob)) return false;
    const slice = blob.slice(0, 12);
    const buf = new Uint8Array(await slice.arrayBuffer());
    if (buf.length < 4) return false;
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    // GIF: 47 49 46 38
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
    // WEBP: RIFF....WEBP
    if (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    ) {
      return true;
    }
    // BMP: 42 4D
    if (buf[0] === 0x42 && buf[1] === 0x4d) return true;
    // ISO BMFF / HEIC / AVIF: ftyp at byte 4..7
    if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return true;
    return false;
  } catch {
    return true;
  }
}

export function validateImageFile(file: File, language: SupportedLanguage = 'en'): void {
  const errStr = UPGRADE_STRINGS[language].errors;
  if (!file) {
    throw new Error(errStr.choosePhoto);
  }
  if (file.size <= 0) {
    throw new Error(errStr.photoEmpty);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(errStr.photoTooLarge);
  }

  const normalizedType = (file.type || '').toLowerCase().trim();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (normalizedType) {
    if (!normalizedType.startsWith('image/') && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      throw new Error(errStr.photoFormat);
    }
  } else if (ext && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    throw new Error(errStr.photoFormat);
  }
}

async function decodeBlobToCanvas(
  blob: Blob,
  maxDim: number
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  // Primary fast path: createImageBitmap
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      try {
        const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
        const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
        const targetHeight = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context is unavailable.');
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        return { canvas, width: targetWidth, height: targetHeight };
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall through cleanly to HTMLImageElement fallback
    }
  }

  // Reliable universal fallback: HTMLImageElement + ObjectURL
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode this photo format. Try JPG, PNG, or WebP.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width || 640;
    const natH = img.naturalHeight || img.height || 480;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const targetWidth = Math.max(1, Math.round(natW * scale));
    const targetHeight = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    return { canvas, width: targetWidth, height: targetHeight };
  } finally {
    URL.revokeObjectURL(objectUrl);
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
  const { canvas } = await decodeBlobToCanvas(blob, FAST_ANALYSIS_MAX_DIM);
  const dataUrl = canvas.toDataURL('image/jpeg', FAST_ANALYSIS_JPEG_QUALITY);
  return { base64: dataUrl.split(',')[1] || '', mimeType: 'image/jpeg' };
}

/**
 * Decodes an uploaded file once at up to 1440px (for crisp crop/zoom preview)
 * and strips EXIF metadata cleanly.
 */
export async function fileToEditableDataUrl(
  file: File,
  language: SupportedLanguage = 'en'
): Promise<string> {
  validateImageFile(file, language);
  if (await hasDisallowedMarkupHeader(file)) {
    throw new Error(UPGRADE_STRINGS[language].errors.photoFormat);
  }
  const validMagic = await hasImageMagicBytes(file);
  try {
    const { canvas } = await decodeBlobToCanvas(file, 1440);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    if (!validMagic) {
      throw new Error(UPGRADE_STRINGS[language].errors.photoFormat);
    }
    throw new Error('Could not decode this photo format in the browser. Try JPG, PNG, or WebP.');
  }
}

/**
 * Compresses and re-encodes uploaded photos via single offscreen canvas decode
 * to max 640px JPEG (quality 0.8) + 420px thumbnail — stripping EXIF metadata.
 */
export async function fileToCompressedBase64(
  file: File,
  language: SupportedLanguage = 'en'
): Promise<{ base64: string; mimeType: string; previewUrl: string; firestoreThumbnailUrl: string }> {
  validateImageFile(file, language);
  if (await hasDisallowedMarkupHeader(file)) {
    throw new Error(UPGRADE_STRINGS[language].errors.photoFormat);
  }
  const validMagic = await hasImageMagicBytes(file);
  try {
    const { canvas } = await decodeBlobToCanvas(file, FAST_ANALYSIS_MAX_DIM);
    return canvasToFastScanPayloads(canvas);
  } catch {
    if (!validMagic) {
      throw new Error(UPGRADE_STRINGS[language].errors.photoFormat);
    }
    throw new Error('Could not decode this photo format in the browser. Try JPG, PNG, or WebP.');
  }
}

export async function canvasToFastScanPayloads(
  sourceCanvas: HTMLCanvasElement
): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
  firestoreThumbnailUrl: string;
}> {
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
  const previewUrl = scanCanvas.toDataURL('image/jpeg', FAST_ANALYSIS_JPEG_QUALITY);
  const base64 = previewUrl.split(',')[1] || '';

  const thumbScale = Math.min(1, 420 / Math.max(targetWidth, targetHeight));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = Math.max(1, Math.round(targetWidth * thumbScale));
  thumbCanvas.height = Math.max(1, Math.round(targetHeight * thumbScale));
  const tCtx = thumbCanvas.getContext('2d');
  tCtx?.drawImage(scanCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const firestoreThumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);

  return { base64, mimeType: 'image/jpeg', previewUrl, firestoreThumbnailUrl };
}

export async function getCroppedImagePayloads(
  imageSrc: string,
  pixelCrop: CropPixelRect,
  rotation = 0
): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
  firestoreThumbnailUrl: string;
}> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode cropped photo.'));
    el.src = imageSrc;
  });

  const naturalW = image.naturalWidth || image.width || 640;
  const naturalH = image.naturalHeight || image.height || 480;
  const rotRad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rotRad));
  const cos = Math.abs(Math.cos(rotRad));
  const bBoxWidth = Math.max(1, Math.round(naturalW * cos + naturalH * sin));
  const bBoxHeight = Math.max(1, Math.round(naturalW * sin + naturalH * cos));

  const rotatedCanvas = document.createElement('canvas');
  rotatedCanvas.width = bBoxWidth;
  rotatedCanvas.height = bBoxHeight;
  const rCtx = rotatedCanvas.getContext('2d');
  if (!rCtx) throw new Error('Canvas 2D context is unavailable.');

  rCtx.translate(bBoxWidth / 2, bBoxHeight / 2);
  rCtx.rotate(rotRad);
  rCtx.translate(-naturalW / 2, -naturalH / 2);
  rCtx.drawImage(image, 0, 0, naturalW, naturalH);

  const sx = Math.max(0, Math.min(bBoxWidth - 1, Math.round(pixelCrop.x)));
  const sy = Math.max(0, Math.min(bBoxHeight - 1, Math.round(pixelCrop.y)));
  const safeW = Math.max(1, Math.min(bBoxWidth - sx, Math.round(pixelCrop.width)));
  const safeH = Math.max(1, Math.min(bBoxHeight - sy, Math.round(pixelCrop.height)));
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = safeW;
  cropCanvas.height = safeH;
  const cCtx = cropCanvas.getContext('2d');
  if (!cCtx) throw new Error('Canvas 2D context is unavailable.');

  cCtx.drawImage(rotatedCanvas, sx, sy, safeW, safeH, 0, 0, safeW, safeH);

  return canvasToFastScanPayloads(cropCanvas);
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
