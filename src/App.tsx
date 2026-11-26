import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Globe, Moon, Sun, ClipboardCheck, Home } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  clearChatMessagesInFirestore,
  ensureUserProfile,
  isAdminEmail,
  markDirectMessagesRead,
  saveChatMessageToFirestore,
  saveFeedbackToFirestore,
  savePantryItemToFirestore,
  sendDirectMessageToFirestore,
  subscribeToChatMessages,
  subscribeToDirectMessages,
  subscribeToPantryItems,
  updatePantryCheckInInFirestore,
  updatePantryStatusInFirestore,
  updatePantryStorageInFirestore,
} from './services/pantryFirestore';
import type {
  AppTab,
  ChatMessageRecord,
  ChatMode,
  DietaryFilter,
  DirectMessageRecord,
  PantryItem,
  RescueRecipe,
  StorageCondition,
} from './types/bioveritas';
import { SAMPLE_SPECIMENS, estimateItemWeightAndValue } from './data/samples';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type SupportedLanguage,
} from './i18n/translations';
import { UPGRADE_STRINGS } from './i18n/upgradeStrings';
import { V2_STRINGS } from './i18n/v2Strings';
import { TopNav } from './components/TopNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ScannerView } from './components/ScannerView';
import { DiagnosticsView } from './components/DiagnosticsView';
import { PantryView } from './components/PantryView';
import { InsightsView } from './components/InsightsView';
import { AssistantView } from './components/AssistantView';
import { BusinessQcView } from './components/BusinessQcView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LegalModal } from './components/LegalModal';
import { GuidesModal } from './components/GuidesModal';
import { SiteFooter } from './components/SiteFooter';
import { ensureCsrfToken, apiFetch, safeParseJsonResponse } from './utils/security';
import {
  getSavedCookieConsent,
  saveCookieConsent,
  initAnalyticsIfConsented,
  trackEvent,
} from './utils/analytics';
import {
  answerAssistantWithEdgeFallback,
  recalibrateWithEdgeHeuristic,
} from './services/edgeAiAnalyzer';
import { fetchKeylessRescueRecipes } from './services/recipeFallback';
import {
  getLocalImageThumbMap,
  loadLocalPantryFromDb,
  saveLocalImageThumb,
  saveLocalPantryToDb,
} from './services/localDb';
import {
  clearLocalGuestProfile,
  createOrLoadLocalGuestProfile,
  getLocalGuestProfile,
  saveLocalFeedback,
  type LocalGuestProfile,
} from './utils/localAuth';
import { useBackgroundParallax } from './hooks/useBackgroundParallax';

const STORAGE_KEY = 'bioveritas_pantry_v1';
const LANGUAGE_KEY = 'food_quality_lang';
const THEME_KEY = 'food_quality_theme';
const VALID_LANGUAGES = new Set<SupportedLanguage>(['en', 'hi', 'gu', 'es', 'fr', 'ar']);

type ThemeMode = 'dark' | 'light';

function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function loadSavedLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY) as SupportedLanguage | null;
    if (saved && VALID_LANGUAGES.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function mergeItemLocalFields(cloudItem: PantryItem, localMatch?: PantryItem, localThumb?: string): PantryItem {
  return {
    ...cloudItem,
    imageUrl: cloudItem.imageUrl || localThumb || localMatch?.imageUrl || '',
    purchaseDate: cloudItem.purchaseDate ?? localMatch?.purchaseDate,
    expiryDate: cloudItem.expiryDate ?? localMatch?.expiryDate,
    quantity: cloudItem.quantity ?? localMatch?.quantity,
    unit: cloudItem.unit ?? localMatch?.unit,
    storageZone: cloudItem.storageZone ?? localMatch?.storageZone,
    barcode: cloudItem.barcode ?? localMatch?.barcode,
    brand: cloudItem.brand ?? localMatch?.brand,
    nutriScore: cloudItem.nutriScore ?? localMatch?.nutriScore,
    novaGroup: cloudItem.novaGroup ?? localMatch?.novaGroup,
    allergens: cloudItem.allergens ?? localMatch?.allergens,
    notes: cloudItem.notes ?? localMatch?.notes,
  };
}

function normalizePantryItem(raw: PantryItem, index: number): PantryItem {
  const sampleFallback = SAMPLE_SPECIMENS[index % SAMPLE_SPECIMENS.length];
  const est = estimateItemWeightAndValue(raw.diagnostic?.category || '');
  return {
    ...raw,
    estimatedWeightKg:
      typeof raw.estimatedWeightKg === 'number' ? raw.estimatedWeightKg : est.weightKg,
    estimatedValueUsd:
      typeof raw.estimatedValueUsd === 'number' ? raw.estimatedValueUsd : est.valueUsd,
    checkIns:
      Array.isArray(raw.checkIns) && raw.checkIns.length > 0
        ? raw.checkIns
        : sampleFallback?.checkIns || [
            {
              timestamp: raw.scannedAt,
              freshnessScore: raw.diagnostic?.freshnessScore ?? 85,
              note: `Checked (${raw.diagnostic?.freshnessScore ?? 85}%).`,
            },
          ],
  };
}

function loadLocalPantry(): PantryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item, idx) => normalizePantryItem(item as PantryItem, idx));
      }
    }
  } catch {
    // Fallback to initial curated specimens
  }
  return SAMPLE_SPECIMENS;
}

export default function App() {
  useBackgroundParallax();
  const [activeTab, setActiveTab] = useState<AppTab>('scanner');
  const [language, setLanguage] = useState<SupportedLanguage>(loadSavedLanguage);
  const [theme, setTheme] = useState<ThemeMode>(loadSavedTheme);
  const [user, setUser] = useState<User | null>(null);
  const [guestProfile, setGuestProfile] = useState<LocalGuestProfile | null>(() =>
    getLocalGuestProfile()
  );
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [pantryItems, setPantryItems] = useState<PantryItem[]>(loadLocalPantry);
  const [activeItem, setActiveItem] = useState<PantryItem>(() => loadLocalPantry()[0]);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [isRecalibrating, setIsRecalibrating] = useState(false);

  const pantryRef = useRef<PantryItem[]>(pantryItems);
  const thumbMapRef = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    pantryRef.current = pantryItems;
  }, [pantryItems]);

  // Easy Cooking Recipes state
  const [recipes, setRecipes] = useState<RescueRecipe[]>([]);
  const [recipesLoading, setRecipesLoading] = useState(false);
  const [recipesError, setRecipesError] = useState<string | null>(null);
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('All');

  // Voice & Text Helper + Direct Team Support state
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessageRecord[]>([]);

  // Privacy, legal & guides modals
  const [cookieBannerVisible, setCookieBannerVisible] = useState(
    () => getSavedCookieConsent() === null
  );
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [guidesOpen, setGuidesOpen] = useState(false);

  const fileInputTriggerRef = useRef<HTMLInputElement | null>(null);

  const t = TRANSLATIONS[language];
  const errStr = UPGRADE_STRINGS[language].errors;
  const themeStr = UPGRADE_STRINGS[language].theme;
  const v2Nav = V2_STRINGS[language].nav;
  const currentLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];
  const isSignedIn = Boolean(user || guestProfile);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
    document.documentElement.lang = language;
  }, [language]);

  // Prime CSRF cookie, opt-in analytics, and hydrate IndexedDB pantry/thumbnails
  // (Edge AI TensorFlow model is loaded strictly on-demand, never forced on initial load)
  useEffect(() => {
    void ensureCsrfToken();
    initAnalyticsIfConsented();

    let active = true;
    void Promise.all([loadLocalPantryFromDb(), getLocalImageThumbMap()]).then(
      ([dbItems, thumbs]) => {
        if (!active) return;
        thumbMapRef.current = thumbs;
        if (dbItems.length > 0) {
          const normalized = dbItems.map((it, idx) =>
            normalizePantryItem(
              { ...it, imageUrl: it.imageUrl || thumbs.get(it.id) || '' },
              idx
            )
          );
          setPantryItems(normalized);
          setActiveItem((prev) => normalized.find((i) => i.id === prev.id) || normalized[0]);
        }
      }
    );

    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);
      if (nextUser) {
        clearLocalGuestProfile();
        setGuestProfile(null);
        try {
          await ensureUserProfile(nextUser);
        } catch (err) {
          setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
        }
      }
    });
    return () => unsub();
  }, [errStr.syncFailed]);

  // Firestore real-time subscriptions ONLY when authenticated & authReady
  useEffect(() => {
    if (!authReady || !user) {
      return;
    }

    const unsubPantry = subscribeToPantryItems(
      user.uid,
      (cloudItems) => {
        if (cloudItems.length > 0) {
          const localById = new Map(pantryRef.current.map((item) => [item.id, item]));
          const merged = cloudItems.map((ci) =>
            mergeItemLocalFields(ci, localById.get(ci.id), thumbMapRef.current.get(ci.id))
          );
          setPantryItems(merged);
          setActiveItem((prev) => merged.find((it) => it.id === prev.id) || prev);
          void saveLocalPantryToDb(merged);
        } else {
          Promise.all(
            SAMPLE_SPECIMENS.map((s) => savePantryItemToFirestore(user.uid, s))
          ).catch((err) => {
            setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
          });
        }
      },
      (err) => {
        setSyncError(err.message);
      }
    );

    const unsubChat = subscribeToChatMessages(
      user.uid,
      (cloudMessages) => {
        setChatMessages(cloudMessages);
      },
      (err) => {
        setSyncError(err.message);
      }
    );

    const unsubDirect = subscribeToDirectMessages(
      user.uid,
      (cloudDirect) => {
        setDirectMessages(cloudDirect);
      },
      (err) => {
        setSyncError(err.message);
      }
    );

    return () => {
      unsubPantry();
      unsubChat();
      unsubDirect();
    };
  }, [authReady, user, errStr.syncFailed]);

  // Keep IndexedDB + localStorage mirror updated across sessions
  useEffect(() => {
    void saveLocalPantryToDb(pantryItems);
  }, [pantryItems]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : errStr.syncFailed);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthError(null);
    const profile = await createOrLoadLocalGuestProfile();
    setGuestProfile(profile);
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      if (user) {
        await signOut(auth);
      }
      clearLocalGuestProfile();
      setGuestProfile(null);
      const local = loadLocalPantry();
      setPantryItems(local);
      setActiveItem(local[0]);
      setChatMessages([]);
      setDirectMessages([]);
      setRecipes([]);
      if (activeTab === 'admin') {
        setActiveTab('scanner');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : errStr.syncFailed);
    }
  };

  const isAdminUser = Boolean(user && isAdminEmail(user.email));
  const unreadSupportCount = useMemo(
    () => directMessages.filter((m) => m.senderRole === 'admin' && !m.readByUser).length,
    [directMessages]
  );
  const pantryIds = useMemo(() => new Set(pantryItems.map((i) => i.id)), [pantryItems]);

  const handleScanComplete = (newItem: PantryItem) => {
    setActiveItem(newItem);
    if (newItem.imageUrl.startsWith('data:')) {
      thumbMapRef.current.set(newItem.id, newItem.imageUrl);
      void saveLocalImageThumb(newItem.id, newItem.imageUrl);
    }
    if (isSignedIn) {
      setPantryItems((prev) => [newItem, ...prev]);
      if (user) {
        void savePantryItemToFirestore(user.uid, newItem).catch((err) => {
          setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
        });
      }
    }
  };

  const handleLogToPantry = (item: PantryItem) => {
    if (!isSignedIn) {
      void handleSignIn();
      return;
    }
    const normalized: PantryItem = { ...item, status: 'active' };
    if (normalized.imageUrl.startsWith('data:')) {
      thumbMapRef.current.set(normalized.id, normalized.imageUrl);
      void saveLocalImageThumb(normalized.id, normalized.imageUrl);
    }
    setPantryItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      if (exists) {
        return prev.map((p) => (p.id === item.id ? normalized : p));
      }
      return [normalized, ...prev];
    });
    if (user) {
      void savePantryItemToFirestore(user.uid, normalized).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
  };

  const handleSaveCustomItem = (item: PantryItem) => {
    if (item.imageUrl.startsWith('data:')) {
      thumbMapRef.current.set(item.id, item.imageUrl);
      void saveLocalImageThumb(item.id, item.imageUrl);
    }
    setPantryItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      if (exists) {
        return prev.map((p) => (p.id === item.id ? item : p));
      }
      return [item, ...prev];
    });
    if (activeItem.id === item.id) {
      setActiveItem(item);
    }
    if (user) {
      void savePantryItemToFirestore(user.uid, item).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
  };

  const handleUpdateStatus = (
    id: string,
    status: 'consumed' | 'composted' | 'discarded' | 'active'
  ) => {
    setPantryItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
    if (activeItem.id === id) {
      setActiveItem((prev) => ({ ...prev, status }));
    }
    if (user && pantryIds.has(id)) {
      void updatePantryStatusInFirestore(user.uid, id, status).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
  };

  const handleResolveSpoilage = (id: string, resolution: 'composted' | 'discarded') => {
    handleUpdateStatus(id, resolution);
    setActiveTab('pantry');
  };

  const handleRecalibrateStorage = async (
    item: PantryItem,
    targetStorage: StorageCondition
  ) => {
    if (item.storageCondition === targetStorage) return;
    setIsRecalibrating(true);
    try {
      let recal: {
        shelfLifeEstimate: string;
        storageRecommendation: string;
        degradationCurve: PantryItem['diagnostic']['degradationCurve'];
      } | null = null;

      try {
        const response = await apiFetch('/api/recalibrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemName: item.diagnostic.itemName,
            category: item.diagnostic.category,
            freshnessScore: item.diagnostic.freshnessScore,
            targetStorage,
            language,
          }),
        });
        const parsed = await safeParseJsonResponse<{
          fallbackToEdge?: boolean;
          recalibration?: {
            shelfLifeEstimate: string;
            storageRecommendation: string;
            degradationCurve: PantryItem['diagnostic']['degradationCurve'];
          };
        }>(response);
        if (parsed.ok && !parsed.isHtml && parsed.data && !parsed.data.fallbackToEdge && parsed.data.recalibration) {
          recal = parsed.data.recalibration;
        }
      } catch {
        recal = null;
      }

      if (!recal) {
        recal = recalibrateWithEdgeHeuristic({
          freshnessScore: item.diagnostic.freshnessScore,
          targetStorage,
          language,
        });
      }

      const updatedItem: PantryItem = {
        ...item,
        storageCondition: targetStorage,
        diagnostic: {
          ...item.diagnostic,
          shelfLifeEstimate: recal.shelfLifeEstimate,
          storageRecommendation: recal.storageRecommendation,
          degradationCurve: recal.degradationCurve,
        },
      };

      setActiveItem(updatedItem);
      setPantryItems((prev) =>
        prev.map((p) => (p.id === item.id ? updatedItem : p))
      );

      if (user && pantryIds.has(item.id)) {
        void updatePantryStorageInFirestore(user.uid, updatedItem).catch((err) => {
          setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
        });
      }
    } finally {
      setIsRecalibrating(false);
    }
  };

  const handleLogCheckIn = (id: string, score: number, note: string) => {
    const newEntry = {
      timestamp: new Date().toISOString(),
      freshnessScore: score,
      note,
    };

    const nextVerdict =
      score >= 85
        ? ('Peak Freshness' as const)
        : score >= 50
          ? ('Consume Soon' as const)
          : ('Spoiled / Unsafe' as const);
    const nextAction =
      score >= 85
        ? t.scanner.verdictFresh
        : score >= 50
          ? t.scanner.verdictSoon
          : t.scanner.verdictSpoiled;

    const applyUpdate = (item: PantryItem): PantryItem => ({
      ...item,
      scannedAt: newEntry.timestamp,
      checkIns: [...item.checkIns, newEntry],
      diagnostic: {
        ...item.diagnostic,
        freshnessScore: score,
        verdict: nextVerdict,
        verdictAction: nextAction,
      },
    });

    const target = pantryItems.find((it) => it.id === id) || activeItem;
    const updatedTarget = applyUpdate(target);

    setPantryItems((prev) => prev.map((it) => (it.id === id ? updatedTarget : it)));
    if (activeItem.id === id) {
      setActiveItem(updatedTarget);
    }

    if (user && pantryIds.has(id)) {
      void updatePantryCheckInInFirestore(user.uid, updatedTarget).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
  };

  const handleGenerateRecipes = async (filterOverride?: DietaryFilter) => {
    const activeSafe = pantryItems.filter(
      (i) => i.status === 'active' && i.diagnostic.freshnessScore >= 50
    );
    if (activeSafe.length === 0) return;

    const priorityItems = activeSafe
      .filter((i) => i.diagnostic.freshnessScore < 85)
      .map((i) => ({
        name: i.diagnostic.itemName,
        freshnessScore: i.diagnostic.freshnessScore,
        verdict: i.diagnostic.verdict,
      }));

    const allActiveItems = activeSafe
      .filter((i) => i.diagnostic.freshnessScore >= 85)
      .map((i) => i.diagnostic.itemName);

    const activeFilter = filterOverride ?? dietaryFilter;
    setRecipesLoading(true);
    setRecipesError(null);
    trackEvent('recipes_requested', {
      dietary: activeFilter,
      language,
    });
    try {
      let nextRecipes: RescueRecipe[] | null = null;
      try {
        const response = await apiFetch('/api/recipes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            priorityItems:
              priorityItems.length > 0
                ? priorityItems
                : activeSafe.map((i) => ({
                    name: i.diagnostic.itemName,
                    freshnessScore: i.diagnostic.freshnessScore,
                    verdict: i.diagnostic.verdict,
                  })),
            allActiveItems,
            dietaryPreference: activeFilter,
            language,
          }),
        });
        const parsed = await safeParseJsonResponse<{
          fallbackToEdge?: boolean;
          recipes?: RescueRecipe[];
        }>(response);
        if (
          parsed.ok &&
          !parsed.isHtml &&
          parsed.data &&
          !parsed.data.fallbackToEdge &&
          Array.isArray(parsed.data.recipes) &&
          parsed.data.recipes.length > 0
        ) {
          nextRecipes = parsed.data.recipes;
        }
      } catch {
        nextRecipes = null;
      }

      if (!nextRecipes) {
        nextRecipes = await fetchKeylessRescueRecipes({
          safeItems: activeSafe,
          dietaryFilter: activeFilter,
          language,
        });
      }
      setRecipes(nextRecipes);
    } catch (err) {
      setRecipesError(err instanceof Error ? err.message : errStr.recipeFailed);
    } finally {
      setRecipesLoading(false);
    }
  };

  const handleMarkItemsConsumed = (itemNames: string[]) => {
    const lowered = itemNames.map((n) => n.toLowerCase());
    setPantryItems((prev) =>
      prev.map((item) => {
        const nameMatch = lowered.some(
          (target) =>
            item.diagnostic.itemName.toLowerCase().includes(target) ||
            target.includes(item.diagnostic.itemName.toLowerCase())
        );
        if (item.status === 'active' && item.diagnostic.freshnessScore >= 50 && nameMatch) {
          if (user) {
            void updatePantryStatusInFirestore(user.uid, item.id, 'consumed').catch(() => {});
          }
          return { ...item, status: 'consumed' };
        }
        return item;
      })
    );
  };

  const handleSendChatMessage = async (text: string, mode: ChatMode) => {
    const userMsg: ChatMessageRecord = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text,
      modelUsed: 'user',
      sources: [],
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatSending(true);
    setChatError(null);

    if (user) {
      void saveChatMessageToFirestore(user.uid, userMsg).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }

    const pantrySnapshot = pantryItems
      .filter((i) => i.status === 'active')
      .map(
        (i) =>
          `${i.diagnostic.itemName} (${i.diagnostic.freshnessScore}%, ${i.diagnostic.verdict}, ${i.storageCondition})`
      )
      .join('; ');

    try {
      let replyText = '';
      let modelUsed = 'edge-offline-assistant';
      let sources: ChatMessageRecord['sources'] = [];

      try {
        const response = await apiFetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            mode,
            pantryContext: pantrySnapshot,
            language,
          }),
        });
        const parsed = await safeParseJsonResponse<{
          fallbackToEdge?: boolean;
          reply?: string;
          modelUsed?: string;
          sources?: ChatMessageRecord['sources'];
        }>(response);
        if (parsed.ok && !parsed.isHtml && parsed.data && !parsed.data.fallbackToEdge && parsed.data.reply) {
          replyText = parsed.data.reply;
          modelUsed = parsed.data.modelUsed || 'gemini-4-hydrogen';
          sources = parsed.data.sources || [];
        }
      } catch {
        replyText = '';
      }

      if (!replyText) {
        const edgeReply = await answerAssistantWithEdgeFallback({
          question: text,
          mode,
          pantryItems,
          language,
        });
        replyText = edgeReply.reply;
        modelUsed = edgeReply.modelUsed;
        sources = edgeReply.sources;
      }

      const modelMsg: ChatMessageRecord = {
        id: `msg-${Date.now()}-m`,
        role: 'model',
        text: replyText,
        modelUsed,
        sources,
        createdAt: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, modelMsg]);
      if (user) {
        void saveChatMessageToFirestore(user.uid, modelMsg).catch((err) => {
          setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
        });
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : errStr.assistantFailed);
    } finally {
      setChatSending(false);
    }
  };

  const handleClearChat = async () => {
    const ids = chatMessages.map((m) => m.id);
    setChatMessages([]);
    if (user && ids.length > 0) {
      await clearChatMessagesInFirestore(user.uid, ids);
    }
  };

  const handleOpenRescueRecipes = () => {
    setActiveTab('insights');
    if (isSignedIn && recipes.length === 0 && !recipesLoading) {
      void handleGenerateRecipes();
    }
  };

  const handleQuickPhotoSelected = (file: File) => {
    setPendingUploadFile(file);
    setActiveTab('scanner');
  };

  const handleInspectFromList = (item: PantryItem) => {
    setActiveItem(item);
    setActiveTab('scanner');
  };

  const handleSubmitFeedbackToCloud = async (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => {
    if (user) {
      await saveFeedbackToFirestore(user, { rating, itemName, comment, language });
    } else if (guestProfile) {
      saveLocalFeedback({ rating, itemName, comment, language });
    }
  };

  const handleSendDirectMessage = async (text: string) => {
    if (!user) return;
    await sendDirectMessageToFirestore(user.uid, user, 'user', text);
  };

  const handleMarkDirectMessagesRead = (ids: string[]) => {
    if (!user || ids.length === 0) return;
    void markDirectMessagesRead(user.uid, ids, 'user').catch(() => {});
  };

  return (
    <div className="min-h-screen bv-botanical-canvas text-[#1E293B] dark:text-slate-100 flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        guestProfile={guestProfile}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onGuestSignIn={() => void handleGuestSignIn()}
        onSignOut={() => void handleSignOut()}
        language={language}
        isAdmin={isAdminUser}
        unreadSupportCount={unreadSupportCount}
      />

      {/* Workspace Language & Theme Bar (Placed below header to keep top navigation clean) */}
      <div className="bg-white/65 dark:bg-[#090D16]/75 backdrop-blur-md border-b border-emerald-950/[0.06] dark:border-emerald-500/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
              <Globe className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
              <span>{t.languageLabel}:</span>
            </div>
            {LANGUAGE_OPTIONS.map((opt) => {
              const isSelected = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setLanguage(opt.code);
                    trackEvent('language_changed', { language: opt.code });
                    if (recipes.length > 0) {
                      setRecipes([]);
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0D9F6E] text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-[#1E293B] dark:bg-slate-800/80 dark:hover:bg-slate-700/80 dark:text-slate-200'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) => (prev === 'business' ? 'scanner' : 'business'))
              }
              className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'business'
                  ? 'bg-[#0D9F6E] border-[#0D9F6E] text-white'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200/80 text-[#1E293B] dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:border-emerald-500/30 dark:text-slate-200'
              }`}
            >
              {activeTab === 'business' ? (
                <>
                  <Home className="w-3.5 h-3.5" />
                  <span>{v2Nav.homeMode}</span>
                </>
              ) : (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#0D9F6E] dark:text-emerald-400" />
                  <span>{v2Nav.businessMode}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const nextTheme = theme === 'dark' ? 'light' : 'dark';
                setTheme(nextTheme);
                trackEvent('theme_changed', { theme: nextTheme });
              }}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
              title={theme === 'dark' ? themeStr.switchToLight : themeStr.switchToDark}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200/80 text-[#1E293B] dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:border-emerald-500/30 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span>{themeStr.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#0D9F6E]" />
                  <span>{themeStr.darkMode}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {(authError || syncError) && (
        <div
          role="alert"
          className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3"
        >
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 px-4 py-2.5 text-xs text-[#602A00] dark:text-amber-200 flex items-center justify-between gap-3">
            <span>{authError || syncError}</span>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setSyncError(null);
              }}
              className="font-semibold underline shrink-0 cursor-pointer"
            >
              {t.auth.dismiss}
            </button>
          </div>
        </div>
      )}

      <main dir={currentLangMeta.dir} className="flex-1 pb-24 md:pb-10">
        {activeTab === 'scanner' && (
          <ScannerView
            samples={SAMPLE_SPECIMENS}
            activeItem={activeItem}
            onSelectSample={setActiveItem}
            onScanComplete={handleScanComplete}
            onLogToPantry={handleLogToPantry}
            onResolveSpoilage={handleResolveSpoilage}
            onRecalibrateStorage={handleRecalibrateStorage}
            isRecalibrating={isRecalibrating}
            onOpenDetails={() => setActiveTab('diagnostics')}
            onOpenRescueRecipes={handleOpenRescueRecipes}
            fileInputTriggerRef={fileInputTriggerRef}
            pendingUploadFile={pendingUploadFile}
            onClearPendingUploadFile={() => setPendingUploadFile(null)}
            pantryIds={pantryIds}
            isSignedIn={isSignedIn}
            onRequireSignIn={() => void handleSignIn()}
            onGuestSignIn={() => void handleGuestSignIn()}
            onSubmitFeedbackToCloud={handleSubmitFeedbackToCloud}
            language={language}
          />
        )}

        {activeTab === 'diagnostics' && (
          <DiagnosticsView
            items={pantryItems}
            activeItem={activeItem}
            onSelectActiveItem={setActiveItem}
            onRecalibrateStorage={handleRecalibrateStorage}
            isRecalibrating={isRecalibrating}
            onLogCheckIn={handleLogCheckIn}
            onBackToScanner={() => setActiveTab('scanner')}
            language={language}
          />
        )}

        {activeTab === 'pantry' && (
          <PantryView
            items={pantryItems}
            onInspectItem={handleInspectFromList}
            onUpdateStatus={handleUpdateStatus}
            onSaveCustomItem={handleSaveCustomItem}
            onQuickPhotoSelected={handleQuickPhotoSelected}
            isSignedIn={isSignedIn}
            onRequireSignIn={() => void handleSignIn()}
            onGuestSignIn={() => void handleGuestSignIn()}
            language={language}
          />
        )}

        {activeTab === 'business' && <BusinessQcView language={language} />}

        {activeTab === 'insights' && (
          <InsightsView
            items={pantryItems}
            activeItem={activeItem}
            onInspectItem={handleInspectFromList}
            recipes={recipes}
            recipesLoading={recipesLoading}
            recipesError={recipesError}
            dietaryFilter={dietaryFilter}
            onChangeDietaryFilter={(f) => {
              setDietaryFilter(f);
              if (isSignedIn && recipes.length > 0) {
                void handleGenerateRecipes(f);
              }
            }}
            onGenerateRecipes={(filterOverride) => {
              if (!isSignedIn) {
                void handleSignIn();
                return;
              }
              void handleGenerateRecipes(filterOverride);
            }}
            onMarkItemsConsumed={handleMarkItemsConsumed}
            onOpenGuides={() => {
              trackEvent('guides_opened', { language, source: 'insights' });
              setGuidesOpen(true);
            }}
            isSignedIn={isSignedIn}
            onRequireSignIn={() => void handleSignIn()}
            onGuestSignIn={() => void handleGuestSignIn()}
            language={language}
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantView
            messages={chatMessages}
            pantryItems={pantryItems}
            onSendMessage={handleSendChatMessage}
            onClearChat={handleClearChat}
            isSending={chatSending}
            error={chatError}
            isSignedIn={isSignedIn}
            isCloudSignedIn={Boolean(user)}
            onRequireSignIn={() => void handleSignIn()}
            directMessages={directMessages}
            onSendDirectMessage={handleSendDirectMessage}
            onMarkDirectMessagesRead={handleMarkDirectMessagesRead}
            language={language}
          />
        )}

        {activeTab === 'admin' && user && isAdminUser && (
          <AdminDashboardView currentUser={user} language={language} />
        )}
      </main>

      <SiteFooter
        language={language}
        user={user}
        guestProfile={guestProfile}
        onRequireSignIn={() => void handleSignIn()}
        onGuestSignIn={() => void handleGuestSignIn()}
        onOpenGuides={() => {
          trackEvent('guides_opened', { language, source: 'footer' });
          setGuidesOpen(true);
        }}
        onOpenPrivacy={() => setLegalDoc('privacy')}
        onOpenTerms={() => setLegalDoc('terms')}
        onOpenCookieSettings={() => setCookieBannerVisible(true)}
      />

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        language={language}
        isAdmin={isAdminUser}
        unreadSupportCount={unreadSupportCount}
      />

      <CookieConsentBanner
        visible={cookieBannerVisible}
        language={language}
        onAcceptAll={() => {
          saveCookieConsent('all');
          initAnalyticsIfConsented();
          trackEvent('cookie_consent', { choice: 'all' });
          setCookieBannerVisible(false);
        }}
        onEssentialOnly={() => {
          saveCookieConsent('essential');
          setCookieBannerVisible(false);
        }}
        onOpenPrivacy={() => setLegalDoc('privacy')}
      />

      <LegalModal
        docType={legalDoc}
        language={language}
        onClose={() => setLegalDoc(null)}
      />

      <GuidesModal
        open={guidesOpen}
        language={language}
        onClose={() => setGuidesOpen(false)}
      />
    </div>
  );
}
