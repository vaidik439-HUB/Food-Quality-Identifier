import type { EnginePreference, PantryItem, StorageCondition } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';

const MAX_CACHE_ENTRIES = 60;
const sessionScanCache = new Map<string, PantryItem>();

export function buildScanCacheKey(
  imageSha256: string,
  language: SupportedLanguage,
  storageCondition: StorageCondition,
  enginePreference: EnginePreference,
  userScope = 'anon'
): string {
  return `${userScope}::${imageSha256}::${language}::${storageCondition}::${enginePreference}`;
}

export function getCachedScanResult(key: string): PantryItem | null {
  const hit = sessionScanCache.get(key);
  if (!hit) return null;
  // Refresh LRU ordering
  sessionScanCache.delete(key);
  sessionScanCache.set(key, hit);
  return {
    ...hit,
    scannedAt: new Date().toISOString(),
  };
}

export function setCachedScanResult(key: string, item: PantryItem): void {
  if (sessionScanCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = sessionScanCache.keys().next().value;
    if (oldestKey) {
      sessionScanCache.delete(oldestKey);
    }
  }
  sessionScanCache.set(key, item);
}

export function clearSessionScanCache(): void {
  sessionScanCache.clear();
}
