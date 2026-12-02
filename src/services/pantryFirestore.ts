import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { updateProfile, type User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChatMessageRecord,
  FoodDateType,
  NotificationRecord,
  PantryItem,
  ResolutionStatus,
  ScanHistoryEntry,
  StorageCondition,
  StorageZone,
  UserSettingsRecord,
} from '../types/bioveritas';

function clampInt(val: number): number {
  return Math.max(0, Math.min(100, Math.round(Number.isFinite(val) ? val : 0)));
}

function clampStr(val: string, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

function sanitizeImageForFirestore(imageUrl: string): string {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('data:') && imageUrl.length > 2048) return '';
  if (imageUrl.length <= 190000) return imageUrl;
  return '';
}

function sanitizeId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

function toIsoString(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Food Quality User', 120),
      email: clampStr(user.email || 'user@foodquality.app', 200),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL) {
      payload.photoURL = clampStr(user.photoURL, 500);
    }

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDisplayName(user: User, displayName: string): Promise<string> {
  const cleanName = clampStr(displayName.trim(), 120);
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }
  await updateProfile(user, { displayName: cleanName });
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const basePayload = {
      uid: user.uid,
      displayName: cleanName,
      email: clampStr(user.email || 'user@foodquality.app', 200),
      ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 500) } : {}),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, basePayload);
    }
    return cleanName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToPantryItems(
  uid: string,
  onData: (items: PantryItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/pantryItems`;
  const q = query(
    collection(db, 'users', uid, 'pantryItems'),
    where('ownerId', '==', uid),
    orderBy('scannedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: PantryItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          imageUrl: String(d.imageUrl || ''),
          scannedAt: String(d.scannedAt || new Date().toISOString()),
          storageCondition: (d.storageCondition || 'Refrigerated (4°C)') as StorageCondition,
          status: (d.status || 'active') as ResolutionStatus,
          isLiveAiScan: Boolean(d.isLiveAiScan),
          estimatedWeightKg: Number(d.estimatedWeightKg ?? 0.4),
          estimatedValueUsd: Number(d.estimatedValueUsd ?? 4.2),
          quantity: typeof d.quantity === 'number' ? d.quantity : undefined,
          unit: d.unit ? String(d.unit) : undefined,
          storageZone: d.storageZone as StorageZone | undefined,
          dateType: d.dateType as FoodDateType | undefined,
          purchaseDate: d.purchaseDate ? String(d.purchaseDate) : undefined,
          expiryDate: d.expiryDate ? String(d.expiryDate) : undefined,
          dateConfirmed: typeof d.dateConfirmed === 'boolean' ? d.dateConfirmed : undefined,
          brand: d.brand ? String(d.brand) : undefined,
          barcode: d.barcode ? String(d.barcode) : undefined,
          nutriScore: d.nutriScore ? String(d.nutriScore) : undefined,
          novaGroup: typeof d.novaGroup === 'number' ? d.novaGroup : undefined,
          allergens: Array.isArray(d.allergens) ? d.allergens : undefined,
          notes: d.notes ? String(d.notes) : undefined,
          checkIns: Array.isArray(d.checkIns) ? d.checkIns : [],
          diagnostic: {
            itemName: String(d.itemName || 'Produce Sample'),
            category: String(d.category || 'Produce'),
            freshnessScore: Number(d.freshnessScore ?? 85),
            verdict: d.verdict || 'Peak Freshness',
            verdictAction: String(d.verdictAction || 'Safe to Eat & Store'),
            confidence: Number(d.confidence ?? 95),
            shelfLifeEstimate: String(d.shelfLifeEstimate || ''),
            nutritionalRetention: String(d.nutritionalRetention || ''),
            microbialRisk: d.microbialRisk || 'Low',
            microbialSummary: String(d.microbialSummary || ''),
            surfaceTextureScore: Number(d.surfaceTextureScore ?? 85),
            surfaceTextureNote: String(d.surfaceTextureNote || ''),
            browningIndexScore: Number(d.browningIndexScore ?? 85),
            browningIndexNote: String(d.browningIndexNote || ''),
            moistureLevelScore: Number(d.moistureLevelScore ?? 85),
            moistureLevelNote: String(d.moistureLevelNote || ''),
            spoilageFlags: Array.isArray(d.spoilageFlags) ? d.spoilageFlags : [],
            storageRecommendation: String(d.storageRecommendation || ''),
            degradationCurve: Array.isArray(d.degradationCurve) ? d.degradationCurve : [],
          },
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function savePantryItemToFirestore(uid: string, item: PantryItem): Promise<void> {
  const safeId = sanitizeId(item.id);
  const path = `users/${uid}/pantryItems/${safeId}`;
  const ref = doc(db, 'users', uid, 'pantryItems', safeId);
  const d = item.diagnostic;

  const payload: Record<string, unknown> = {
    ownerId: uid,
    itemName: clampStr(d.itemName, 120) || 'Produce Sample',
    category: clampStr(d.category, 60) || 'Produce',
    imageUrl: sanitizeImageForFirestore(item.imageUrl),
    scannedAt: clampStr(item.scannedAt, 64),
    storageCondition: item.storageCondition,
    status: item.status,
    isLiveAiScan: Boolean(item.isLiveAiScan),
    estimatedWeightKg: Math.max(0, Math.min(1000, Number(item.estimatedWeightKg) || 0.4)),
    estimatedValueUsd: Math.max(0, Math.min(10000, Number(item.estimatedValueUsd) || 4.0)),
    freshnessScore: clampInt(d.freshnessScore),
    verdict: d.verdict,
    verdictAction: clampStr(d.verdictAction, 80),
    confidence: Math.max(0, Math.min(100, Number(d.confidence) || 95)),
    shelfLifeEstimate: clampStr(d.shelfLifeEstimate, 160),
    nutritionalRetention: clampStr(d.nutritionalRetention, 200),
    microbialRisk: d.microbialRisk,
    microbialSummary: clampStr(d.microbialSummary, 500),
    surfaceTextureScore: clampInt(d.surfaceTextureScore),
    surfaceTextureNote: clampStr(d.surfaceTextureNote, 300),
    browningIndexScore: clampInt(d.browningIndexScore),
    browningIndexNote: clampStr(d.browningIndexNote, 300),
    moistureLevelScore: clampInt(d.moistureLevelScore),
    moistureLevelNote: clampStr(d.moistureLevelNote, 300),
    spoilageFlags: (d.spoilageFlags || []).slice(0, 10).map((f) => clampStr(f, 200)),
    storageRecommendation: clampStr(d.storageRecommendation, 600),
    degradationCurve: (d.degradationCurve || []).slice(0, 10).map((pt) => ({
      day: clampInt(pt.day),
      optimalScore: clampInt(pt.optimalScore),
      ambientScore: clampInt(pt.ambientScore),
    })),
    checkIns: (item.checkIns || []).slice(0, 30).map((ci) => ({
      timestamp: clampStr(ci.timestamp, 64),
      freshnessScore: clampInt(ci.freshnessScore),
      note: clampStr(ci.note, 200),
    })),
    updatedAt: serverTimestamp(),
  };

  if (typeof item.quantity === 'number' && item.quantity > 0) {
    payload.quantity = Math.min(10000, Math.max(0.1, Number(item.quantity)));
  }
  if (item.unit) payload.unit = clampStr(item.unit, 32);
  if (item.storageZone) payload.storageZone = item.storageZone;
  if (item.dateType) payload.dateType = item.dateType;
  if (item.purchaseDate) payload.purchaseDate = clampStr(item.purchaseDate, 32);
  if (item.expiryDate) payload.expiryDate = clampStr(item.expiryDate, 32);
  if (typeof item.dateConfirmed === 'boolean') payload.dateConfirmed = item.dateConfirmed;
  if (item.brand) payload.brand = clampStr(item.brand, 120);
  if (item.barcode) payload.barcode = clampStr(item.barcode, 32);
  if (item.nutriScore) payload.nutriScore = clampStr(item.nutriScore, 8);
  if (typeof item.novaGroup === 'number') {
    payload.novaGroup = Math.max(0, Math.min(4, Math.round(item.novaGroup)));
  }
  if (Array.isArray(item.allergens) && item.allergens.length > 0) {
    payload.allergens = item.allergens.slice(0, 20).map((a) => clampStr(a, 60));
  }
  if (item.notes) payload.notes = clampStr(item.notes, 500);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        itemName: payload.itemName,
        category: payload.category,
        brand: payload.brand || '',
        purchaseDate: payload.purchaseDate || '',
        expiryDate: payload.expiryDate || '',
        dateType: payload.dateType || 'best_before',
        dateConfirmed: Boolean(item.dateConfirmed),
        quantity: payload.quantity ?? 1,
        unit: payload.unit || 'pack',
        storageZone: payload.storageZone || 'fridge',
        storageCondition: payload.storageCondition,
        notes: payload.notes || '',
        shelfLifeEstimate: payload.shelfLifeEstimate,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePantryItemFromFirestore(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${uid}/pantryItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'pantryItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updatePantryStatusInFirestore(
  uid: string,
  itemId: string,
  status: ResolutionStatus
): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${uid}/pantryItems/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'pantryItems', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePantryStorageInFirestore(
  uid: string,
  item: PantryItem
): Promise<void> {
  const safeId = sanitizeId(item.id);
  const path = `users/${uid}/pantryItems/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'pantryItems', safeId), {
      storageCondition: item.storageCondition,
      shelfLifeEstimate: clampStr(item.diagnostic.shelfLifeEstimate, 160),
      storageRecommendation: clampStr(item.diagnostic.storageRecommendation, 600),
      degradationCurve: item.diagnostic.degradationCurve.slice(0, 10).map((pt) => ({
        day: clampInt(pt.day),
        optimalScore: clampInt(pt.optimalScore),
        ambientScore: clampInt(pt.ambientScore),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePantryCheckInInFirestore(
  uid: string,
  item: PantryItem
): Promise<void> {
  const safeId = sanitizeId(item.id);
  const path = `users/${uid}/pantryItems/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'pantryItems', safeId), {
      scannedAt: clampStr(item.scannedAt, 64),
      checkIns: item.checkIns.slice(0, 30).map((ci) => ({
        timestamp: clampStr(ci.timestamp, 64),
        freshnessScore: clampInt(ci.freshnessScore),
        note: clampStr(ci.note, 200),
      })),
      freshnessScore: clampInt(item.diagnostic.freshnessScore),
      verdict: item.diagnostic.verdict,
      verdictAction: clampStr(item.diagnostic.verdictAction, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToUserSettings(
  uid: string,
  onData: (settings: UserSettingsRecord | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/settings/preferences`;
  return onSnapshot(
    doc(db, 'users', uid, 'settings', 'preferences'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        timezone: String(d.timezone || 'Asia/Kolkata'),
        remindersEnabled: Boolean(d.remindersEnabled ?? true),
        days3Before: Boolean(d.days3Before ?? true),
        day1Before: Boolean(d.day1Before ?? true),
        dayOfExpiry: Boolean(d.dayOfExpiry ?? true),
        overdueNotice: Boolean(d.overdueNotice ?? true),
        inAppEnabled: Boolean(d.inAppEnabled ?? true),
        pushEnabled: Boolean(d.pushEnabled ?? false),
        emailEnabled: Boolean(d.emailEnabled ?? false),
        preferredLanguage: d.preferredLanguage ? String(d.preferredLanguage) : undefined,
        updatedAt: toIsoString(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveUserSettingsToFirestore(
  uid: string,
  settings: UserSettingsRecord
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');
  const payload: Record<string, unknown> = {
    ownerId: uid,
    timezone: clampStr(settings.timezone || 'Asia/Kolkata', 64),
    remindersEnabled: Boolean(settings.remindersEnabled),
    days3Before: Boolean(settings.days3Before),
    day1Before: Boolean(settings.day1Before),
    dayOfExpiry: Boolean(settings.dayOfExpiry),
    overdueNotice: Boolean(settings.overdueNotice),
    inAppEnabled: Boolean(settings.inAppEnabled),
    pushEnabled: Boolean(settings.pushEnabled),
    emailEnabled: Boolean(settings.emailEnabled),
    updatedAt: serverTimestamp(),
  };
  if (settings.preferredLanguage && ['en', 'hi', 'gu', 'es', 'fr', 'ar'].includes(settings.preferredLanguage)) {
    payload.preferredLanguage = settings.preferredLanguage;
  }
  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToNotifications(
  uid: string,
  onData: (items: NotificationRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/notifications`;
  const q = query(
    collection(db, 'users', uid, 'notifications'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: NotificationRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          dedupeKey: String(d.dedupeKey || docSnap.id),
          itemId: String(d.itemId || ''),
          itemName: String(d.itemName || ''),
          window: (d.window || 'today') as NotificationRecord['window'],
          dateType: (d.dateType || 'best_before') as FoodDateType,
          targetDate: String(d.targetDate || ''),
          localDate: String(d.localDate || ''),
          timezone: String(d.timezone || 'Asia/Kolkata'),
          severity: (d.severity || 'info') as NotificationRecord['severity'],
          title: String(d.title || ''),
          message: String(d.message || ''),
          safetyNote: String(d.safetyNote || ''),
          read: Boolean(d.read),
          createdAt: toIsoString(d.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveNotificationToFirestore(
  uid: string,
  notif: NotificationRecord
): Promise<void> {
  const safeId = sanitizeId(notif.dedupeKey || notif.id);
  const path = `users/${uid}/notifications/${safeId}`;
  const ref = doc(db, 'users', uid, 'notifications', safeId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return; // Idempotent dedupe
    await setDoc(ref, {
      ownerId: uid,
      dedupeKey: clampStr(notif.dedupeKey || safeId, 160),
      itemId: clampStr(notif.itemId, 128),
      itemName: clampStr(notif.itemName, 120) || 'Food item',
      window: notif.window,
      dateType: notif.dateType,
      targetDate: clampStr(notif.targetDate, 32),
      localDate: clampStr(notif.localDate, 32),
      timezone: clampStr(notif.timezone, 64),
      severity: notif.severity,
      title: clampStr(notif.title, 180) || 'Expiry Reminder',
      message: clampStr(notif.message, 600) || 'Check your pantry item.',
      safetyNote: clampStr(notif.safetyNote, 400),
      read: Boolean(notif.read),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationReadInFirestore(
  uid: string,
  notificationId: string,
  read = true
): Promise<void> {
  const safeId = sanitizeId(notificationId);
  const path = `users/${uid}/notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', safeId), {
      read,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotificationFromFirestore(
  uid: string,
  notificationId: string
): Promise<void> {
  const safeId = sanitizeId(notificationId);
  const path = `users/${uid}/notifications/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notifications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePushSubscriptionToFirestore(
  uid: string,
  endpoint: string,
  timezone: string
): Promise<void> {
  const safeId = sanitizeId(`push-${endpoint.slice(-36)}`);
  const path = `users/${uid}/pushSubscriptions/${safeId}`;
  const ref = doc(db, 'users', uid, 'pushSubscriptions', safeId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        endpoint: clampStr(endpoint, 600),
        timezone: clampStr(timezone, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ownerId: uid,
        endpoint: clampStr(endpoint, 600),
        timezone: clampStr(timezone, 64),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToScanHistory(
  uid: string,
  onData: (entries: ScanHistoryEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/scanHistory`;
  const q = query(
    collection(db, 'users', uid, 'scanHistory'),
    where('ownerId', '==', uid),
    orderBy('scannedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const entries: ScanHistoryEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          itemName: String(d.itemName || 'Scan'),
          category: String(d.category || 'Food'),
          scanType: d.scanType === 'barcode' ? 'barcode' : 'photo',
          freshnessScore: typeof d.freshnessScore === 'number' ? d.freshnessScore : undefined,
          verdict: d.verdict ? String(d.verdict) : undefined,
          confidence: typeof d.confidence === 'number' ? d.confidence : undefined,
          engineUsed: d.engineUsed ? String(d.engineUsed) : undefined,
          scannedAt: String(d.scannedAt || toIsoString(d.createdAt)),
        };
      });
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveScanHistoryToFirestore(
  uid: string,
  entry: ScanHistoryEntry
): Promise<void> {
  const safeId = sanitizeId(entry.id);
  const path = `users/${uid}/scanHistory/${safeId}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    itemName: clampStr(entry.itemName, 120) || 'Food Scan',
    category: clampStr(entry.category, 60) || 'Food',
    scanType: entry.scanType,
    scannedAt: clampStr(entry.scannedAt, 64),
    createdAt: serverTimestamp(),
  };
  if (typeof entry.freshnessScore === 'number') payload.freshnessScore = clampInt(entry.freshnessScore);
  if (entry.verdict) payload.verdict = clampStr(entry.verdict, 40);
  if (typeof entry.confidence === 'number') {
    payload.confidence = Math.max(0, Math.min(100, Number(entry.confidence)));
  }
  if (entry.engineUsed) payload.engineUsed = clampStr(entry.engineUsed, 64);

  try {
    await setDoc(doc(db, 'users', uid, 'scanHistory', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteScanHistoryFromFirestore(uid: string, entryId: string): Promise<void> {
  const safeId = sanitizeId(entryId);
  const path = `users/${uid}/scanHistory/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scanHistory', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToChatMessages(
  uid: string,
  onData: (messages: ChatMessageRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/chatMessages`;
  const q = query(
    collection(db, 'users', uid, 'chatMessages'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ChatMessageRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString();
        return {
          id: docSnap.id,
          role: d.role === 'user' ? 'user' : 'model',
          text: String(d.text || ''),
          modelUsed: String(d.modelUsed || 'gemini-4-hydrogen'),
          sources: Array.isArray(d.sources) ? d.sources : [],
          createdAt: ts,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveChatMessageToFirestore(
  uid: string,
  msg: ChatMessageRecord
): Promise<void> {
  const safeId = sanitizeId(msg.id);
  const path = `users/${uid}/chatMessages/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'chatMessages', safeId), {
      ownerId: uid,
      role: msg.role,
      text: clampStr(msg.text, 8000) || ' ',
      modelUsed: clampStr(msg.modelUsed, 64),
      sources: (msg.sources || []).slice(0, 12).map((s) => ({
        title: clampStr(s.title, 160),
        uri: clampStr(s.uri, 500),
      })),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearChatMessagesInFirestore(
  uid: string,
  messageIds: string[]
): Promise<void> {
  for (const id of messageIds) {
    const safeId = sanitizeId(id);
    const path = `users/${uid}/chatMessages/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'chatMessages', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export const ADMIN_EMAIL = 'thakorharesh62613@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function subscribeToDirectMessages(
  uid: string,
  onData: (messages: import('../types/bioveritas').DirectMessageRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/directMessages`;
  const q = query(
    collection(db, 'users', uid, 'directMessages'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId || uid),
          senderRole: (d.senderRole === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
          senderName: String(d.senderName || 'User'),
          senderEmail: String(d.senderEmail || ''),
          text: String(d.text || ''),
          readByUser: Boolean(d.readByUser),
          readByAdmin: Boolean(d.readByAdmin),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function sendDirectMessageToFirestore(
  targetUid: string,
  sender: User,
  senderRole: 'user' | 'admin',
  text: string
): Promise<void> {
  const cleanText = clampStr(text.trim(), 4000);
  if (!cleanText) return;
  const safeUid = sanitizeId(targetUid);
  const messageId = `dm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${safeUid}/directMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'directMessages', messageId), {
      ownerId: safeUid,
      senderRole,
      senderName: clampStr(
        sender.displayName || sender.email?.split('@')[0] || (senderRole === 'admin' ? 'Admin' : 'User'),
        120
      ),
      senderEmail: clampStr(sender.email || 'user@foodquality.app', 200),
      text: cleanText,
      readByUser: senderRole === 'user',
      readByAdmin: senderRole === 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markDirectMessagesRead(
  targetUid: string,
  messageIds: string[],
  readerRole: 'user' | 'admin'
): Promise<void> {
  const safeUid = sanitizeId(targetUid);
  for (const rawId of messageIds) {
    const safeId = sanitizeId(rawId);
    const path = `users/${safeUid}/directMessages/${safeId}`;
    try {
      await updateDoc(
        doc(db, 'users', safeUid, 'directMessages', safeId),
        readerRole === 'user'
          ? { readByUser: true, updatedAt: serverTimestamp() }
          : { readByAdmin: true, updatedAt: serverTimestamp() }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function saveFeedbackToFirestore(
  user: User,
  input: { rating: 'helpful' | 'needs_work'; itemName: string; comment?: string; language: string }
): Promise<void> {
  await ensureUserProfile(user);
  const feedbackId = `fb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `feedback/${feedbackId}`;
  const validLang = ['en', 'hi', 'gu', 'es', 'fr', 'ar'].includes(input.language)
    ? input.language
    : 'en';
  try {
    await setDoc(doc(db, 'feedback', feedbackId), {
      ownerId: user.uid,
      userName: clampStr(user.displayName || user.email?.split('@')[0] || 'User', 120),
      userEmail: clampStr(user.email || 'user@foodquality.app', 200),
      rating: input.rating,
      itemName: clampStr(input.itemName || 'Food Check', 120),
      comment: clampStr((input.comment || '').trim(), 1000),
      language: validLang,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveNewsletterSignupToFirestore(
  user: User,
  email: string,
  language: string
): Promise<void> {
  await ensureUserProfile(user);
  const safeId = sanitizeId(user.uid);
  const path = `newsletterSignups/${safeId}`;
  const ref = doc(db, 'newsletterSignups', safeId);
  const validLang = ['en', 'hi', 'gu', 'es', 'fr', 'ar'].includes(language) ? language : 'en';
  const cleanEmail = clampStr(email.trim().toLowerCase(), 200);
  const cleanName = clampStr(user.displayName || user.email?.split('@')[0] || 'User', 120);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        userName: cleanName,
        email: cleanEmail,
        language: validLang,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        userName: cleanName,
        email: cleanEmail,
        language: validLang,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToAllUsers(
  onData: (users: import('../types/bioveritas').AdminUserSummary[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid || docSnap.id),
          displayName: String(d.displayName || 'User'),
          email: String(d.email || ''),
          photoURL: d.photoURL ? String(d.photoURL) : undefined,
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToAllFeedback(
  onData: (entries: import('../types/bioveritas').FeedbackRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'feedback';
  const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          userName: String(d.userName || 'User'),
          userEmail: String(d.userEmail || ''),
          rating: (d.rating === 'needs_work' ? 'needs_work' : 'helpful') as 'helpful' | 'needs_work',
          itemName: String(d.itemName || 'Food Check'),
          comment: String(d.comment || ''),
          language: String(d.language || 'en'),
          createdAt: toIsoString(d.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToAllNewsletterSignups(
  onData: (signups: import('../types/bioveritas').NewsletterSignupRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'newsletterSignups';
  const q = query(collection(db, 'newsletterSignups'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          userName: String(d.userName || 'User'),
          email: String(d.email || ''),
          language: String(d.language || 'en'),
          createdAt: toIsoString(d.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteFeedbackRecord(feedbackId: string): Promise<void> {
  const safeId = sanitizeId(feedbackId);
  const path = `feedback/${safeId}`;
  try {
    await deleteDoc(doc(db, 'feedback', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteNewsletterRecord(signupId: string): Promise<void> {
  const safeId = sanitizeId(signupId);
  const path = `newsletterSignups/${safeId}`;
  try {
    await deleteDoc(doc(db, 'newsletterSignups', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
