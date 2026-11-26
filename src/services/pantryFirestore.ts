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
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChatMessageRecord,
  PantryItem,
  ResolutionStatus,
  StorageCondition,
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

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'BioVeritas User', 120),
      email: clampStr(user.email || 'user@bioveritas.app', 200),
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

  const payload = {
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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

function toIsoString(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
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

