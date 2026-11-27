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
  'code_39',
  'itf',
  'codabar',
  'qr_code',
  'data_matrix',
];

const ZXING_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.UPC_EAN_EXTENSION,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.RSS_14,
  BarcodeFormat.RSS_EXPANDED,
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
];

function createTunedReader(): BrowserMultiFormatReader {
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.TRY_HARDER, true);
  hints.set(DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMATS);
  return new BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 110,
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

/**
 * Extracts a clean food barcode (EAN-8, UPC-A, EAN-13, GTIN-14, or GS1 Digital Link)
 * from raw scanner output.
 */
export function extractBarcodeCandidate(rawText: string): string | null {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  // GS1 Digital Link URL e.g. https://example.com/01/08901234567890
  const gs1Match = trimmed.match(/\/01\/(\d{8,14})(?:[/?#]|$)/);
  if (gs1Match?.[1]) {
    return gs1Match[1];
  }

  // Query parameter GTIN / EAN / UPC
  const paramMatch = trimmed.match(/(?:gtin|ean|upc|barcode)=(\d{6,18})/i);
  if (paramMatch?.[1]) {
    return paramMatch[1];
  }

  // Standard 1D food barcode (digits only or spaces/dashes)
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length >= 6 && digits.length <= 18) {
    return digits;
  }

  // Fallback: longest numeric sequence of 8-14 digits inside a longer string
  const embedded = trimmed.match(/\b(\d{8,14})\b/);
  if (embedded?.[1]) {
    return embedded[1];
  }

  return null;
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
}

export async function startLiveBarcodeScan(
  videoEl: HTMLVideoElement,
  onBarcodeDetected: (barcode: string) => void
): Promise<LiveBarcodeSession> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('CAMERA_UNSUPPORTED');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920, min: 640 },
        height: { ideal: 1080, min: 480 },
      },
      audio: false,
    });
  } catch {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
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

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (nativeTimer !== null) {
      window.clearInterval(nativeTimer);
      nativeTimer = null;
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

  const emitCode = (raw: string) => {
    if (stopped || detected) return;
    const candidate = extractBarcodeCandidate(raw);
    if (!candidate) return;
    detected = true;
    stop();
    onBarcodeDetected(candidate);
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
              emitCode(item.rawValue);
              break;
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          busy = false;
        });
    }, 125);
  }

  // Engine 2: ZXing tuned multi-format reader running in parallel for universal coverage
  try {
    const reader = createTunedReader();
    controls = await reader.decodeFromStream(stream, videoEl, (result) => {
      if (result) {
        emitCode(result.getText());
      }
    });
  } catch {
    // If ZXing stream fails while native detector is running, keep native detector active
    if (!detector) {
      stop();
      throw new Error('CAMERA_DECODE_START_FAILED');
    }
  }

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

  return { stop, hasTorch, toggleTorch };
}

function drawRotatedCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  angleDeg: 0 | 90 | 180 | 270,
  enhanceContrast = false
): HTMLCanvasElement {
  const maxSide = 1400;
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
  if (enhanceContrast) {
    ctx.filter = 'grayscale(100%) contrast(185%) brightness(108%)';
  }
  ctx.drawImage(source, -w / 2, -h / 2, w, h);
  ctx.restore();
  return canvas;
}

function drawCenterBandCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number
): HTMLCanvasElement {
  const cropW = Math.max(1, Math.round(srcW * 0.72));
  const cropH = Math.max(1, Math.round(srcH * 0.52));
  const sx = Math.round((srcW - cropW) / 2);
  const sy = Math.round((srcH - cropH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1200, Math.max(cropW, 800));
  canvas.height = Math.round((canvas.width * cropH) / cropW);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.filter = 'grayscale(100%) contrast(175%)';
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
 * 3) High-contrast grayscale + 90/180/270 deg rotations + center-band zoom
 */
export async function decodeBarcodeFromFile(file: File): Promise<string | null> {
  const reader = createTunedReader();
  const detector = getNativeDetector();
  const loaded = await loadImageSourceForBarcode(file);

  const tryCanvas = async (canvas: HTMLCanvasElement): Promise<string | null> => {
    if (detector) {
      try {
        const res = await detector.detect(canvas);
        for (const item of res) {
          const code = item.rawValue ? extractBarcodeCandidate(item.rawValue) : null;
          if (code) return code;
        }
      } catch {
        // continue to ZXing
      }
    }
    try {
      const zxingRes = reader.decodeFromCanvas(canvas);
      const code = extractBarcodeCandidate(zxingRes.getText());
      if (code) return code;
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
          const code = item.rawValue ? extractBarcodeCandidate(item.rawValue) : null;
          if (code) return code;
        }
      } catch {
        // continue to canvas passes
      }
    }

    const passes: Array<() => HTMLCanvasElement> = [
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 0, false),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 0, true),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 90, false),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 270, false),
      () => drawRotatedCanvas(loaded.source, loaded.width, loaded.height, 180, false),
      () => drawCenterBandCanvas(loaded.source, loaded.width, loaded.height),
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
