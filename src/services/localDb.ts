import type {
  BusinessQcRecord,
  NotificationRecord,
  OpenFoodFactsProduct,
  PantryItem,
  ScanHistoryEntry,
  UserSettingsRecord,
} from '../types/bioveritas';

const DB_NAME = 'fqi_v2_db';
const DB_VERSION = 2;
const LEGACY_PANTRY_KEY = 'bioveritas_pantry_v1';
const FALLBACK_PANTRY_KEY = 'fqi_v2_pantry_fallback';
const FALLBACK_QC_KEY = 'fqi_v2_qc_fallback';
const SETTINGS_KEY = 'fqi_v2_settings';
const NOTIFICATIONS_KEY = 'fqi_v2_notifications';
const HISTORY_KEY = 'fqi_v2_scan_history';
const BARCODE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const DEFAULT_USER_SETTINGS: UserSettingsRecord = {
  timezone: 'Asia/Kolkata',
  remindersEnabled: true,
  days3Before: true,
  day1Before: true,
  dayOfExpiry: true,
  overdueNotice: true,
  inAppEnabled: true,
  pushEnabled: false,
  emailEnabled: false,
};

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
          if (!db.objectStoreNames.contains('notifications')) {
            db.createObjectStore('notifications', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('scanHistory')) {
            db.createObjectStore('scanHistory', { keyPath: 'id' });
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
  if (!db || !db.objectStoreNames.contains(storeName)) return [];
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
  if (!db || !db.objectStoreNames.contains(storeName)) return null;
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
  if (!db || !db.objectStoreNames.contains(storeName)) return;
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
  if (!db || !db.objectStoreNames.contains(storeName)) return;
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

async function idbReplaceStore<T>(storeName: string, items: T[]): Promise<void> {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(storeName)) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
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

  try {
    const raw =
      localStorage.getItem(LEGACY_PANTRY_KEY) || localStorage.getItem(FALLBACK_PANTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        await idbReplaceStore('pantryItems', parsed as PantryItem[]);
        return parsed as PantryItem[];
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return [];
}

export async function saveLocalPantryToDb(items: PantryItem[]): Promise<void> {
  await idbReplaceStore('pantryItems', items);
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

export function loadLocalUserSettings(): UserSettingsRecord {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserSettingsRecord>;
      return {
        ...DEFAULT_USER_SETTINGS,
        ...parsed,
        timezone: parsed.timezone || DEFAULT_USER_SETTINGS.timezone,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_USER_SETTINGS };
}

export function saveLocalUserSettings(settings: UserSettingsRecord): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export async function loadLocalNotifications(): Promise<NotificationRecord[]> {
  const rows = await idbGetAll<NotificationRecord>('notifications');
  if (rows.length > 0) {
    return rows.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as NotificationRecord[];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function saveLocalNotifications(items: NotificationRecord[]): Promise<void> {
  const trimmed = items.slice(0, 120);
  await idbReplaceStore('notifications', trimmed);
  try {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}

export async function loadLocalScanHistory(): Promise<ScanHistoryEntry[]> {
  const rows = await idbGetAll<ScanHistoryEntry>('scanHistory');
  if (rows.length > 0) {
    return rows.sort(
      (a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()
    );
  }
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ScanHistoryEntry[];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function saveLocalScanHistory(entries: ScanHistoryEntry[]): Promise<void> {
  const trimmed = entries.slice(0, 150);
  await idbReplaceStore('scanHistory', trimmed);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}
