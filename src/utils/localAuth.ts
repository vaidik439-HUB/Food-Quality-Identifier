import type { PantryItem, StorageCondition } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { computeSha256Hex } from './imageHelpers';

const GUEST_PROFILE_KEY = 'fqi_local_guest_profile_v1';
const GUEST_FEEDBACK_KEY = 'fqi_local_guest_feedback_v1';
const GUEST_NEWSLETTER_KEY = 'fqi_local_guest_newsletter_v1';

export interface LocalGuestProfile {
  uid: string;
  displayName: string;
  email: string;
  salt: string;
  sessionHash: string;
  createdAt: string;
  isLocalGuest: true;
}

function randomSaltHex(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

export async function createOrLoadLocalGuestProfile(): Promise<LocalGuestProfile> {
  const existing = getLocalGuestProfile();
  if (existing) return existing;

  const uid = `guest-${randomSaltHex().slice(0, 12)}`;
  const salt = randomSaltHex();
  const createdAt = new Date().toISOString();
  const sessionHash = await computeSha256Hex(`${salt}:${uid}:${createdAt}`);
  const profile: LocalGuestProfile = {
    uid,
    displayName: 'Student Guest',
    email: `${uid}@local.foodquality`,
    salt,
    sessionHash,
    createdAt,
    isLocalGuest: true,
  };

  try {
    localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors
  }
  return profile;
}

export function getLocalGuestProfile(): LocalGuestProfile | null {
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalGuestProfile>;
    if (
      parsed &&
      parsed.isLocalGuest === true &&
      typeof parsed.uid === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.sessionHash === 'string' &&
      parsed.sessionHash.length >= 12
    ) {
      return parsed as LocalGuestProfile;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export function clearLocalGuestProfile(): void {
  try {
    localStorage.removeItem(GUEST_PROFILE_KEY);
  } catch {
    // Ignore storage error
  }
}

export function saveLocalFeedback(entry: {
  rating: 'helpful' | 'needs_work';
  itemName: string;
  comment: string;
  language: SupportedLanguage;
}): void {
  try {
    const raw = localStorage.getItem(GUEST_FEEDBACK_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = [{ ...entry, createdAt: new Date().toISOString() }, ...list].slice(0, 50);
    localStorage.setItem(GUEST_FEEDBACK_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function saveLocalNewsletter(email: string, language: SupportedLanguage): void {
  try {
    localStorage.setItem(
      GUEST_NEWSLETTER_KEY,
      JSON.stringify({ email, language, createdAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage errors
  }
}

export function buildLocalStorageUpdate(
  item: PantryItem,
  targetStorage: StorageCondition
): PantryItem {
  return {
    ...item,
    storageCondition: targetStorage,
  };
}
