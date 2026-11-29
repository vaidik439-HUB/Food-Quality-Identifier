import type { SupportedLanguage } from './translations';
import type { FoodDateType } from '../types/bioveritas';

export interface App20LanguageStrings {
  pwa: {
    installBtn: string;
    installedLabel: string;
    guideTitle: string;
    androidStepsTitle: string;
    androidStepsBody: string;
    iosStepsTitle: string;
    iosStepsBody: string;
    closeBtn: string;
    offlineNotice: string;
    updateReadyNotice: string;
    updateBtn: string;
  };
  routes: {
    home: string;
    scanner: string;
    results: string;
    dashboard: string;
    inventory: string;
    calendar: string;
    notifications: string;
    history: string;
    storageGuide: string;
    settings: string;
    login: string;
    register: string;
    resetPassword: string;
    verifyEmail: string;
    privacy: string;
    terms: string;
    admin: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
    verifyTitle: string;
    verifySubtitle: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    signInBtn: string;
    createAccountBtn: string;
    googleBtn: string;
    guestBtn: string;
    forgotLink: string;
    noAccountLink: string;
    hasAccountLink: string;
    backToLogin: string;
    sendResetBtn: string;
    resetSentMsg: string;
    resendVerifyBtn: string;
    refreshVerifyBtn: string;
    verifySentMsg: string;
    verifyPendingNote: string;
    verifyRequiredBanner: string;
    signOutBtn: string;
    passwordMismatch: string;
    passwordShort: string;
    orDivider: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    kpiActive: string;
    kpiExpiringSoon: string;
    kpiUnreadAlerts: string;
    kpiTotalScans: string;
    expiringQueueTitle: string;
    noExpiringSoon: string;
    recentScansTitle: string;
    noRecentScans: string;
    quickScanBtn: string;
    openInventoryBtn: string;
    openNotificationsBtn: string;
    openSettingsBtn: string;
    categoryBreakdownTitle: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    checkNowBtn: string;
    markAllReadBtn: string;
    filterAll: string;
    filterUnread: string;
    filterUrgent: string;
    markReadBtn: string;
    deleteBtn: string;
    emptyTitle: string;
    emptyHint: string;
    pushCardTitle: string;
    pushEnabledDesc: string;
    pushDisabledDesc: string;
    enablePushBtn: string;
    timezoneBadgeLabel: string;
    viewInPantryBtn: string;
  };
  history: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterPhoto: string;
    filterBarcode: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyHint: string;
    photoBadge: string;
    barcodeBadge: string;
  };
  storageGuide: {
    title: string;
    subtitle: string;
    safetyRule: string;
    cards: Array<{
      category: string;
      idealZone: string;
      tempHint: string;
      tip: string;
      spoilageCue: string;
    }>;
  };
  settings: {
    title: string;
    subtitle: string;
    timezoneLabel: string;
    timezoneHint: string;
    remindersSectionTitle: string;
    enableAllLabel: string;
    days3Label: string;
    day1Label: string;
    dayOfLabel: string;
    overdueLabel: string;
    channelsTitle: string;
    inAppChannelLabel: string;
    pushChannelLabel: string;
    emailChannelLabel: string;
    emailChannelNote: string;
    appearanceTitle: string;
    saveBtn: string;
    savedMsg: string;
    accountTitle: string;
    verifiedBadge: string;
    unverifiedBadge: string;
    guestBadge: string;
  };
  dateTypes: Record<FoodDateType, string>;
  barcodeConfirm: {
    bannerTitle: string;
    bannerHint: string;
    detectedTextLabel: string;
    confirmCheckboxLabel: string;
    confirmedTag: string;
    needsConfirmTag: string;
    dateTypeLabel: string;
    dateValueLabel: string;
  };
  adminMonitoring: {
    tabTelemetry: string;
    tabSecurity: string;
    tabHealth: string;
    refreshBtn: string;
    totalAiRequests: string;
    quotaBlocked: string;
    rateLimited: string;
    uploadRejected: string;
    avgLatencyMs: string;
    modelBreakdownTitle: string;
    recentEventsTitle: string;
    noEventsYet: string;
    healthTitle: string;
    edgeModelStatusLabel: string;
    edgeModelDisabledText: string;
    cronConfiguredLabel: string;
    accessDeniedMsg: string;
  };
  notFound: {
    title: string;
    subtitle: string;
    backHomeBtn: string;
    openScannerBtn: string;
  };
}

const EN: App20LanguageStrings = {
  pwa: {
    installBtn: 'Install App',
    installedLabel: 'App Installed',
    guideTitle: 'Install Food Quality Identifier',
    androidStepsTitle: 'Android / Chrome / Edge',
    androidStepsBody:
      'Open browser menu (three dots) and tap "Install app" or "Add to Home screen" to launch fullscreen with offline pantry cache.',
    iosStepsTitle: 'iPhone & iPad (Safari)',
    iosStepsBody:
      'Tap the Share icon at the bottom of Safari, scroll down, and tap "Add to Home Screen" then "Add".',
    closeBtn: 'Got it',
    offlineNotice:
      'You are offline. Saved pantry items remain accessible locally; Cloud AI scans require an internet connection.',
    updateReadyNotice: 'A newer version of Food Quality Identifier is ready.',
    updateBtn: 'Update now',
  },
  routes: {
    home: 'Home',
    scanner: 'Scanner',
    results: 'Analysis Results',
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    calendar: 'Expiry Calendar',
    notifications: 'Notifications',
    history: 'Scan History',
    storageGuide: 'Storage Guide',
    settings: 'Settings',
    login: 'Sign In',
    register: 'Create Account',
    resetPassword: 'Reset Password',
    verifyEmail: 'Verify Email',
    privacy: 'Privacy',
    terms: 'Terms',
    admin: 'Admin',
  },
  auth: {
    loginTitle: 'Sign in to your kitchen workspace',
    loginSubtitle: 'Sync scans, food inventory, expiry alerts, and personal settings across devices.',
    registerTitle: 'Create your free account',
    registerSubtitle: 'Track pantry expiry dates safely and enable Cloud AI visual food screening.',
    resetTitle: 'Reset your password',
    resetSubtitle: 'Enter your email address and we will send you a Firebase password reset link.',
    verifyTitle: 'Verify your email address',
    verifySubtitle:
      'For security and abuse prevention, Cloud AI endpoints and Firestore sync require a verified email address.',
    nameLabel: 'Full Name',
    emailLabel: 'Email Address',
    passwordLabel: 'Password (min 8 characters)',
    confirmPasswordLabel: 'Confirm Password',
    signInBtn: 'Sign In',
    createAccountBtn: 'Create Free Account',
    googleBtn: 'Continue with Google',
    guestBtn: 'Continue Offline as Guest',
    forgotLink: 'Forgot password?',
    noAccountLink: 'New here? Create an account',
    hasAccountLink: 'Already have an account? Sign in',
    backToLogin: 'Back to Sign In',
    sendResetBtn: 'Send Reset Link',
    resetSentMsg: 'Password reset link sent. Check your inbox and spam folder.',
    resendVerifyBtn: 'Resend Verification Email',
    refreshVerifyBtn: 'I Verified My Email — Refresh Status',
    verifySentMsg: 'Verification email sent. Open the link in your inbox, then tap Refresh Status.',
    verifyPendingNote: 'Your account is signed in locally, awaiting email verification.',
    verifyRequiredBanner:
      'Please verify your email address before running Cloud AI scans or syncing pantry items.',
    signOutBtn: 'Sign Out',
    passwordMismatch: 'Passwords do not match.',
    passwordShort: 'Password must be at least 8 characters long.',
    orDivider: 'or',
  },
  dashboard: {
    title: 'Kitchen Overview Dashboard',
    subtitle: 'Your live snapshot of food inventory health, urgent expiry windows, and scan activity.',
    kpiActive: 'Active Tracked Foods',
    kpiExpiringSoon: 'Expiring <= 3 Days',
    kpiUnreadAlerts: 'Unread Alerts',
    kpiTotalScans: 'Saved Scan History',
    expiringQueueTitle: 'Needs Attention First',
    noExpiringSoon: 'No items expiring within the next 3 days.',
    recentScansTitle: 'Recent Food Scans',
    noRecentScans: 'No scans recorded yet. Start by scanning an item or package barcode.',
    quickScanBtn: 'Open Scanner',
    openInventoryBtn: 'Food Inventory',
    openNotificationsBtn: 'View Alerts',
    openSettingsBtn: 'Reminder Settings',
    categoryBreakdownTitle: 'Inventory by Storage Zone',
  },
  notifications: {
    title: 'Expiry Notification Centre',
    subtitle: 'Deduplicated timezone-aware reminders so nothing goes bad unnoticed.',
    checkNowBtn: 'Check Expiry Reminders Now',
    markAllReadBtn: 'Mark All Read',
    filterAll: 'All',
    filterUnread: 'Unread',
    filterUrgent: 'Urgent',
    markReadBtn: 'Mark Read',
    deleteBtn: 'Dismiss',
    emptyTitle: 'No expiry alerts yet',
    emptyHint: 'Add expiry, best-before, or use-by dates in Food Inventory to receive automatic alerts.',
    pushCardTitle: 'Browser Push Notifications',
    pushEnabledDesc: 'Permission granted. You can receive expiry reminders while the app is closed on supported browsers.',
    pushDisabledDesc: 'Enable browser notifications for timely 3-day, 1-day, and expiry-day warnings.',
    enablePushBtn: 'Enable Browser Alerts',
    timezoneBadgeLabel: 'Timezone',
    viewInPantryBtn: 'Open Inventory',
  },
  history: {
    title: 'Scan History',
    subtitle: 'Timestamped log of your visual AI food quality checks and barcode package lookups.',
    filterAll: 'All Scans',
    filterPhoto: 'Photo AI',
    filterBarcode: 'Barcode / FSSAI',
    searchPlaceholder: 'Filter history by food name or engine...',
    emptyTitle: 'No scan history yet',
    emptyHint: 'Completed photo inspections and barcode scans appear here automatically.',
    photoBadge: 'Photo Check',
    barcodeBadge: 'Barcode Check',
  },
  storageGuide: {
    title: 'Food Storage & Safety Guide',
    subtitle: 'Evidence-based storage temperatures and visual inspection cues by food category.',
    safetyRule:
      'Important: Visual AI and printed Best-Before dates cannot detect invisible pathogens like Salmonella or Listeria. When in doubt, throw it out.',
    cards: [
      {
        category: 'Fresh Fruits',
        idealZone: 'Crisper Drawer or Cool Counter (until ripe)',
        tempHint: '2°C – 4°C after ripening',
        tip: 'Keep ethylene producers (apples, bananas) separate from berries and leafy greens.',
        spoilageCue: 'Weeping liquid, fuzzy mold mycelium, fermented sour odor.',
      },
      {
        category: 'Leafy & Root Vegetables',
        idealZone: 'High-Humidity Crisper Drawer',
        tempHint: '1°C – 4°C (dry excess moisture)',
        tip: 'Store greens with a dry paper towel; keep potatoes & onions in a cool dark cupboard (never fridge).',
        spoilageCue: 'Dark slimy leaves, soft black spots, sprouting with shriveling.',
      },
      {
        category: 'Dairy & Eggs',
        idealZone: 'Middle / Back Fridge Shelf (never door)',
        tempHint: '1°C – 4°C',
        tip: 'Keep milk and yogurt away from the fridge door where temperatures fluctuate.',
        spoilageCue: 'Curdling, sour odor, bulging foil lid, past Use-By date.',
      },
      {
        category: 'Bakery & Breads',
        idealZone: 'Airtight Bread Box or Freezer',
        tempHint: 'Room temp <= 4 days; Freeze for months',
        tip: 'Refrigerating bread accelerates staling; freeze slices you will not eat within 3 days.',
        spoilageCue: 'Blue/green/white mold spots — discard entire loaf immediately.',
      },
      {
        category: 'Cooked Leftovers',
        idealZone: 'Shallow Sealed Fridge Containers',
        tempHint: '<= 4°C within 2 hours of cooking',
        tip: 'Label with cooked date and reheat thoroughly; consume within 3–4 days.',
        spoilageCue: 'Off odor, slimy film, gas bubbles, or sitting at room temp > 2 hours.',
      },
      {
        category: 'Packaged & Canned Foods',
        idealZone: 'Dry Cool Pantry Cupboard',
        tempHint: '10°C – 21°C away from heat',
        tip: 'Always confirm the printed Use-By vs Best-Before date and follow refrigerate-after-opening instructions.',
        spoilageCue: 'Swollen lids, broken tamper seal, leaking seams, rusted cans.',
      },
    ],
  },
  settings: {
    title: 'User Preferences & Reminder Settings',
    subtitle: 'Configure your local timezone, expiry reminder thresholds, and notification channels.',
    timezoneLabel: 'Reminder Timezone',
    timezoneHint: 'Defaults to Asia/Kolkata (IST). Reminders evaluate midnight day boundaries using this timezone.',
    remindersSectionTitle: 'Expiry Reminder Schedule',
    enableAllLabel: 'Enable automated expiry alerts',
    days3Label: '3 days before target date',
    day1Label: '1 day before target date',
    dayOfLabel: 'On the expiry / best-before day',
    overdueLabel: 'Overdue warning after target date passes',
    channelsTitle: 'Notification Channels',
    inAppChannelLabel: 'In-app Notification Centre alerts',
    pushChannelLabel: 'Web Push notifications (supported browsers)',
    emailChannelLabel: 'Email summary reminders (when mail provider is configured)',
    emailChannelNote: 'Zero-cost default runs in-app + browser push without requiring a paid email service.',
    appearanceTitle: 'Language, Theme & App Install',
    saveBtn: 'Save Preferences',
    savedMsg: 'Preferences saved.',
    accountTitle: 'Account Status',
    verifiedBadge: 'Verified Account',
    unverifiedBadge: 'Email Not Verified',
    guestBadge: 'Offline Guest Mode',
  },
  dateTypes: {
    expiry: 'Expiry Date',
    best_before: 'Best Before',
    use_by: 'Use By',
  },
  barcodeConfirm: {
    bannerTitle: 'Confirm Extracted Packaging Date',
    bannerHint: 'AI label readers can misread smeared ink. Verify the printed date before saving to inventory.',
    detectedTextLabel: 'Detected label text',
    confirmCheckboxLabel: 'I confirm this printed date matches the physical package',
    confirmedTag: 'Confirmed date',
    needsConfirmTag: 'Verify printed date',
    dateTypeLabel: 'Date Label Type',
    dateValueLabel: 'Target Date (YYYY-MM-DD)',
  },
  adminMonitoring: {
    tabTelemetry: 'AI & Quotas',
    tabSecurity: 'Security Log',
    tabHealth: 'System Health',
    refreshBtn: 'Refresh Telemetry',
    totalAiRequests: 'AI Requests Today',
    quotaBlocked: 'Quota Blocked (429)',
    rateLimited: 'Rate Limited',
    uploadRejected: 'Invalid Uploads Rejected',
    avgLatencyMs: 'Avg Latency (ms)',
    modelBreakdownTitle: 'Model Usage Split (Today)',
    recentEventsTitle: 'Masked Security & Guardrail Events',
    noEventsYet: 'No security or quota events recorded in this worker isolate yet.',
    healthTitle: 'Runtime & Security Architecture Health',
    edgeModelStatusLabel: 'Local TensorFlow Freshness Model',
    edgeModelDisabledText: 'Explicitly disabled (no verified spoilage weights bundled — zero fake local scores).',
    cronConfiguredLabel: 'Scheduled Expiry Reminder Engine',
    accessDeniedMsg: 'Admin privileges required on server.',
  },
  notFound: {
    title: 'Page not found',
    subtitle: 'The route you opened does not exist in Food Quality Identifier 2.0.',
    backHomeBtn: 'Go to Home',
    openScannerBtn: 'Open Food Scanner',
  },
};

const HI: App20LanguageStrings = {
  ...EN,
  pwa: {
    installBtn: 'ऐप इंस्टॉल करें',
    installedLabel: 'ऐप इंस्टॉल है',
    guideTitle: 'Food Quality Identifier इंस्टॉल करें',
    androidStepsTitle: 'Android / Chrome / Edge',
    androidStepsBody: 'ब्राउज़र मेनू (तीन बिंदु) खोलें और "Install app" या "Add to Home screen" चुनें।',
    iosStepsTitle: 'iPhone और iPad (Safari)',
    iosStepsBody: 'Safari में नीचे Share आइकन दबाएं और "Add to Home Screen" चुनें।',
    closeBtn: 'ठीक है',
    offlineNotice: 'आप अभी ऑफ़लाइन हैं। सेव पेंट्री आइटम दिखेंगे, लेकिन Cloud AI के लिए इंटरनेट ज़रूरी है।',
    updateReadyNotice: 'ऐप का नया अपडेट तैयार है।',
    updateBtn: 'अभी अपडेट करें',
  },
  routes: {
    ...EN.routes,
    home: 'होम',
    scanner: 'स्कैनर',
    results: 'जांच परिणाम',
    dashboard: 'डैशबोर्ड',
    inventory: 'पेंट्री सूची',
    calendar: 'एक्सपायरी कैलेंडर',
    notifications: 'अलर्ट केंद्र',
    history: 'स्कैन इतिहास',
    storageGuide: 'स्टोरेज गाइड',
    settings: 'सेटिंग्स',
    login: 'साइन इन',
    register: 'खाता बनाएं',
    resetPassword: 'पासवर्ड रीसेट',
    verifyEmail: 'ईमेल सत्यापन',
    privacy: 'गोपनीयता',
    terms: 'शर्तें',
    admin: 'एडमिन',
  },
  auth: {
    ...EN.auth,
    loginTitle: 'अपने किचन खाते में साइन इन करें',
    loginSubtitle: 'सभी डिवाइस पर स्कैन, पेंट्री और एक्सपायरी अलर्ट सुरक्षित रखें।',
    registerTitle: 'नया मुफ़्त खाता बनाएं',
    registerSubtitle: 'खाने की एक्सपायरी तारीख और Cloud AI जांच शुरू करें।',
    resetTitle: 'पासवर्ड रीसेट करें',
    resetSubtitle: 'अपना ईमेल लिखें, हम पासवर्ड रीसेट लिंक भेजेंगे।',
    verifyTitle: 'अपना ईमेल सत्यापित करें',
    verifySubtitle: 'सुरक्षा के लिए Cloud AI और क्लाउड पेंट्री से पहले ईमेल सत्यापन ज़रूरी है।',
    nameLabel: 'पूरा नाम',
    emailLabel: 'ईमेल पता',
    passwordLabel: 'पासवर्ड (कम से कम 8 अक्षर)',
    confirmPasswordLabel: 'पासवर्ड दोबारा लिखें',
    signInBtn: 'साइन इन करें',
    createAccountBtn: 'खाता बनाएं',
    googleBtn: 'Google से जारी रखें',
    guestBtn: 'ऑफ़लाइन गेस्ट मोड में खोलें',
    forgotLink: 'पासवर्ड भूल गए?',
    noAccountLink: 'नए यूज़र हैं? खाता बनाएं',
    hasAccountLink: 'पहले से खाता है? साइन इन करें',
    backToLogin: 'साइन इन पर वापस जाएं',
    sendResetBtn: 'रीसेट लिंक भेजें',
    resetSentMsg: 'पासवर्ड रीसेट लिंक भेज दिया गया है। अपना ईमेल देखें।',
    resendVerifyBtn: 'सत्यापन ईमेल दोबारा भेजें',
    refreshVerifyBtn: 'मैंने ईमेल सत्यापित कर दिया — स्थिति जांचें',
    verifySentMsg: 'सत्यापन ईमेल भेजा गया। ईमेल लिंक खोलने के बाद स्थिति जांचें दबाएं।',
    signOutBtn: 'साइन आउट',
    passwordMismatch: 'दोनों पासवर्ड मेल नहीं खाते।',
    passwordShort: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
  },
  dashboard: {
    ...EN.dashboard,
    title: 'किचन डैशबोर्ड',
    subtitle: 'आपके सक्रिय खाद्य पदार्थ, आने वाली एक्सपायरी और हाल के स्कैन की स्थिति।',
    kpiActive: 'सक्रिय खाद्य आइटम',
    kpiExpiringSoon: '3 दिन में एक्सपायर',
    kpiUnreadAlerts: 'नए अलर्ट',
    kpiTotalScans: 'स्कैन इतिहास',
    expiringQueueTitle: 'पहले उपयोग करें',
    noExpiringSoon: 'अगले 3 दिनों में कोई आइटम एक्सपायर नहीं हो रहा।',
    recentScansTitle: 'हाल के स्कैन',
    quickScanBtn: 'स्कैनर खोलें',
    openInventoryBtn: 'पेंट्री देखें',
    openNotificationsBtn: 'अलर्ट देखें',
    openSettingsBtn: 'रिमाइंडर सेटिंग्स',
  },
  notifications: {
    ...EN.notifications,
    title: 'एक्सपायरी अलर्ट केंद्र',
    subtitle: 'आपके टाइमज़ोन के अनुसार समय पर रिमाइंडर।',
    checkNowBtn: 'अभी एक्सपायरी जांचें',
    markAllReadBtn: 'सभी पढ़ा हुआ मानें',
    emptyTitle: 'अभी कोई एक्सपायरी अलर्ट नहीं',
    enablePushBtn: 'ब्राउज़र अलर्ट चालू करें',
  },
  settings: {
    ...EN.settings,
    title: 'सेटिंग्स और रिमाइंडर प्राथमिकताएं',
    timezoneLabel: 'रिमाइंडर टाइमज़ोन',
    saveBtn: 'सेटिंग्स सेव करें',
    savedMsg: 'सेटिंग्स सेव हो गईं।',
  },
  dateTypes: {
    expiry: 'एक्सपायरी तारीख',
    best_before: 'बेस्ट बिफोर',
    use_by: 'यूज़ बाय',
  },
  barcodeConfirm: {
    ...EN.barcodeConfirm,
    bannerTitle: 'पैकेज की छपी हुई तारीख की पुष्टि करें',
    confirmCheckboxLabel: 'मैं पुष्टि करता/करती हूं कि यह तारीख पैकेट से मेल खाती है',
    confirmedTag: 'पुष्ट तारीख',
    needsConfirmTag: 'तारीख जांचें',
  },
};

const GU: App20LanguageStrings = {
  ...EN,
  pwa: {
    installBtn: 'એપ ઇન્સ્ટોલ કરો',
    installedLabel: 'એપ ઇન્સ્ટોલ થયેલ છે',
    guideTitle: 'Food Quality Identifier ઇન્સ્ટોલ કરો',
    androidStepsTitle: 'Android / Chrome / Edge',
    androidStepsBody: 'બ્રાઉઝર મેનૂ (ત્રણ ટપકાં) ખોલો અને "Install app" અથવા "Add to Home screen" પસંદ કરો.',
    iosStepsTitle: 'iPhone અને iPad (Safari)',
    iosStepsBody: 'Safari માં નીચે Share આઇકન દબાવો અને "Add to Home Screen" પસંદ કરો.',
    closeBtn: 'બરાબર',
    offlineNotice: 'તમે અત્યારે ઓફલાઇન છો. સેવ કરેલ પેન્ટ્રી યાદી સ્થાનિક રીતે દેખાશે; Cloud AI માટે ઇન્ટરનેટ જરૂરી છે.',
    updateReadyNotice: 'એપનું નવું અપડેટ તૈયાર છે.',
    updateBtn: 'અત્યારે અપડેટ કરો',
  },
  routes: {
    ...EN.routes,
    home: 'હોમ',
    scanner: 'સ્કેનર',
    results: 'પરિણામો',
    dashboard: 'ડેશબોર્ડ',
    inventory: 'પેન્ટ્રી યાદી',
    calendar: 'એક્સપાયરી કેલેન્ડર',
    notifications: 'એલર્ટ કેન્દ્ર',
    history: 'સ્કેન ઇતિહાસ',
    storageGuide: 'સ્ટોરેજ ગાઇડ',
    settings: 'સેટિંગ્સ',
    login: 'સાઇન ઇન',
    register: 'નવું ખાતું',
    resetPassword: 'પાસવર્ડ રીસેટ',
    verifyEmail: 'ઇમેઇલ ચકાસણી',
    privacy: 'ગોપનીયતા',
    terms: 'શરતો',
    admin: 'એડમિન',
  },
  auth: {
    ...EN.auth,
    loginTitle: 'તમારા રસોડા ખાતામાં સાઇન ઇન કરો',
    loginSubtitle: 'તમારા બધા ડિવાઇસ પર સ્કેન, પેન્ટ્રી અને એક્સપાયરી એલર્ટ સિંક કરો.',
    registerTitle: 'મફત ખાતું બનાવો',
    registerSubtitle: 'ખોરાકની એક્સપાયરી અને Cloud AI ગુણવત્તા તપાસ શરૂ કરો.',
    resetTitle: 'પાસવર્ડ રીસેટ કરો',
    resetSubtitle: 'તમારું ઇમેઇલ લખો, અમે તમને રીસેટ લિંક મોકલીશું.',
    verifyTitle: 'તમારું ઇમેઇલ ચકાસો',
    verifySubtitle: 'સુરક્ષા માટે Cloud AI અને ક્લાઉડ સિંક પહેલાં ઇમેઇલ ચકાસણી જરૂરી છે.',
    nameLabel: 'પૂરું નામ',
    emailLabel: 'ઇમેઇલ સરનામું',
    passwordLabel: 'પાસવર્ડ (ઓછામાં ઓછા 8 અક્ષર)',
    confirmPasswordLabel: 'પાસવર્ડ ફરી લખો',
    signInBtn: 'સાઇન ઇન કરો',
    createAccountBtn: 'ખાતું બનાવો',
    googleBtn: 'Google થી આગળ વધો',
    guestBtn: 'ઓફલાઇન ગેસ્ટ મોડમાં ખોલો',
    forgotLink: 'પાસવર્ડ ભૂલી ગયા?',
    noAccountLink: 'નવા છો? ખાતું બનાવો',
    hasAccountLink: 'પહેલેથી ખાતું છે? સાઇન ઇન કરો',
    backToLogin: 'સાઇન ઇન પર પાછા જાઓ',
    sendResetBtn: 'રીસેટ લિંક મોકલો',
    resetSentMsg: 'પાસવર્ડ રીસેટ લિંક મોકલાઈ ગઈ છે. તમારું ઇનબોક્સ જુઓ.',
    resendVerifyBtn: 'ચકાસણી ઇમેઇલ ફરી મોકલો',
    refreshVerifyBtn: 'મેં ઇમેઇલ ચકાસી લીધો — સ્થિતિ તપાસો',
    verifySentMsg: 'ચકાસણી ઇમેઇલ મોકલ્યો છે. લિંક ખોલ્યા પછી સ્થિતિ તપાસો દબાવો.',
    signOutBtn: 'સાઇન આઉટ',
    passwordMismatch: 'બંને પાસવર્ડ સરખા નથી.',
    passwordShort: 'પાસવર્ડ ઓછામાં ઓછા 8 અક્ષરોનો હોવો જોઈએ.',
  },
  dashboard: {
    ...EN.dashboard,
    title: 'રસોડું ડેશબોર્ડ',
    subtitle: 'તમારા ખોરાકની તાજગી, નજીકની એક્સપાયરી અને તાજેતરના સ્કેનની વિગતો.',
    kpiActive: 'સક્રિય ખાદ્ય વસ્તુઓ',
    kpiExpiringSoon: '3 દિવસમાં એક્સપાયર',
    kpiUnreadAlerts: 'નવા એલર્ટ',
    kpiTotalScans: 'કુલ સ્કેન',
    expiringQueueTitle: 'સૌથી પહેલાં વાપરો',
    noExpiringSoon: 'આવતા 3 દિવસમાં કોઈ વસ્તુ એક્સપાયર થતી નથી.',
    recentScansTitle: 'તાજેતરના સ્કેન',
    quickScanBtn: 'સ્કેનર ખોલો',
    openInventoryBtn: 'પેન્ટ્રી જુઓ',
    openNotificationsBtn: 'એલર્ટ જુઓ',
    openSettingsBtn: 'રિમાઇન્ડર સેટિંગ્સ',
  },
  notifications: {
    ...EN.notifications,
    title: 'એક્સપાયરી એલર્ટ કેન્દ્ર',
    subtitle: 'તમારા ટાઇમઝોન મુજબ સમયસર એક્સપાયરી ચેતવણીઓ.',
    checkNowBtn: 'હમણાં એક્સપાયરી તપાસો',
    markAllReadBtn: 'બધું વાંચેલું ગણો',
    emptyTitle: 'હજી કોઈ એલર્ટ નથી',
    enablePushBtn: 'બ્રાઉઝર એલર્ટ ચાલુ કરો',
  },
  settings: {
    ...EN.settings,
    title: 'યુઝર સેટિંગ્સ અને રિમાઇન્ડર',
    timezoneLabel: 'રિમાઇન્ડર ટાઇમઝોન',
    saveBtn: 'સેટિંગ્સ સેવ કરો',
    savedMsg: 'સેટિંગ્સ સેવ થઈ ગઈ.',
  },
  dateTypes: {
    expiry: 'એક્સપાયરી તારીખ',
    best_before: 'બેસ્ટ બિફોર',
    use_by: 'યુઝ બાય',
  },
  barcodeConfirm: {
    ...EN.barcodeConfirm,
    bannerTitle: 'પેકેટ પરની છાપેલી તારીખની પુષ્ટિ કરો',
    confirmCheckboxLabel: 'હું ખાતરી કરું છું કે આ તારીખ પેકેટ પર લખેલી તારીખ મુજબ છે',
    confirmedTag: 'ચકાસાયેલ તારીખ',
    needsConfirmTag: 'તારીખ ચકાસો',
  },
};

export const APP20_STRINGS: Record<SupportedLanguage, App20LanguageStrings> = {
  en: EN,
  hi: HI,
  gu: GU,
  es: EN,
  fr: EN,
  ar: EN,
};
