import {
  BrowserMultiFormatReader,
  type IScannerControls,
} from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

interface NativeDetectedBarcode {
  rawValue?: string;
  format?: string;
}

interface NativeBarcodeDetector {
  detect(source: ImageBitmapSource): Promise<NativeDetectedBarcode[]>;
}

interface NativeBarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

const NATIVE_BARCODE_FORMATS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_93',
  'code_39',
  'itf',
  'codabar',
  'qr_code',
  'data_matrix',
  'aztec',
  'pdf417',
];

const ZXING_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.UPC_EAN_EXTENSION,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_93,
  BarcodeFormat.CODE_39,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.RSS_14,
  BarcodeFormat.RSS_EXPANDED,
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.AZTEC,
  BarcodeFormat.PDF_417,
];

function createTunedReader(): BrowserMultiFormatReader {
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.TRY_HARDER, true);
  hints.set(DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMATS);
  return new BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 90,
    delayBetweenScanSuccess: 450,
  });
}

function getNativeDetector(): NativeBarcodeDetector | null {
  const ctor = (
    window as unknown as { BarcodeDetector?: NativeBarcodeDetectorConstructor }
  ).BarcodeDetector;
  if (!ctor) return null;
  try {
    return new ctor({ formats: NATIVE_BARCODE_FORMATS });
  } catch {
    try {
      return new ctor();
    } catch {
      return null;
    }
  }
}

export interface DecodedBarcodeInspection {
  code: string | null;
  formatLabel: string | null;
  rawText: string;
  blockedExternalUrl: string | null;
}

export function normalizeSymbologyLabel(rawFormat?: string | number | null): string | null {
  if (rawFormat === null || rawFormat === undefined) return null;
  if (typeof rawFormat === 'number') {
    const zxingMap: Record<number, string> = {
      [BarcodeFormat.EAN_13]: 'EAN-13',
      [BarcodeFormat.EAN_8]: 'EAN-8',
      [BarcodeFormat.UPC_A]: 'UPC-A',
      [BarcodeFormat.UPC_E]: 'UPC-E',
      [BarcodeFormat.UPC_EAN_EXTENSION]: 'UPC/EAN Extension',
      [BarcodeFormat.CODE_128]: 'Code 128',
      [BarcodeFormat.CODE_93]: 'Code 93',
      [BarcodeFormat.CODE_39]: 'Code 39',
      [BarcodeFormat.ITF]: 'ITF / GTIN-14',
      [BarcodeFormat.CODABAR]: 'Codabar',
      [BarcodeFormat.RSS_14]: 'GS1 DataBar',
      [BarcodeFormat.RSS_EXPANDED]: 'GS1 DataBar Expanded',
      [BarcodeFormat.QR_CODE]: 'QR Code',
      [BarcodeFormat.DATA_MATRIX]: 'Data Matrix',
      [BarcodeFormat.AZTEC]: 'Aztec',
      [BarcodeFormat.PDF_417]: 'PDF417',
    };
    return zxingMap[rawFormat] || `Format #${rawFormat}`;
  }

  const norm = String(rawFormat).toLowerCase().trim();
  if (!norm) return null;
  const nativeMap: Record<string, string> = {
    ean_13: 'EAN-13',
    ean_8: 'EAN-8',
    upc_a: 'UPC-A',
    upc_e: 'UPC-E',
    code_128: 'Code 128',
    code_93: 'Code 93',
    code_39: 'Code 39',
    itf: 'ITF / GTIN-14',
    codabar: 'Codabar',
    qr_code: 'QR Code',
    data_matrix: 'Data Matrix',
    aztec: 'Aztec',
    pdf417: 'PDF417',
  };
  return nativeMap[norm] || norm.toUpperCase();
}

/**
 * Extracts a clean food barcode (EAN-8, UPC-A, EAN-13, GTIN-14, GS1-128,
 * GS1 Digital Link) OR a 14-digit Indian FSSAI License Number from scanner/QR text.
 */
export function extractBarcodeCandidate(rawText: string): string | null {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  // FSSAI QR code / URL or explicit Lic. No. containing 14 digits starting with 1 or 2
  const fssaiQrMatch = trimmed.match(/(?:fssai|foscos|lic(?:ense)?\.?\s*no\.?)[^0-9]*([12]\d{13})/i);
  if (fssaiQrMatch?.[1]) {
    return fssaiQrMatch[1];
  }

  // GS1 Digital Link URL e.g. https://example.com/01/08901234567890
  const gs1Match = trimmed.match(/\/01\/(\d{8,14})(?:[/?#]|$)/);
  if (gs1Match?.[1]) {
    return gs1Match[1];
  }

  // GS1-128 Application Identifier (01) followed by 14-digit GTIN
  const gs1AiMatch = trimmed.match(/(?:\(01\)|^01)(\d{14})(?:\D|$)/);
  if (gs1AiMatch?.[1]) {
    return gs1AiMatch[1];
  }

  // Query parameter GTIN / EAN / UPC / FSSAI
  const paramMatch = trimmed.match(/(?:gtin|ean|upc|barcode|fssai|license)=(\d{6,18})/i);
  if (paramMatch?.[1]) {
    return paramMatch[1];
  }

  // Standard 1D food barcode or 14-digit FSSAI number (digits only or spaces/dashes)
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length >= 6 && digits.length <= 18) {
    return digits;
  }

  // Fallback: longest numeric sequence of 8-14 digits inside a longer QR string
  const embedded = trimmed.match(/\b(\d{8,14})\b/);
  if (embedded?.[1]) {
    return embedded[1];
  }

  return null;
}

export function inspectScannedBarcodePayload(
  rawText: string,
  rawFormat?: string | number | null
): DecodedBarcodeInspection {
  const trimmed = String(rawText || '').trim();
  const formatLabel = normalizeSymbologyLabel(rawFormat);
  const code = extractBarcodeCandidate(trimmed);
  const looksLikeExternalLink =
    /^(?:https?:\/\/|javascript:|data:|vbscript:|ftp:\/\/|www\.)/i.test(trimmed) ||
    /https?:\/\/[^\s]+/i.test(trimmed);

  return {
    code,
    formatLabel,
    rawText: trimmed.slice(0, 300),
    blockedExternalUrl: !code && looksLikeExternalLink ? trimmed.slice(0, 200) : null,
  };
}

/**
 * Generates padded/unpadded UPC-A / EAN-13 / GTIN-14 variants so databases that
 * store leading zeroes differently still match.
 */
export function buildBarcodeVariants(barcode: string): string[] {
  const clean = barcode.replace(/[^0-9]/g, '').trim();
  if (!clean) return [];
  const variants = [clean];

  if (clean.length === 12) {
    variants.push(`0${clean}`);
  } else if (clean.length === 13 && clean.startsWith('0')) {
    variants.push(clean.slice(1));
  } else if (clean.length === 14) {
    if (clean.startsWith('0')) {
      variants.push(clean.slice(1));
      if (clean.slice(1).startsWith('0')) {
        variants.push(clean.slice(2));
      }
    }
  }

  return Array.from(new Set(variants));
}

export interface LiveBarcodeSession {
  stop: () => void;
  hasTorch: boolean;
  toggleTorch: () => Promise<boolean>;
  captureFrameAsBase64: () => { base64: string; mimeType: string } | null;
}

export async function startLiveBarcodeScan(
  videoEl: HTMLVideoElement,
  onBarcodeDetected: (barcode: string) => void,
  options?: {
    facingMode?: 'environment' | 'user';
    onInspection?: (inspection: DecodedBarcodeInspection) => void;
  }
): Promise<LiveBarcodeSession> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('CAMERA_UNSUPPORTED');
  }

  const preferredFacing = options?.facingMode || 'environment';
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: preferredFacing },
        width: { ideal: 1920, min: 640 },
        height: { ideal: 1080, min: 480 },
      },
      audio: false,
    });
  } catch {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: preferredFacing },
        audio: false,
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
  }

  videoEl.srcObject = stream;
  await videoEl.play().catch(() => {});

  const videoTrack = stream.getVideoTracks()[0];
  let hasTorch = false;
  let torchOn = false;

  if (videoTrack) {
    try {
      const caps = videoTrack.getCapabilities?.() as
        | { focusMode?: string[]; torch?: boolean }
        | undefined;
      if (caps?.focusMode?.includes('continuous')) {
        await videoTrack.applyConstraints({
          advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
        });
      }
      hasTorch = Boolean(caps?.torch);
    } catch {
      // Ignore unsupported capabilities on older browsers
    }
  }

  let stopped = false;
  let detected = false;
  let controls: IScannerControls | null = null;
  let nativeTimer: number | null = null;
  let roiTimer: number | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (nativeTimer !== null) {
      window.clearInterval(nativeTimer);
      nativeTimer = null;
    }
    if (roiTimer !== null) {
      window.clearInterval(roiTimer);
      roiTimer = null;
    }
    try {
      controls?.stop();
    } catch {
      // Ignore stop error
    }
    controls = null;
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore track stop error
      }
    }
    videoEl.srcObject = null;
  };

  const emitCode = (raw: string, rawFormat?: string | number | null) => {
    if (stopped || detected) return;
    const inspection = inspectScannedBarcodePayload(raw, rawFormat);
    if (!inspection.code && !inspection.blockedExternalUrl) return;
    detected = true;
    stop();
    options?.onInspection?.(inspection);
    if (inspection.code) {
      onBarcodeDetected(inspection.code);
    }
  };

  // Engine 1: Native hardware-accelerated BarcodeDetector (Android Chrome / Chrome / Edge)
  const detector = getNativeDetector();
  if (detector) {
    let busy = false;
    nativeTimer = window.setInterval(() => {
      if (stopped || detected || busy || videoEl.readyState < 2) return;
      busy = true;
      void detector
        .detect(videoEl)
        .then((results) => {
          for (const item of results) {
            if (item.rawValue) {
              emitCode(item.rawValue, item.format);
              break;
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          busy = false;
        });
    }, 120);
  }

  // Engine 2: ZXing tuned multi-format reader running in parallel for universal coverage
  const reader = createTunedReader();
  try {
    controls = await reader.decodeFromStream(stream, videoEl, (result) => {
      if (result) {
        emitCode(result.getText(), result.getBarcodeFormat());
      }
    });
  } catch {
    if (!detector) {
      stop();
      throw new Error('CAMERA_DECODE_START_FAILED');
    }
  }

  // Engine 3: High-contrast center-ROI crop pass for small/glossy/dark-background pouch barcodes
  const roiCanvas = document.createElement('canvas');
  let roiTick = 0;
  roiTimer = window.setInterval(() => {
    if (stopped || detected || videoEl.readyState < 2) return;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (!vw || !vh) return;
    const cropW = Math.round(vw * 0.78);
    const cropH = Math.round(vh * 0.5);
    const sx = Math.round((vw - cropW) / 2);
    const sy = Math.round((vh - cropH) / 2);
    roiCanvas.width = Math.min(1100, cropW);
    roiCanvas.height = Math.round((roiCanvas.width * cropH) / cropW);
    const ctx = roiCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, roiCanvas.width, roiCanvas.height);
    // Alternate normal high-contrast vs inverted pass for white-on-dark barcodes
    ctx.filter =
      roiTick % 3 === 2
        ? 'invert(100%) grayscale(100%) contrast(185%)'
        : 'grayscale(100%) contrast(175%)';
    roiTick++;
    ctx.drawImage(videoEl, sx, sy, cropW, cropH, 0, 0, roiCanvas.width, roiCanvas.height);
    try {
      const res = reader.decodeFromCanvas(roiCanvas);
      if (res) {
        emitCode(res.getText(), res.getBarcodeFormat());
      }
    } catch {
      // Not decoded on this tick
    }
  }, 280);

  const toggleTorch = async (): Promise<boolean> => {
    if (!videoTrack || !hasTorch) return false;
    const next = !torchOn;
    try {
      await videoTrack.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      torchOn = next;
    } catch {
      // Ignore torch constraint error
    }
    return torchOn;
  };

  const captureFrameAsBase64 = (): { base64: string; mimeType: string } | null => {
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (!vw || !vh) return null;
    const maxSide = 1440;
    const scale = Math.min(1, maxSide / Math.max(vw, vh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vw * scale));
    c.height = Math.max(1, Math.round(vh * scale));
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.9);
    return {
      base64: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
      mimeType: 'image/jpeg',
    };
  };

  return { stop, hasTorch, toggleTorch, captureFrameAsBase64 };
}

function drawRotatedCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  angleDeg: 0 | 90 | 180 | 270,
  filterMode: 'none' | 'contrast' | 'inverted' = 'none'
): HTMLCanvasElement {
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  if (angleDeg === 90 || angleDeg === 270) {
    canvas.width = h;
    canvas.height = w;
  } else {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  if (filterMode === 'contrast') {
    ctx.filter = 'grayscale(100%) contrast(190%) brightness(108%)';
  } else if (filterMode === 'inverted') {
    ctx.filter = 'invert(100%) grayscale(100%) contrast(185%)';
  }
  ctx.drawImage(source, -w / 2, -h / 2, w, h);
  ctx.restore();
  return canvas;
}

function drawStripCropCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  yFractionCenter: number
): HTMLCanvasElement {
  const cropW = Math.max(1, Math.round(srcW * 0.8));
  const cropH = Math.max(1, Math.round(srcH * 0.48));
  const sx = Math.round((srcW - cropW) / 2);
  const sy = Math.max(0, Math.min(srcH - cropH, Math.round(srcH * yFractionCenter - cropH / 2)));

  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1400, Math.max(cropW, 900));
  canvas.height = Math.round((canvas.width * cropH) / cropW);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.filter = 'grayscale(100%) contrast(180%)';
    ctx.drawImage(source, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

async function loadImageSourceForBarcode(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Multi-pass barcode image decoder:
 * 1) Hardware BarcodeDetector
 * 2) Tuned ZXing (TRY_HARDER + ALSO_INVERTED) on 0 deg
 * 3) High-contrast grayscale + inverted white-on-dark + 90/180/270 deg rotations + strip crops
 */
export async function decodeBarcodeDetailsFromFile(
  file: File
): Promise<DecodedBarcodeInspection | null> {
  const reader = createTunedReader();
  const detector = getNativeDetector();
  const loaded = await loadImageSourceForBarcode(file);

  const tryCanvas = async (canvas: HTMLCanvasElement): Promise<DecodedBarcodeInspection | null> => {
    if (detector) {
      try {
        const res = await detector.detect(canvas);
        for (const item of res) {
          if (item.rawValue) {
            const inspected = inspectScannedBarcodePayload(item.rawValue, item.format);
            if (inspected.code || inspected.blockedExternalUrl) return inspected;
          }
        }
      } catch {
        // continue to ZXing
      }
    }
    try {
      const zxingRes = reader.decodeFromCanvas(canvas);
      const inspected = inspectScannedBarcodePayload(
        zxingRes.getText(),
        zxingRes.getBarcodeFormat()
      );
      if (inspected.code || inspected.blockedExternalUrl) return inspected;
    } catch {
      // Not found in this orientation/pass
    }
    return null;
  };

  try {
    // Fast native pass directly on full decoded source
    if (detector) {
      try {
        const direct = await detector.detect(loaded.source as ImageBitmapSource);
        for (const item of direct) {
          if (item.rawValue) {
            const inspected = inspectScannedBarcodePayload(item.rawValue, item.format);
            if (inspected.code || inspected.blockedExternalUrl) return inspected;
          }
        }
      } catch {
        // continue to canvas passes
      }
    }

    const passes: Array<() => HTMLCanvasElement> = [
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 0, 'none'),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 0, 'contrast'),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 0, 'inverted'),
      () => drawStripCropCanvas(loaded.source, loaded.width, loaded.height, 0.5),
      () => drawStripCropCanvas(loaded.source, loaded.width, loaded.height, 0.78),
      () => drawStripCropCanvas(loaded.source, loaded.width, loaded.height, 0.25),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 90, 'none'),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 90, 'contrast'),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 270, 'none'),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 180, 'none'),
    ];

    for (const buildCanvas of passes) {
      const canvas = buildCanvas();
      const found = await tryCanvas(canvas);
      if (found) return found;
    }

    return null;
  } finally {
    loaded.cleanup();
  }
}

export async function decodeBarcodeFromFile(file: File): Promise<string | null> {
  const details = await decodeBarcodeDetailsFromFile(file);
  return details?.code ?? null;
}
