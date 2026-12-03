import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  Archive,
  BarChart3,
  ClipboardCheck,
  FileText,
  MessageSquare,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from './utils/motionPresets';
import { auth, googleProvider, testConnection } from './firebase';
import {
  clearChatMessagesInFirestore,
  deleteNotificationFromFirestore,
  deletePantryItemFromFirestore,
  deleteScanHistoryFromFirestore,
  ensureUserProfile,
  isAdminEmail,
  markDirectMessagesRead,
  markNotificationReadInFirestore,
  saveChatMessageToFirestore,
  saveFeedbackToFirestore,
  saveNotificationToFirestore,
  savePantryItemToFirestore,
  savePushSubscriptionToFirestore,
  saveScanHistoryToFirestore,
  saveUserSettingsToFirestore,
  sendDirectMessageToFirestore,
  subscribeToChatMessages,
  subscribeToDirectMessages,
  subscribeToNotifications,
  subscribeToPantryItems,
  subscribeToScanHistory,
  subscribeToUserSettings,
  updatePantryCheckInInFirestore,
  updatePantryStatusInFirestore,
  updatePantryStorageInFirestore,
  updateUserDisplayName,
} from './services/pantryFirestore';
import type {
  AppPage,
  AppTab,
  ChatMessageRecord,
  ChatMode,
  DietaryFilter,
  DirectMessageRecord,
  NotificationRecord,
  PantryItem,
  RescueRecipe,
  ScanHistoryEntry,
  StorageCondition,
  UserSettingsRecord,
} from './types/bioveritas';
import { SAMPLE_SPECIMENS, estimateItemWeightAndValue } from './data/samples';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type SupportedLanguage,
} from './i18n/translations';
import { UPGRADE_STRINGS } from './i18n/upgradeStrings';
import { V2_STRINGS } from './i18n/v2Strings';
import { LANDING_STRINGS } from './i18n/landingStrings';
import { ADMIN_STRINGS } from './i18n/adminStrings';
import { APP20_STRINGS } from './i18n/app20Strings';
import { EXTRA_STRINGS } from './i18n/extraStrings';
import { TopNav } from './components/TopNav';
import { AppSidebar } from './components/AppSidebar';
import { OfflineBanner } from './components/OfflineBanner';
import { HeroSection } from './components/HeroSection';
import { LandingSections } from './components/LandingSections';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ScannerView } from './components/ScannerView';
import { DiagnosticsView } from './components/DiagnosticsView';
import { PantryView } from './components/PantryView';
import { InsightsView } from './components/InsightsView';
import { AssistantView } from './components/AssistantView';
import { BusinessQcView } from './components/BusinessQcView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthViews } from './components/AuthViews';
import { UserDashboardView } from './components/UserDashboardView';
import { NotificationCentreView } from './components/NotificationCentreView';
import { ScanHistoryView } from './components/ScanHistoryView';
import { StorageGuideView } from './components/StorageGuideView';
import { IngredientLabView } from './components/IngredientLabView';
import { ResearchCentreView } from './components/ResearchCentreView';
import { ExploreFoodsView } from './components/ExploreFoodsView';
import { AboutUsView } from './components/AboutUsView';
import { UserProfileView } from './components/UserProfileView';
import { UserSettingsView } from './components/UserSettingsView';
import { NotFoundView } from './components/NotFoundView';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LegalModal } from './components/LegalModal';
import { GuidesModal } from './components/GuidesModal';
import { MethodologyModal } from './components/MethodologyModal';
import { SiteFooter } from './components/SiteFooter';
import { exportSingleDiagnosticPdf } from './utils/pdfReport';
import { ensureCsrfToken, apiFetch, safeParseJsonResponse } from './utils/security';
import { clearSessionScanCache } from './utils/scanCache';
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
  DEFAULT_USER_SETTINGS,
  getLocalImageThumbMap,
  loadLocalNotifications,
  loadLocalPantryFromDb,
  loadLocalScanHistory,
  loadLocalUserSettings,
  saveLocalImageThumb,
  saveLocalNotifications,
  saveLocalPantryToDb,
  saveLocalScanHistory,
  saveLocalUserSettings,
} from './services/localDb';
import {
  clearLocalGuestProfile,
  createOrLoadLocalGuestProfile,
  getLocalGuestProfile,
  saveLocalFeedback,
  type LocalGuestProfile,
} from './utils/localAuth';
import { useBackgroundParallax } from './hooks/useBackgroundParallax';
import { evaluateExpiryReminders } from '../shared/expiryReminders';

const STORAGE_KEY = 'bioveritas_pantry_v1';
const LANGUAGE_KEY = 'food_quality_lang';
const THEME_KEY = 'food_quality_theme';
const VALID_LANGUAGES = new Set<SupportedLanguage>(['en', 'hi', 'gu', 'es', 'fr', 'ar']);

type ThemeMode = 'dark' | 'light';

const PAGE_TO_PATH: Record<Exclude<AppPage, 'not-found'>, string> = {
  landing: '/',
  scanner: '/scanner',
  results: '/results',
  explore: '/explore',
  ingredients: '/ingredients',
  research: '/research',
  about: '/about',
  insights: '/insights',
  assistant: '/assistant',
  login: '/login',
  register: '/register',
  'forgot-password': '/forgot-password',
  'verify-email': '/verify-email',
  dashboard: '/dashboard',
  inventory: '/inventory',
  calendar: '/calendar',
  notifications: '/notifications',
  history: '/history',
  'storage-guide': '/storage-guide',
  profile: '/profile',
  settings: '/settings',
  privacy: '/privacy',
  terms: '/terms',
  admin: '/admin',
};

function resolvePageFromPathname(pathname: string): AppPage {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname || '/';
  const match = (Object.entries(PAGE_TO_PATH) as Array<[Exclude<AppPage, 'not-found'>, string]>).find(
    ([, path]) => path === normalized
  );
  if (match) return match[0];
  return 'not-found';
}

function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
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
    dateType: cloudItem.dateType ?? localMatch?.dateType,
    dateConfirmed: cloudItem.dateConfirmed ?? localMatch?.dateConfirmed,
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

  const [currentPage, setCurrentPage] = useState<AppPage>(() =>
    typeof window !== 'undefined' ? resolvePageFromPathname(window.location.pathname) : 'landing'
  );
  const [activeTab, setActiveTab] = useState<AppTab>('scanner');
  const [language, setLanguage] = useState<SupportedLanguage>(loadSavedLanguage);
  const [theme, setTheme] = useState<ThemeMode>(loadSavedTheme);
  const [user, setUser] = useState<User | null>(null);
  const [guestProfile, setGuestProfile] = useState<LocalGuestProfile | null>(() =>
    getLocalGuestProfile()
  );
  const [authReady, setAuthReady] = useState(false);
  const [cloudProfileReadyUid, setCloudProfileReadyUid] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const seededInitialSamplesRef = useRef<Set<string>>(new Set());

  const [pantryItems, setPantryItems] = useState<PantryItem[]>(loadLocalPantry);
  const [activeItem, setActiveItem] = useState<PantryItem>(() => loadLocalPantry()[0]);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [isRecalibrating, setIsRecalibrating] = useState(false);

  // 2.0 Settings, Notifications & Scan History
  const [userSettings, setUserSettings] = useState<UserSettingsRecord>(loadLocalUserSettings);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [evaluatingReminders, setEvaluatingReminders] = useState(false);
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([]);

  const pantryRef = useRef<PantryItem[]>(pantryItems);
  const thumbMapRef = useRef<Map<string, string>>(new Map());
  const notificationsRef = useRef<NotificationRecord[]>(notifications);
  useEffect(() => {
    pantryRef.current = pantryItems;
  }, [pantryItems]);
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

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
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fqi_sidebar_open') !== 'false';
    } catch {
      return true;
    }
  });
  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('fqi_sidebar_open', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const [requestedScannerMode, setRequestedScannerMode] = useState<{
    mode: 'photo' | 'barcode';
    nonce: number;
  } | null>(null);

  const fileInputTriggerRef = useRef<HTMLInputElement | null>(null);

  const t = TRANSLATIONS[language];
  const errStr = UPGRADE_STRINGS[language].errors;
  const v2Nav = V2_STRINGS[language].nav;
  const adminLabel = ADMIN_STRINGS[language].navAdminLabel;
  const wsLabel = LANDING_STRINGS[language].scannerWorkspace.workspaceLabel;
  const authCopy = APP20_STRINGS[language].auth;
  const currentLangMeta =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) || LANGUAGE_OPTIONS[0];

  const isCloudVerified = Boolean(user && user.emailVerified);
  const isUnverifiedEmailUser = Boolean(user && !user.emailVerified);
  const isSignedIn = Boolean(isCloudVerified || guestProfile);
  const isAdminUser = Boolean(isCloudVerified && user && isAdminEmail(user.email));

  const navigatePage = useCallback((page: AppPage, options?: { replace?: boolean }) => {
    setCurrentPage(page);
    if (page === 'scanner') {
      setActiveTab('scanner');
    } else if (page === 'results') {
      setActiveTab('diagnostics');
    } else if (page === 'inventory' || page === 'calendar') {
      setActiveTab('pantry');
    } else if (page === 'admin') {
      setActiveTab('admin');
    }

    if (typeof window !== 'undefined' && page !== 'not-found') {
      const targetPath = PAGE_TO_PATH[page];
      if (window.location.pathname !== targetPath) {
        if (options?.replace) {
          window.history.replaceState({ page }, '', targetPath);
        } else {
          window.history.pushState({ page }, '', targetPath);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(resolvePageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  // Prime CSRF cookie, verify Firestore connectivity, opt-in analytics, and hydrate IndexedDB stores
  useEffect(() => {
    void ensureCsrfToken();
    void testConnection();
    initAnalyticsIfConsented();

    let active = true;
    void Promise.all([
      loadLocalPantryFromDb(),
      getLocalImageThumbMap(),
      loadLocalNotifications(),
      loadLocalScanHistory(),
    ]).then(([dbItems, thumbs, localNotifs, localHistory]) => {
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
      if (localNotifs.length > 0) {
        setNotifications(localNotifs);
      }
      if (localHistory.length > 0) {
        setScanHistory(localHistory);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Complete any pending signInWithRedirect flow on load
  useEffect(() => {
    void getRedirectResult(auth)
      .then((result) => {
        if (result?.user && result.user.emailVerified) {
          setCurrentPage((prev) =>
            prev === 'login' || prev === 'register' ? 'dashboard' : prev
          );
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : errStr.syncFailed;
        if (msg) setAuthError(msg);
      });
  }, [errStr.syncFailed]);

  // Firebase Auth listener
  const prevAuthUidRef = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const nextUid = nextUser?.uid ?? null;
      if (prevAuthUidRef.current !== nextUid) {
        clearSessionScanCache();
        prevAuthUidRef.current = nextUid;
      }
      if (!active) return;
      setUser(nextUser);
      setSyncError(null);

      // Only touch Firestore when emailVerified is true (enforced by firestore.rules)
      if (nextUser && nextUser.emailVerified) {
        clearLocalGuestProfile();
        setGuestProfile(null);
        setCloudProfileReadyUid(null);
        try {
          await ensureUserProfile(nextUser);
          if (active) {
            setCloudProfileReadyUid(nextUser.uid);
          }
        } catch (err) {
          if (active) {
            setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
          }
        }
      } else {
        setCloudProfileReadyUid(null);
        if (nextUser && !nextUser.emailVerified) {
          // Unverified email/password user: guide cleanly to verification screen
          setCurrentPage((prev) =>
            prev === 'login' || prev === 'register' ? 'verify-email' : prev
          );
        }
      }
      if (active) {
        setAuthReady(true);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [errStr.syncFailed]);

  // Firestore real-time subscriptions ONLY when authenticated, verified & profile exists
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || cloudProfileReadyUid !== user.uid) {
      return;
    }

    const unsubPantry = subscribeToPantryItems(
      user.uid,
      (cloudItems) => {
        if (cloudItems.length > 0) {
          seededInitialSamplesRef.current.add(user.uid);
          const localById = new Map(pantryRef.current.map((item) => [item.id, item]));
          const merged = cloudItems.map((ci) =>
            mergeItemLocalFields(ci, localById.get(ci.id), thumbMapRef.current.get(ci.id))
          );
          setPantryItems(merged);
          setActiveItem((prev) => merged.find((it) => it.id === prev.id) || merged[0] || prev);
          void saveLocalPantryToDb(merged);
        } else if (!seededInitialSamplesRef.current.has(user.uid)) {
          seededInitialSamplesRef.current.add(user.uid);
          Promise.all(
            SAMPLE_SPECIMENS.map((s) => savePantryItemToFirestore(user.uid, s))
          ).catch((err) => {
            setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
          });
        } else {
          setPantryItems([]);
          void saveLocalPantryToDb([]);
        }
      },
      (err) => {
        setSyncError(err.message);
      }
    );

    const unsubSettings = subscribeToUserSettings(
      user.uid,
      (cloudSettings) => {
        if (cloudSettings) {
          setUserSettings(cloudSettings);
          saveLocalUserSettings(cloudSettings);
        } else {
          const initial = loadLocalUserSettings();
          void saveUserSettingsToFirestore(user.uid, initial).catch(() => {});
        }
      },
      () => {}
    );

    const unsubNotifications = subscribeToNotifications(
      user.uid,
      (cloudNotifs) => {
        setNotifications(cloudNotifs);
        void saveLocalNotifications(cloudNotifs);
      },
      () => {}
    );

    const unsubHistory = subscribeToScanHistory(
      user.uid,
      (cloudHistory) => {
        setScanHistory(cloudHistory);
        void saveLocalScanHistory(cloudHistory);
      },
      () => {}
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
      unsubSettings();
      unsubNotifications();
      unsubHistory();
      unsubChat();
      unsubDirect();
    };
  }, [authReady, user, cloudProfileReadyUid, errStr.syncFailed]);

  // Keep IndexedDB + localStorage mirrors updated
  useEffect(() => {
    void saveLocalPantryToDb(pantryItems);
  }, [pantryItems]);

  useEffect(() => {
    saveLocalUserSettings(userSettings);
  }, [userSettings]);

  const runReminderEvaluation = useCallback(
    async (preferBackend: boolean) => {
      if (!userSettings.remindersEnabled || !userSettings.inAppEnabled) return;
      const existingDedupeKeys = new Set(notificationsRef.current.map((n) => n.dedupeKey));
      const itemsWithDates = pantryItems.filter((i) => i.status === 'active' && Boolean(i.expiryDate));
      if (itemsWithDates.length === 0) return;

      const prefs = {
        timezone: userSettings.timezone || 'Asia/Kolkata',
        enabled: userSettings.remindersEnabled && userSettings.inAppEnabled,
        days3Before: userSettings.days3Before,
        day1Before: userSettings.day1Before,
        dayOfExpiry: userSettings.dayOfExpiry,
        overdueNotice: userSettings.overdueNotice,
        inAppEnabled: userSettings.inAppEnabled,
        pushEnabled: userSettings.pushEnabled,
        emailEnabled: false,
      };

      let generated: NotificationRecord[] = [];
      let backendEvaluated = false;
      if (preferBackend && isCloudVerified && navigator.onLine) {
        try {
          const resp = await apiFetch('/api/reminders/evaluate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: itemsWithDates.map((i) => ({
                id: i.id,
                itemName: i.diagnostic.itemName,
                status: i.status,
                expiryDate: i.expiryDate,
                dateType: i.dateType || 'best_before',
                storageZone: i.storageZone,
              })),
              preferences: prefs,
              existingDedupeKeys: Array.from(existingDedupeKeys),
              language,
            }),
          });
          const parsed = await safeParseJsonResponse<{
            ok?: boolean;
            notifications?: NotificationRecord[];
          }>(resp);
          if (parsed.ok && !parsed.isHtml && Array.isArray(parsed.data?.notifications)) {
            generated = parsed.data.notifications;
            backendEvaluated = true;
          }
        } catch {
          generated = [];
        }
      }

      if (!backendEvaluated) {
        generated = evaluateExpiryReminders({
          items: itemsWithDates.map((i) => ({
            id: i.id,
            itemName: i.diagnostic.itemName,
            status: i.status,
            expiryDate: i.expiryDate,
            dateType: i.dateType || 'best_before',
            storageZone: i.storageZone,
          })),
          preferences: prefs,
          existingDedupeKeys,
          language,
        });
      }

      if (generated.length === 0) return;

      const nextList = [...generated, ...notificationsRef.current].slice(0, 120);
      setNotifications(nextList);
      void saveLocalNotifications(nextList);

      // Dispatch active-session browser alerts while website tab is open (if permitted)
      if (
        userSettings.pushEnabled &&
        typeof window !== 'undefined' &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        for (const notif of generated.slice(0, 3)) {
          try {
            new Notification(notif.title, {
              body: notif.message,
              tag: notif.dedupeKey,
            });
          } catch {
            // Browser notifications may be suppressed in headless or restricted contexts
          }
        }
      }

      if (isCloudVerified && user) {
        for (const notif of generated) {
          void saveNotificationToFirestore(user.uid, notif).catch(() => {});
        }
      }
    },
    [pantryItems, userSettings, isCloudVerified, user, language]
  );

  // Evaluate reminders automatically on mount/changes, on tab refocus, and every 15 min while website stays open
  useEffect(() => {
    void runReminderEvaluation(false);
    const intervalId = window.setInterval(() => {
      void runReminderEvaluation(false);
    }, 15 * 60 * 1000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void runReminderEvaluation(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [runReminderEvaluation]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      if (currentPage === 'login' || currentPage === 'register') {
        navigatePage('dashboard');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setAuthError(redirectErr instanceof Error ? redirectErr.message : errStr.syncFailed);
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.'
        );
        return;
      }
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in popup was closed before finishing.');
        return;
      }
      setAuthError(err instanceof Error ? err.message : errStr.syncFailed);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthError(null);
    const profile = await createOrLoadLocalGuestProfile();
    setGuestProfile(profile);
    if (currentPage === 'login' || currentPage === 'register') {
      navigatePage('dashboard');
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    clearSessionScanCache();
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
      if (currentPage === 'admin' || activeTab === 'admin') {
        setActiveTab('scanner');
        navigatePage('landing');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : errStr.syncFailed);
    }
  };

  const unreadSupportCount = useMemo(
    () => directMessages.filter((m) => m.senderRole === 'admin' && !m.readByUser).length,
    [directMessages]
  );
  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const pantryIds = useMemo(() => new Set(pantryItems.map((i) => i.id)), [pantryItems]);

  const handleRecordScanHistory = useCallback(
    (entry: ScanHistoryEntry) => {
      setScanHistory((prev) => {
        const next = [entry, ...prev].slice(0, 150);
        void saveLocalScanHistory(next);
        return next;
      });
      if (isCloudVerified && user) {
        void saveScanHistoryToFirestore(user.uid, entry).catch(() => {});
      }
    },
    [isCloudVerified, user]
  );

  const handleScanComplete = (newItem: PantryItem) => {
    setActiveItem(newItem);
    if (newItem.imageUrl.startsWith('data:')) {
      thumbMapRef.current.set(newItem.id, newItem.imageUrl);
      void saveLocalImageThumb(newItem.id, newItem.imageUrl);
    }
    handleRecordScanHistory({
      id: `hist-${newItem.id}`,
      itemName: newItem.diagnostic.itemName,
      category: newItem.diagnostic.category,
      scanType: 'photo',
      freshnessScore: newItem.diagnostic.freshnessScore,
      verdict: newItem.diagnostic.verdict,
      confidence: newItem.diagnostic.confidence,
      engineUsed: newItem.analysisEngine || 'gemini-vision',
      scannedAt: newItem.scannedAt,
    });

    if (isSignedIn) {
      setPantryItems((prev) => [newItem, ...prev]);
      if (isCloudVerified && user) {
        void savePantryItemToFirestore(user.uid, newItem).catch((err) => {
          setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
        });
      }
    }
  };

  const handleLogToPantry = (item: PantryItem) => {
    if (!isSignedIn) {
      if (isUnverifiedEmailUser) {
        navigatePage('verify-email');
      } else {
        navigatePage('login');
      }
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
    if (isCloudVerified && user) {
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
    if (isCloudVerified && user) {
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
    if (isCloudVerified && user && pantryIds.has(id)) {
      void updatePantryStatusInFirestore(user.uid, id, status).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
  };

  const handleResolveSpoilage = (id: string, resolution: 'composted' | 'discarded') => {
    handleUpdateStatus(id, resolution);
    setActiveTab('pantry');
  };

  const handleDeletePantryItem = (id: string) => {
    const remaining = pantryRef.current.filter((item) => item.id !== id);
    setPantryItems(remaining);
    if (activeItem.id === id) {
      setActiveItem(remaining[0] || SAMPLE_SPECIMENS[0]);
    }
    if (isCloudVerified && user && pantryIds.has(id)) {
      void deletePantryItemFromFirestore(user.uid, id).catch((err) => {
        setSyncError(err instanceof Error ? err.message : errStr.syncFailed);
      });
    }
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

      if (isCloudVerified && user) {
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
            error?: string;
            fallbackToEdge?: boolean;
            recalibration?: {
              shelfLifeEstimate: string;
              storageRecommendation: string;
              degradationCurve: PantryItem['diagnostic']['degradationCurve'];
            };
          }>(response);
          if (response.status === 429) {
            throw new Error(parsed.data?.error || 'Rate limit or daily quota reached.');
          }
          if (parsed.ok && !parsed.isHtml && parsed.data && !parsed.data.fallbackToEdge && parsed.data.recalibration) {
            recal = parsed.data.recalibration;
          }
        } catch (err) {
          if (err instanceof Error && err.message.toLowerCase().includes('quota')) {
            throw err;
          }
          recal = null;
        }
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

      if (isCloudVerified && user && pantryIds.has(item.id)) {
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

    if (isCloudVerified && user && pantryIds.has(id)) {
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
      if (isCloudVerified && user) {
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
            error?: string;
            fallbackToEdge?: boolean;
            recipes?: RescueRecipe[];
          }>(response);
          if (response.status === 429) {
            throw new Error(parsed.data?.error || 'AI quota or rate limit reached.');
          }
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
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message.toLowerCase().includes('quota') ||
              err.message.toLowerCase().includes('rate limit'))
          ) {
            throw err;
          }
          nextRecipes = null;
        }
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
          if (isCloudVerified && user) {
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

    if (isCloudVerified && user) {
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

      if (isCloudVerified && user) {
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
            error?: string;
            fallbackToEdge?: boolean;
            reply?: string;
            modelUsed?: string;
            sources?: ChatMessageRecord['sources'];
          }>(response);
          if (response.status === 429) {
            throw new Error(parsed.data?.error || 'AI rate limit or daily quota reached.');
          }
          if (
            parsed.ok &&
            !parsed.isHtml &&
            parsed.data &&
            !parsed.data.fallbackToEdge &&
            parsed.data.reply
          ) {
            replyText = parsed.data.reply;
            modelUsed = parsed.data.modelUsed || 'gemini-4-hydrogen';
            sources = parsed.data.sources || [];
          }
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message.toLowerCase().includes('quota') ||
              err.message.toLowerCase().includes('rate limit'))
          ) {
            throw err;
          }
          replyText = '';
        }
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
      if (isCloudVerified && user) {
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
    if (isCloudVerified && user && ids.length > 0) {
      await clearChatMessagesInFirestore(user.uid, ids);
    }
  };

  const handleOpenRescueRecipes = () => {
    setActiveTab('insights');
    navigatePage('insights');
    if (isSignedIn && recipes.length === 0 && !recipesLoading) {
      void handleGenerateRecipes();
    }
  };

  const handleQuickPhotoSelected = (file: File) => {
    setPendingUploadFile(file);
    setActiveTab('scanner');
    navigatePage('scanner');
  };

  const handleInspectFromList = (item: PantryItem) => {
    setActiveItem(item);
    setActiveTab('scanner');
    navigatePage('scanner');
  };

  const handleSubmitFeedbackToCloud = async (
    rating: 'helpful' | 'needs_work',
    itemName: string,
    comment: string
  ) => {
    if (isCloudVerified && user) {
      await saveFeedbackToFirestore(user, { rating, itemName, comment, language });
    } else if (guestProfile) {
      saveLocalFeedback({ rating, itemName, comment, language });
    }
  };

  const handleSendDirectMessage = async (text: string) => {
    if (!isCloudVerified || !user) return;
    await sendDirectMessageToFirestore(user.uid, user, 'user', text);
  };

  const handleMarkDirectMessagesRead = (ids: string[]) => {
    if (!isCloudVerified || !user || ids.length === 0) return;
    void markDirectMessagesRead(user.uid, ids, 'user').catch(() => {});
  };

  const handleSaveSettings = async (next: UserSettingsRecord) => {
    const normalized: UserSettingsRecord = {
      ...DEFAULT_USER_SETTINGS,
      ...next,
      emailEnabled: false,
      updatedAt: new Date().toISOString(),
    };
    setUserSettings(normalized);
    saveLocalUserSettings(normalized);
    if (isCloudVerified && user) {
      await saveUserSettingsToFirestore(user.uid, normalized);
    }
  };

  const handleUpdateDisplayName = async (displayName: string) => {
    if (!user) return;
    await updateUserDisplayName(user, displayName);
  };

  const buildItemForHistoryEntry = (
    entry: ScanHistoryEntry,
    matchedItem?: PantryItem
  ): PantryItem => {
    if (matchedItem) return matchedItem;
    const score = typeof entry.freshnessScore === 'number' ? entry.freshnessScore : 78;
    const verdict =
      score < 50 ? 'Spoiled / Unsafe' : score < 85 ? 'Consume Soon' : 'Peak Freshness';
    const microbialRisk = score < 50 ? 'High' : score < 85 ? 'Moderate' : 'Low';
    const est = estimateItemWeightAndValue(entry.category || '');
    return {
      id: `history-${entry.id}`,
      imageUrl: '',
      scannedAt: entry.scannedAt,
      storageCondition: 'Refrigerated (4°C)',
      status: 'active',
      isLiveAiScan: true,
      estimatedWeightKg: est.weightKg,
      estimatedValueUsd: est.valueUsd,
      checkIns: [
        {
          timestamp: entry.scannedAt,
          freshnessScore: score,
          note: entry.verdict || `${entry.itemName} (${score}%)`,
        },
      ],
      diagnostic: {
        itemName: entry.itemName,
        category: entry.category || (entry.scanType === 'barcode' ? 'Packaged Food' : 'Produce'),
        freshnessScore: score,
        confidence: entry.confidence ?? 70,
        verdict,
        verdictAction: entry.verdict || verdict,
        shelfLifeEstimate: 'Review packaging & storage conditions',
        nutritionalRetention:
          entry.scanType === 'barcode' ? 'Packaged Barcode Scan' : 'Logged visual scan summary',
        microbialRisk,
        surfaceTextureScore: score,
        surfaceTextureNote: 'Historical inspection summary record.',
        browningIndexScore: score,
        browningIndexNote: 'Historical inspection summary record.',
        moistureLevelScore: score,
        moistureLevelNote: 'Historical inspection summary record.',
        storageRecommendation: 'Verify container seal and store according to label instructions.',
        microbialSummary: 'Visual or barcode screening history entry — not a laboratory microbial assay.',
        spoilageFlags: [],
        degradationCurve: [
          { day: 0, optimalScore: score, ambientScore: score },
          { day: 1, optimalScore: Math.max(20, score - 5), ambientScore: Math.max(15, score - 14) },
          { day: 2, optimalScore: Math.max(15, score - 12), ambientScore: Math.max(10, score - 28) },
        ],
      },
    };
  };

  const handleReopenScanHistory = (entry: ScanHistoryEntry, matchedItem?: PantryItem) => {
    const resolved = buildItemForHistoryEntry(entry, matchedItem);
    setActiveItem(resolved);
    setActiveTab('diagnostics');
    navigatePage('results');
  };

  const handleExportHistoryPdf = (entry: ScanHistoryEntry, matchedItem?: PantryItem) => {
    const resolved = buildItemForHistoryEntry(entry, matchedItem);
    exportSingleDiagnosticPdf(resolved);
  };

  const handleDeleteScanHistory = async (entryId: string) => {
    const next = scanHistory.filter((entry) => entry.id !== entryId);
    setScanHistory(next);
    void saveLocalScanHistory(next);
    if (isCloudVerified && user) {
      await deleteScanHistoryFromFirestore(user.uid, entryId).catch(() => {});
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      void saveLocalNotifications(next);
      return next;
    });
    if (isCloudVerified && user) {
      void markNotificationReadInFirestore(user.uid, id, true).catch(() => {});
    }
  };

  const handleMarkAllNotificationsRead = () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      void saveLocalNotifications(next);
      return next;
    });
    if (isCloudVerified && user) {
      for (const id of unreadIds) {
        void markNotificationReadInFirestore(user.uid, id, true).catch(() => {});
      }
    }
  };

  const handleDeleteNotification = (id: string) => {
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      void saveLocalNotifications(next);
      return next;
    });
    if (isCloudVerified && user) {
      void deleteNotificationFromFirestore(user.uid, id).catch(() => {});
    }
  };

  const handleEnablePush = async (): Promise<string | null> => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'Browser notifications are not supported on this device.';
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        return 'Notification permission was not granted. You can still review all alerts in this Notification Centre.';
      }
      const nextSettings: UserSettingsRecord = {
        ...userSettings,
        pushEnabled: true,
        updatedAt: new Date().toISOString(),
      };
      setUserSettings(nextSettings);
      saveLocalUserSettings(nextSettings);
      if (isCloudVerified && user) {
        await saveUserSettingsToFirestore(user.uid, nextSettings);
        // Save service worker push endpoint when available over HTTPS
        const endpoint = `${window.location.origin}/sw.js#local-notification-${user.uid}`;
        await savePushSubscriptionToFirestore(user.uid, endpoint, nextSettings.timezone);
        await apiFetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint, timezone: nextSettings.timezone }),
        }).catch(() => {});
      }
      return 'Active-session browser alerts enabled for this device.';
    } catch {
      return 'Unable to enable browser notifications right now.';
    }
  };

  const scrollToSection = (sectionId: string) => {
    if (currentPage !== 'landing') {
      navigatePage('landing');
    }
    if (sectionId === 'food-analysis') {
      setActiveTab('scanner');
    }
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    });
  };

  const handleJumpToWorkspaceTab = (
    tab: AppTab,
    scannerSubMode?: 'photo' | 'barcode'
  ) => {
    setActiveTab(tab);
    if (tab === 'scanner' && scannerSubMode) {
      setRequestedScannerMode({ mode: scannerSubMode, nonce: Date.now() });
    }
    if (tab === 'scanner') {
      navigatePage('scanner');
    } else if (tab === 'diagnostics') {
      navigatePage('results');
    } else if (tab === 'pantry') {
      navigatePage('inventory');
    } else if (tab === 'insights') {
      navigatePage('insights');
    } else if (tab === 'assistant') {
      navigatePage('assistant');
    } else if (tab === 'admin') {
      navigatePage('admin');
    } else {
      navigatePage('scanner');
    }
  };

  const workspaceTabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'scanner', label: t.nav.scanner, icon: ScanLine },
    { id: 'diagnostics', label: t.nav.diagnostics, icon: Activity },
    { id: 'pantry', label: t.nav.pantry, icon: Archive },
    { id: 'insights', label: t.nav.insights, icon: BarChart3 },
    {
      id: 'assistant',
      label: t.nav.assistant,
      icon: MessageSquare,
      badge: unreadSupportCount > 0 ? unreadSupportCount : undefined,
    },
    { id: 'business', label: v2Nav.business, icon: ClipboardCheck },
    ...(isAdminUser ? [{ id: 'admin' as AppTab, label: adminLabel, icon: ShieldCheck }] : []),
  ];

  const renderWorkspace = (forcedTab?: AppTab) => {
    const resolvedTab = forcedTab ?? activeTab;
    return (
      <section id="food-analysis" className="scroll-mt-20">
        {!forcedTab && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#15803D] dark:text-[#34D399]">
              {wsLabel}
            </span>

            <div
              className="max-w-full flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              role="tablist"
              aria-label="Workspace Views"
            >
              {workspaceTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = resolvedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'bg-[#EEF3EE] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-[#565E59] dark:text-[#9CA8A1] hover:text-[#1B1E1C] dark:hover:text-[#F2F5F2]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="workspaceTabActiveIndicator"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-xl bg-[#059669] dark:bg-[#059669] shadow-sm -z-0"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                    <span className="relative z-10">{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`relative z-10 min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[10px] font-bold inline-flex items-center justify-center ${
                          isActive
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : 'bg-[#059669] text-white'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={resolvedTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          >
            {resolvedTab === 'scanner' && (
              <ScannerView
                samples={SAMPLE_SPECIMENS}
                activeItem={activeItem}
                onSelectSample={setActiveItem}
                onScanComplete={handleScanComplete}
                onLogToPantry={handleLogToPantry}
                onResolveSpoilage={handleResolveSpoilage}
                onRecalibrateStorage={handleRecalibrateStorage}
                isRecalibrating={isRecalibrating}
                onOpenDetails={() => navigatePage('results')}
                onOpenRescueRecipes={handleOpenRescueRecipes}
                fileInputTriggerRef={fileInputTriggerRef}
                pendingUploadFile={pendingUploadFile}
                onClearPendingUploadFile={() => setPendingUploadFile(null)}
                pantryIds={pantryIds}
                isSignedIn={isSignedIn}
                isCloudSignedIn={isCloudVerified}
                userUid={isCloudVerified && user ? user.uid : null}
                timezone={userSettings.timezone}
                onRequireSignIn={() => navigatePage('login')}
                onGuestSignIn={() => void handleGuestSignIn()}
                onSubmitFeedbackToCloud={handleSubmitFeedbackToCloud}
                onRecordScanHistory={handleRecordScanHistory}
                language={language}
                requestedScannerMode={requestedScannerMode}
              />
            )}

            {resolvedTab === 'diagnostics' && (
              <DiagnosticsView
                items={pantryItems}
                activeItem={activeItem}
                onSelectActiveItem={setActiveItem}
                onRecalibrateStorage={handleRecalibrateStorage}
                isRecalibrating={isRecalibrating}
                onLogCheckIn={handleLogCheckIn}
                onBackToScanner={() => {
                  setActiveTab('scanner');
                  if (currentPage === 'results') navigatePage('scanner');
                }}
                language={language}
              />
            )}

            {resolvedTab === 'pantry' && (
              <PantryView
                items={pantryItems}
                onInspectItem={handleInspectFromList}
                onUpdateStatus={handleUpdateStatus}
                onDeleteItem={handleDeletePantryItem}
                onSaveCustomItem={handleSaveCustomItem}
                onQuickPhotoSelected={handleQuickPhotoSelected}
                isSignedIn={isSignedIn}
                onRequireSignIn={() => navigatePage('login')}
                onGuestSignIn={() => void handleGuestSignIn()}
                language={language}
                timezone={userSettings.timezone}
                initialViewMode={currentPage === 'calendar' ? 'calendar' : 'list'}
              />
            )}

            {resolvedTab === 'business' && <BusinessQcView language={language} />}

            {resolvedTab === 'insights' && (
              <InsightsView
                items={pantryItems}
                scanHistory={scanHistory}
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
                    navigatePage('login');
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
                onRequireSignIn={() => navigatePage('login')}
                onGuestSignIn={() => void handleGuestSignIn()}
                language={language}
              />
            )}

            {resolvedTab === 'assistant' && (
              <AssistantView
                messages={chatMessages}
                pantryItems={pantryItems}
                onSendMessage={handleSendChatMessage}
                onClearChat={handleClearChat}
                isSending={chatSending}
                error={chatError}
                isSignedIn={isSignedIn}
                isCloudSignedIn={isCloudVerified}
                onRequireSignIn={() => navigatePage('login')}
                directMessages={directMessages}
                onSendDirectMessage={handleSendDirectMessage}
                onMarkDirectMessagesRead={handleMarkDirectMessagesRead}
                language={language}
              />
            )}

            {resolvedTab === 'admin' && user && isAdminUser && (
              <AdminDashboardView currentUser={user} language={language} />
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    );
  };

  const renderLegalPage = (docType: 'privacy' | 'terms') => {
    const s = EXTRA_STRINGS[language].legal;
    const isPrivacy = docType === 'privacy';
    const title = isPrivacy ? s.privacyTitle : s.termsTitle;
    const updated = isPrivacy ? s.privacyUpdated : s.termsUpdated;
    const points = isPrivacy ? s.privacyPoints : s.termsPoints;
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="fqi-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-[#E3E6DF] dark:border-[#26352D] pb-4">
            {isPrivacy ? (
              <ShieldCheck className="w-6 h-6 text-[#15803D] dark:text-[#34D399] shrink-0" />
            ) : (
              <FileText className="w-6 h-6 text-[#12382A] dark:text-[#34D399] shrink-0" />
            )}
            <div>
              <h1 className="font-serif text-2xl font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{title}</h1>
              <p className="text-xs text-[#565E59] dark:text-[#9CA8A1] mt-0.5">{updated}</p>
            </div>
          </div>
          <div className="space-y-4">
            {points.map((pt) => (
              <div key={pt.heading} className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">
                  {pt.heading}
                </h2>
                <p className="text-xs sm:text-sm text-[#565E59] dark:text-[#9CA8A1] leading-relaxed">
                  {pt.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  };

  const renderMainContent = () => {
    if (
      currentPage === 'login' ||
      currentPage === 'register' ||
      currentPage === 'forgot-password' ||
      currentPage === 'verify-email'
    ) {
      return (
        <AuthViews
          mode={currentPage}
          language={language}
          user={user}
          onNavigatePage={navigatePage}
          onGuestSignIn={handleGuestSignIn}
          onSignOut={handleSignOut}
          onVerifiedSuccess={() => navigatePage('dashboard')}
        />
      );
    }

    if (currentPage === 'dashboard') {
      return (
        <UserDashboardView
          language={language}
          pantryItems={pantryItems}
          notifications={notifications}
          scanHistory={scanHistory}
          timezone={userSettings.timezone}
          onNavigatePage={navigatePage}
          onInspectItem={handleInspectFromList}
        />
      );
    }

    if (currentPage === 'inventory' || currentPage === 'calendar') {
      return renderWorkspace('pantry');
    }

    if (currentPage === 'scanner') {
      return renderWorkspace('scanner');
    }

    if (currentPage === 'results') {
      return renderWorkspace('diagnostics');
    }

    if (currentPage === 'explore') {
      return (
        <ExploreFoodsView
          language={language}
          isSignedIn={isSignedIn}
          timezone={userSettings.timezone}
          storageCondition={activeItem.storageCondition}
          onRequireSignIn={() => navigatePage('login')}
          onNavigatePage={navigatePage}
          onSaveProductToPantry={handleLogToPantry}
          onRecordScanHistory={handleRecordScanHistory}
          onOpenInBarcodeScanner={() => handleJumpToWorkspaceTab('scanner', 'barcode')}
        />
      );
    }

    if (currentPage === 'ingredients') {
      return (
        <IngredientLabView
          language={language}
          isSignedIn={isSignedIn}
          onRequireSignIn={() => navigatePage('login')}
          onNavigatePage={navigatePage}
        />
      );
    }

    if (currentPage === 'research') {
      return (
        <ResearchCentreView
          language={language}
          onNavigatePage={navigatePage}
          onOpenMethodology={() => setMethodologyOpen(true)}
        />
      );
    }

    if (currentPage === 'about') {
      return (
        <AboutUsView
          onNavigatePage={navigatePage}
          onOpenMethodology={() => setMethodologyOpen(true)}
        />
      );
    }

    if (currentPage === 'insights') {
      return renderWorkspace('insights');
    }

    if (currentPage === 'assistant') {
      return renderWorkspace('assistant');
    }

    if (currentPage === 'notifications') {
      return (
        <NotificationCentreView
          language={language}
          notifications={notifications}
          settings={userSettings}
          evaluating={evaluatingReminders}
          onEvaluateNow={async () => {
            setEvaluatingReminders(true);
            try {
              await runReminderEvaluation(true);
            } finally {
              setEvaluatingReminders(false);
            }
          }}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onDeleteNotification={handleDeleteNotification}
          onEnablePush={handleEnablePush}
          onNavigatePage={navigatePage}
        />
      );
    }

    if (currentPage === 'history') {
      return (
        <ScanHistoryView
          language={language}
          entries={scanHistory}
          pantryItems={pantryItems}
          onReopenEntry={handleReopenScanHistory}
          onExportPdf={handleExportHistoryPdf}
          onDeleteEntry={(entryId) => void handleDeleteScanHistory(entryId)}
        />
      );
    }

    if (currentPage === 'storage-guide') {
      return (
        <StorageGuideView
          language={language}
          onOpenMethodology={() => setMethodologyOpen(true)}
        />
      );
    }

    if (currentPage === 'profile') {
      return (
        <UserProfileView
          language={language}
          user={user}
          guestProfile={guestProfile}
          isAdmin={isAdminUser}
          pantryItems={pantryItems}
          scanHistory={scanHistory}
          settings={userSettings}
          onUpdateDisplayName={handleUpdateDisplayName}
          onNavigatePage={navigatePage}
          onSignOut={() => void handleSignOut()}
        />
      );
    }

    if (currentPage === 'settings') {
      return (
        <UserSettingsView
          language={language}
          onChangeLanguage={(nextLang) => {
            setLanguage(nextLang);
            trackEvent('language_changed', { language: nextLang });
            if (recipes.length > 0) setRecipes([]);
          }}
          theme={theme}
          onToggleTheme={() => {
            const nextTheme = theme === 'dark' ? 'light' : 'dark';
            setTheme(nextTheme);
            trackEvent('theme_changed', { theme: nextTheme });
          }}
          settings={userSettings}
          onSaveSettings={handleSaveSettings}
          onNavigatePage={navigatePage}
          onOpenCookieSettings={() => setCookieBannerVisible(true)}
        />
      );
    }

    if (currentPage === 'privacy') {
      return renderLegalPage('privacy');
    }

    if (currentPage === 'terms') {
      return renderLegalPage('terms');
    }

    if (currentPage === 'admin') {
      if (user && isAdminUser) {
        return (
          <section className="py-6">
            <AdminDashboardView currentUser={user} language={language} />
          </section>
        );
      }
      return <NotFoundView language={language} onNavigatePage={navigatePage} />;
    }

    if (currentPage === 'not-found') {
      return <NotFoundView language={language} onNavigatePage={navigatePage} />;
    }

    // Default: Food Intelligence Home Dashboard
    return (
      <>
        <HeroSection
          language={language}
          activeItem={activeItem}
          onAnalyzeClick={() => navigatePage('scanner')}
          onBarcodeClick={() => handleJumpToWorkspaceTab('scanner', 'barcode')}
          onQuickScanFile={handleQuickPhotoSelected}
          onNavigatePage={navigatePage}
          onExploreFeaturesClick={() => scrollToSection('features')}
        />
        <LandingSections
          language={language}
          pantryItems={pantryItems}
          notifications={notifications}
          scanHistory={scanHistory}
          timezone={userSettings.timezone}
          user={isCloudVerified ? user : null}
          onJumpToWorkspaceTab={handleJumpToWorkspaceTab}
          onNavigatePage={navigatePage}
          onSubmitFeedbackToCloud={handleSubmitFeedbackToCloud}
        />
      </>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bv-botanical-canvas text-[#18201B] dark:text-[#F2F5F2] flex">
        <AppSidebar
          currentPage={currentPage}
          onNavigatePage={navigatePage}
          user={user}
          guestProfile={guestProfile}
          isAdmin={isAdminUser}
          unreadNotificationCount={unreadNotificationCount}
          language={language}
          onSignOut={() => void handleSignOut()}
          isOpen={sidebarOpen}
          onToggleOpen={handleToggleSidebar}
        />

        <div className={`${sidebarOpen ? 'lg:pl-[252px]' : 'lg:pl-0'} flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out`}>
          <TopNav
            user={user}
            guestProfile={guestProfile}
            authReady={authReady}
            isAdmin={isAdminUser}
            currentPage={currentPage}
            unreadNotificationCount={unreadNotificationCount}
            onNavigatePage={navigatePage}
            onSignIn={() => void handleSignIn()}
            onGuestSignIn={() => void handleGuestSignIn()}
            onSignOut={() => void handleSignOut()}
            language={language}
            onChangeLanguage={(nextLang) => {
              setLanguage(nextLang);
              trackEvent('language_changed', { language: nextLang });
              if (recipes.length > 0) {
                setRecipes([]);
              }
            }}
            theme={theme}
            onToggleTheme={() => {
              const nextTheme = theme === 'dark' ? 'light' : 'dark';
              setTheme(nextTheme);
              trackEvent('theme_changed', { theme: nextTheme });
            }}
            onNavigateSection={scrollToSection}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={handleToggleSidebar}
          />

          <OfflineBanner language={language} />

          {isUnverifiedEmailUser && currentPage !== 'verify-email' && (
            <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-3">
              <div
                role="status"
                className="rounded-[12px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 px-4 py-2.5 text-xs text-[#78350F] dark:text-amber-200 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="inline-flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>{authCopy.verifyRequiredBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigatePage('verify-email')}
                  className="min-h-[34px] px-3 py-1 rounded-[8px] bg-[#14532D] text-white font-semibold cursor-pointer"
                >
                  {APP20_STRINGS[language].routes.verifyEmail}
                </button>
              </div>
            </div>
          )}

          <AnimatePresence>
            {(authError || syncError) && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                role="alert"
                className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-3"
              >
                <div className="rounded-[12px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/35 px-4 py-2.5 text-xs text-[#78350F] dark:text-amber-200 flex items-center justify-between gap-3">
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
              </motion.div>
            )}
          </AnimatePresence>

          <main dir={currentLangMeta.dir} className="flex-1 pb-24 lg:pb-10">
            {renderMainContent()}
          </main>

          <SiteFooter
            language={language}
            user={isCloudVerified ? user : null}
            guestProfile={guestProfile}
            onRequireSignIn={() => navigatePage('login')}
            onGuestSignIn={() => void handleGuestSignIn()}
            onOpenGuides={() => {
              trackEvent('guides_opened', { language, source: 'footer' });
              setGuidesOpen(true);
            }}
            onOpenPrivacy={() => setLegalDoc('privacy')}
            onOpenTerms={() => setLegalDoc('terms')}
            onOpenCookieSettings={() => setCookieBannerVisible(true)}
            onOpenMethodology={() => setMethodologyOpen(true)}
            onNavigateSection={scrollToSection}
            onNavigatePage={navigatePage}
          />
        </div>

        <MobileBottomNav
          currentPage={currentPage}
          onNavigatePage={navigatePage}
          language={language}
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

        <MethodologyModal
          open={methodologyOpen}
          language={language}
          onClose={() => setMethodologyOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
