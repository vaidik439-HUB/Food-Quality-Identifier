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
    ingredients: string;
    research: string;
    insights: string;
    assistant: string;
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
    reopenBtn: string;
    exportPdfBtn: string;
    deleteBtn: string;
  };
  storageGuide: {
    title: string;
    subtitle: string;
    safetyRule: string;
    observableLabel: string;
    labTestingLabel: string;
    scientificLimitLabel: string;
    sourceBadgeLabel: string;
    methodologyBtnLabel: string;
    cards: Array<{
      category: string;
      idealZone: string;
      tempHint: string;
      tip: string;
      spoilageCue: string;
      observableCues: string;
      requiresLabTesting: string;
      scientificNote: string;
      sourceLabel: string;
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
    profileSectionTitle: string;
    displayNameLabel: string;
    updateNameBtn: string;
    nameUpdatedMsg: string;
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
    ingredients: 'Ingredient Lab',
    research: 'Research & Safety',
    insights: 'Analytics',
    assistant: 'Kitchen Helper',
    dashboard: 'Dashboard',
    inventory: 'Pantry',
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
    pushCardTitle: 'Browser Session Alerts',
    pushEnabledDesc: 'Permission granted. Browser alerts appear while this app is open; review all expiry alerts here in Notification Centre.',
    pushDisabledDesc: 'Enable active-session browser alerts for 3-day, 1-day, and expiry-day warnings.',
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
    reopenBtn: 'Inspect',
    exportPdfBtn: 'PDF Report',
    deleteBtn: 'Delete',
  },
  storageGuide: {
    title: 'Food Storage, Safety & Scientific Limits Guide',
    subtitle: 'Evidence-based storage temperatures, visible household cues, and what only laboratory testing can verify.',
    safetyRule:
      'Important: Visual AI and printed Best-Before dates cannot detect invisible pathogens like Salmonella or Listeria, chemical adulterants, or mycotoxins. When in doubt, discard safely.',
    observableLabel: 'What consumers can observe',
    labTestingLabel: 'What requires laboratory testing',
    scientificLimitLabel: 'Scientific limitation',
    sourceBadgeLabel: 'Reference basis',
    methodologyBtnLabel: 'Methodology & Verified Sources',
    cards: [
      {
        category: 'Fresh Fruits',
        idealZone: 'Crisper Drawer or Cool Counter (until ripe)',
        tempHint: '2°C – 4°C after ripening',
        tip: 'Keep ethylene producers (apples, bananas) separate from berries and tender fruits; wash only just before eating.',
        spoilageCue: 'Weeping liquid, fuzzy mold mycelium, fermented sour odor.',
        observableCues: 'Skin wrinkling, soft bruises, surface mold, fermented/alcoholic smell.',
        requiresLabTesting: 'Surface pesticide residues, wax composition, and trace heavy metals.',
        scientificNote: 'Cut fruits lose their protective skin barrier and must be refrigerated <= 4°C within 2 hours.',
        sourceLabel: 'USDA FoodKeeper / FSSAI Safe Produce Handling',
      },
      {
        category: 'Leafy & Root Vegetables',
        idealZone: 'High-Humidity Crisper Drawer (or cool dark rack for tubers)',
        tempHint: '1°C – 4°C greens; 10°C – 15°C potatoes & onions',
        tip: 'Store greens loosely wrapped with a dry paper towel; keep potatoes and onions out of the fridge in a dark ventilated basket.',
        spoilageCue: 'Dark slimy leaves, soft black rot spots, sprouting with shriveling.',
        observableCues: 'Wilting, yellowing, slimy leaf edges, soft wet spots on tubers.',
        requiresLabTesting: 'Internal E. coli / Salmonella on unwashed greens and nitrate or pesticide levels.',
        scientificNote: 'Green skin on potatoes indicates chlorophyll alongside natural glycoalkaloids — trim generously or discard if bitter.',
        sourceLabel: 'ICMR-NIN Dietary Guidelines / USDA FSIS',
      },
      {
        category: 'Milk & Dairy',
        idealZone: 'Middle / Back Fridge Shelf (never the door)',
        tempHint: '1°C – 4°C continuously',
        tip: 'Keep milk, paneer, curd, and cream away from the fridge door where warm air enters every opening.',
        spoilageCue: 'Curdling, sour/rancid odor, bulging foil lid, past Use-By date.',
        observableCues: 'Clumping, phase separation, gas-swollen pouch or carton, sour off-odor.',
        requiresLabTesting: 'Urea, detergent, neutralizer, or antibiotic/aflatoxin M1 adulteration.',
        scientificNote: 'Pasteurized milk has a strict safety Use-By limit; temperature abuse rapidly multiplies spoilage and pathogenic flora.',
        sourceLabel: 'FSSAI DART / USDA Cold Storage Chart',
      },
      {
        category: 'Eggs',
        idealZone: 'Main Fridge Shelf in Original Carton',
        tempHint: '1°C – 4°C (stable humidity)',
        tip: 'Keep eggs in their original carton rather than the door tray to limit temperature swings and odor absorption.',
        spoilageCue: 'Cracked shells, sulfur odor when cracked, watery cloudy white, pink/green tint.',
        observableCues: 'Hairline shell cracks, sulfurous smell after cracking, unusually runny albumen.',
        requiresLabTesting: 'Internal Salmonella enteritidis presence inside intact, clean-looking shells.',
        scientificNote: 'Float tests show air-cell age, not sterility — never consume cracked eggs raw or undercooked.',
        sourceLabel: 'USDA FSIS Egg Safety / ICMR-NIN',
      },
      {
        category: 'Grains & Pulses',
        idealZone: 'Dry Airtight Glass or Food-Grade Steel Jars',
        tempHint: '10°C – 22°C (< 60% relative humidity)',
        tip: 'Cool warm flour/pulses before sealing; inspect crevices during monsoon humidity.',
        spoilageCue: 'Webbing, live weevils/larvae, clumping from dampness, musty odor.',
        observableCues: 'Moisture clumping, insects or silk webbing, musty/stale odor, visible mold.',
        requiresLabTesting: 'Invisible mycotoxins (such as aflatoxins or ochratoxin) or lead chromate polish.',
        scientificNote: 'Aflatoxins are heat-stable; visibly moldy grains or nuts cannot be made safe simply by washing or boiling.',
        sourceLabel: 'FSSAI Food Storage / FAO Codex Mycotoxin Guidance',
      },
      {
        category: 'Spices & Condiments',
        idealZone: 'Opaque Airtight Jars Away From Stove Steam',
        tempHint: '12°C – 22°C away from heat & direct light',
        tip: 'Scoop spices with a clean dry spoon — steam over a boiling pot introduces moisture directly into the jar.',
        spoilageCue: 'Hard caking, faded aroma, insect holes, or fuzzy growth.',
        observableCues: 'Caking, dull muted color/aroma, floating oil separation in wet pastes.',
        requiresLabTesting: 'Metanil yellow / Sudan dyes, starch fillers, or trace heavy-metal contamination.',
        scientificNote: 'Refrigerate wet ginger/garlic pastes and opened sauces immediately and discard if fizzing or off-smelling.',
        sourceLabel: 'FSSAI Detect Adulteration (DART) / Codex Spices',
      },
      {
        category: 'Edible Oils',
        idealZone: 'Cool Dark Cupboard in Sealed Dark Glass or Tin',
        tempHint: '15°C – 22°C away from stove & sunlight',
        tip: 'Cap tightly after each pour to slow oxidation; avoid repeatedly reusing deep-frying oil past smoke point.',
        spoilageCue: 'Sharp painty or waxy crayon smell, sticky residue, excessive foaming.',
        observableCues: 'Stale/varnish-like odor, darkening color, sticky polymerized film around cap.',
        requiresLabTesting: 'Peroxide value, Total Polar Compounds (TPC > 25%), argemone oil, or mineral oil blending.',
        scientificNote: 'FSSAI sets a 25% Total Polar Compounds limit on reused frying oil — appearance alone does not measure TPC accurately.',
        sourceLabel: 'FSSAI RUCO / Codex Fats & Oils',
      },
      {
        category: 'Packaged & Canned Foods',
        idealZone: 'Dry Cool Pantry Cupboard (refrigerate after opening if labeled)',
        tempHint: '10°C – 21°C away from heat pipes',
        tip: 'Always confirm Use-By (safety) vs Best-Before (quality) and follow chill-after-opening directions.',
        spoilageCue: 'Swollen/domed lids, broken tamper seal, leaking seams, deep rust or dents on seams.',
        observableCues: 'Bulging pouches or cans, broken induction seals, spurting liquid on opening.',
        requiresLabTesting: 'Anaerobic bacterial toxins (such as Clostridium botulinum) or trace BPA/can-lining migration.',
        scientificNote: 'Never taste food from a swollen, leaking, or foul-smelling tin or vacuum pouch.',
        sourceLabel: 'FSSAI Packaging & Labelling / USDA FSIS',
      },
      {
        category: 'Cooked Leftovers',
        idealZone: 'Shallow Sealed Fridge Containers',
        tempHint: '<= 4°C within 2 hours of cooking (1 hr above 32°C)',
        tip: 'Divide hot curries, rice, and meats into shallow containers to chill fast; reheat once to >= 74°C.',
        spoilageCue: 'Sour/off odor, slimy surface film, gas bubbles, or left unrefrigerated > 2 hours.',
        observableCues: 'Ropy slime, sour/yeasty smell, gas fizzing in dals or gravies.',
        requiresLabTesting: 'Heat-stable Bacillus cereus (starchy rice/pasta) or Staphylococcus toxins.',
        scientificNote: 'Reheating kills live bacteria but may NOT destroy heat-stable toxins formed during slow room-temperature cooling.',
        sourceLabel: 'USDA FSIS Danger Zone / WHO Five Keys to Safer Food',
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
    inAppChannelLabel: 'In-app Notification Centre alerts (Active while website is open)',
    pushChannelLabel: 'Active-session browser alerts (Only while this website tab is open)',
    emailChannelLabel: 'Email expiry reminders (Future Feature)',
    emailChannelNote: 'Active today: In-app Notification Centre and active-session browser alerts while the website is open. Closed-tab background push and email reminders are Future Features not available in this build.',
    appearanceTitle: 'Language, Theme & App Install',
    saveBtn: 'Save Preferences',
    savedMsg: 'Preferences saved.',
    accountTitle: 'Account Status',
    verifiedBadge: 'Verified Account',
    unverifiedBadge: 'Email Not Verified',
    guestBadge: 'Offline Guest Mode',
    profileSectionTitle: 'Profile Display Name',
    displayNameLabel: 'Display Name',
    updateNameBtn: 'Update Name',
    nameUpdatedMsg: 'Profile name updated.',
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
    ingredients: 'सामग्री लैब',
    research: 'शोध व सुरक्षा',
    insights: 'विश्लेषण',
    assistant: 'किचन सहायक',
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
    pushCardTitle: 'ब्राउज़र सत्र अलर्ट',
    pushEnabledDesc: 'अनुमति मिल गई है। जब ऐप खुला होगा तब ब्राउज़र अलर्ट दिखेंगे; सभी अलर्ट यहाँ अलर्ट केंद्र में देखें।',
    pushDisabledDesc: '3 दिन, 1 दिन और एक्सपायरी दिन की चेतावनी के लिए सक्रिय-सत्र ब्राउज़र अलर्ट चालू करें।',
    enablePushBtn: 'ब्राउज़र अलर्ट चालू करें',
  },
  storageGuide: {
    ...EN.storageGuide,
    title: 'खाद्य भंडारण, सुरक्षा और वैज्ञानिक सीमाएं',
    subtitle: 'श्रेणी के अनुसार सही तापमान, घरेलू पहचान के संकेत और वे जांच जो केवल लैब में संभव हैं।',
    safetyRule:
      'महत्वपूर्ण: विज़ुअल AI या Best-Before तारीख Salmonella या Listeria जैसे अदृश्य रोगाणु, मिलावट या माइकोटॉक्सिन नहीं पकड़ सकते। संदेह होने पर भोजन न खाएं।',
    observableLabel: 'उपभोक्ता क्या देख सकते हैं',
    labTestingLabel: 'लैब जांच क्यों ज़रूरी है',
    scientificLimitLabel: 'वैज्ञानिक सीमा',
    sourceBadgeLabel: 'प्रमाणित स्रोत',
    methodologyBtnLabel: 'पद्धति और प्रमाणित स्रोत देखें',
  },
  settings: {
    ...EN.settings,
    title: 'सेटिंग्स और रिमाइंडर प्राथमिकताएं',
    timezoneLabel: 'रिमाइंडर टाइमज़ोन',
    pushChannelLabel: 'सक्रिय-सत्र ब्राउज़र अलर्ट (केवल वेबसाइट टैब खुले रहने पर)',
    emailChannelLabel: 'ईमेल एक्सपायरी रिमाइंडर (भविष्य की सुविधा)',
    emailChannelNote: 'अभी सक्रिय: वेबसाइट खुले रहने पर इन-ऐप अलर्ट केंद्र और सक्रिय-सत्र ब्राउज़र अलर्ट। टैब बंद होने पर बैकग्राउंड पुश व ईमेल रिमाइंडर भविष्य की सुविधाएं हैं और इस बिल्ड में उपलब्ध नहीं हैं।',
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
    ingredients: 'ઘટક લેબ',
    research: 'સંશોધન અને સલામતી',
    insights: 'વિશ્લેષણ',
    assistant: 'રસોડું મદદનીશ',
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
    pushCardTitle: 'બ્રાઉઝર સત્ર એલર્ટ',
    pushEnabledDesc: 'પરવાનગી મળી ગઈ છે. એપ ખુલ્લી હોય ત્યારે બ્રાઉઝર એલર્ટ દેખાશે; બધા એલર્ટ અહીં એલર્ટ કેન્દ્રમાં જુઓ.',
    pushDisabledDesc: '3 દિવસ, 1 દિવસ અને એક્સપાયરી દિવસની ચેતવણી માટે સક્રિય-સત્ર બ્રાઉઝર એલર્ટ ચાલુ કરો.',
    enablePushBtn: 'બ્રાઉઝર એલર્ટ ચાલુ કરો',
  },
  storageGuide: {
    ...EN.storageGuide,
    title: 'ખોરાક સંગ્રહ, સલામતી અને વૈજ્ઞાનિક મર્યાદાઓ',
    subtitle: 'ખોરાકની શ્રેણી મુજબ યોગ્ય તાપમાન, ઘરે જોઈ શકાય તેવા સંકેતો અને માત્ર લેબોરેટરીમાં તપાસી શકાય તેવી બાબતો.',
    safetyRule:
      'મહત્વપૂર્ણ: વિઝ્યુઅલ AI કે છાપેલી Best-Before તારીખ Salmonella કે Listeria જેવા અદ્રશ્ય જીવાણુ કે ભેળસેળ પકડી શકતા નથી. શંકા હોય તો ખોરાક ન વાપરો.',
    observableLabel: 'ગ્રાહક શું જોઈ શકે',
    labTestingLabel: 'લેબ ટેસ્ટિંગ ક્યારે જરૂરી છે',
    scientificLimitLabel: 'વૈજ્ઞાનિક મર્યાદા',
    sourceBadgeLabel: 'આધારભૂત સ્ત્રોત',
    methodologyBtnLabel: 'વૈજ્ઞાનિક પદ્ધતિ અને સ્ત્રોતો જુઓ',
  },
  settings: {
    ...EN.settings,
    title: 'યુઝર સેટિંગ્સ અને રિમાઇન્ડર',
    timezoneLabel: 'રિમાઇન્ડર ટાઇમઝોન',
    pushChannelLabel: 'સક્રિય-સત્ર બ્રાઉઝર એલર્ટ (માત્ર વેબસાઇટ ટેબ ખુલ્લી હોય ત્યારે)',
    emailChannelLabel: 'ઇમેઇલ એક્સપાયરી રિમાઇન્ડર (ભવિષ્યની સુવિધા)',
    emailChannelNote: 'હાલ સક્રિય: વેબસાઇટ ખુલ્લી હોય ત્યારે ઇન-એપ એલર્ટ કેન્દ્ર અને સક્રિય-સત્ર બ્રાઉઝર એલર્ટ. ટેબ બંધ હોય ત્યારે બેકગ્રાઉન્ડ પુશ અને ઇમેઇલ રિમાઇન્ડર ભવિષ્યની સુવિધાઓ છે.',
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
