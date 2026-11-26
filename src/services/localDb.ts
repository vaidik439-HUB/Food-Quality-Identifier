import type { BusinessQcRecord, OpenFoodFactsProduct, PantryItem } from '../types/bioveritas';

const DB_NAME = 'fqi_v2_db';
const DB_VERSION = 1;
const LEGACY_PANTRY_KEY = 'bioveritas_pantry_v1';
const FALLBACK_PANTRY_KEY = 'fqi_v2_pantry_fallback';
const FALLBACK_QC_KEY = 'fqi_v2_qc_fallback';
const BARCODE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface CachedBarcodeEntry {
  barcode: string;
  product: OpenFoodFactsProduct;
  savedAt: number;
}

interface ImageThumbEntry {
  id: string;
  dataUrl: string;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('pantryItems')) {
            db.createObjectStore('pantryItems', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('barcodeCache')) {
            db.createObjectStore('barcodeCache', { keyPath: 'barcode' });
          }
          if (!db.objectStoreNames.contains('qcRecords')) {
            db.createObjectStore('qcRecords', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('imageThumbs')) {
            db.createObjectStore('imageThumbs', { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbReplacePantry(items: PantryItem[]): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('pantryItems', 'readwrite');
      const store = tx.objectStore('pantryItems');
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadLocalPantryFromDb(): Promise<PantryItem[]> {
  const rows = await idbGetAll<PantryItem>('pantryItems');
  if (rows.length > 0) {
    return rows.sort(
      (a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()
    );
  }

  // Migrate one-time from legacy localStorage key if present
  try {
    const raw =
      localStorage.getItem(LEGACY_PANTRY_KEY) || localStorage.getItem(FALLBACK_PANTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        await idbReplacePantry(parsed as PantryItem[]);
        return parsed as PantryItem[];
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return [];
}

export async function saveLocalPantryToDb(items: PantryItem[]): Promise<void> {
  await idbReplacePantry(items);
  // Keep lightweight localStorage mirror without oversized base64 strings
  try {
    const compact = items.map((item) => ({
      ...item,
      imageUrl: item.imageUrl.startsWith('data:') ? '' : item.imageUrl,
    }));
    localStorage.setItem(FALLBACK_PANTRY_KEY, JSON.stringify(compact));
  } catch {
    // Ignore quota errors cleanly
  }
}

export async function saveLocalImageThumb(id: string, dataUrl: string): Promise<void> {
  if (!id || !dataUrl || !dataUrl.startsWith('data:')) return;
  await idbPut<ImageThumbEntry>('imageThumbs', {
    id,
    dataUrl,
    updatedAt: Date.now(),
  });
}

export async function getLocalImageThumbMap(): Promise<Map<string, string>> {
  const rows = await idbGetAll<ImageThumbEntry>('imageThumbs');
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.id && row.dataUrl) {
      map.set(row.id, row.dataUrl);
    }
  }
  return map;
}

export async function getCachedBarcodeProduct(
  barcode: string
): Promise<{ product: OpenFoodFactsProduct; fromCache: boolean } | null> {
  const entry = await idbGet<CachedBarcodeEntry>('barcodeCache', barcode);
  if (!entry) return null;
  if (Date.now() - entry.savedAt > BARCODE_TTL_MS) {
    return null;
  }
  return { product: entry.product, fromCache: true };
}

export async function setCachedBarcodeProduct(product: OpenFoodFactsProduct): Promise<void> {
  await idbPut<CachedBarcodeEntry>('barcodeCache', {
    barcode: product.barcode,
    product,
    savedAt: Date.now(),
  });
}

export async function loadQcRecordsFromDb(): Promise<BusinessQcRecord[]> {
  const rows = await idbGetAll<BusinessQcRecord>('qcRecords');
  if (rows.length > 0) {
    return rows.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  try {
    const raw = localStorage.getItem(FALLBACK_QC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as BusinessQcRecord[];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function saveQcRecordToDb(record: BusinessQcRecord): Promise<void> {
  await idbPut('qcRecords', record);
  const all = await loadQcRecordsFromDb();
  try {
    localStorage.setItem(FALLBACK_QC_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export async function deleteQcRecordFromDb(id: string): Promise<void> {
  await idbDelete('qcRecords', id);
  const all = await loadQcRecordsFromDb();
  try {
    localStorage.setItem(FALLBACK_QC_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}
