import type { SupportedLanguage } from './translations';

export interface UpgradeStrings {
  engine: {
    modeLabel: string;
    autoOption: string;
    forceEdgeOption: string;
    badgeGemini: string;
    badgeEdge: string;
    badgeSample: string;
    cachedInstant: string;
  };
  loader: {
    step1: string;
    step2: string;
    step3: string;
  };
  guestAuth: {
    continueAsGuest: string;
    guestBadge: string;
    guestSignOut: string;
    orDivider: string;
    guestSubtitle: string;
  };
  recipesExtra: {
    searchPlaceholder: string;
    spoiledWarningTitle: string;
    spoiledWarningBody: string;
    noMatchesSearch: string;
    keylessBadge: string;
  };
  recallsFallback: {
    offlineHeading: string;
    foundMatchesPrefix: string;
    noMatchesMsg: string;
    generalSafetyTip: string;
  };
  errors: {
    cameraUnavailable: string;
    cameraBlocked: string;
    readSampleFailed: string;
    uploadFailed: string;
    dropFailed: string;
    storageUpdateFailed: string;
    recallFailed: string;
    photoEmpty: string;
    photoFormat: string;
    photoTooLarge: string;
    choosePhoto: string;
    recipeFailed: string;
    assistantFailed: string;
    emailInvalid: string;
    subscribeFailed: string;
    syncFailed: string;
    guestTeamSyncNote: string;
  };
  time: {
    justNow: string;
    minutesSuffix: string;
    hoursSuffix: string;
    daysSuffix: string;
  };
  theme: {
    darkMode: string;
    lightMode: string;
    switchToDark: string;
    switchToLight: string;
  };
}

export const UPGRADE_STRINGS: Record<SupportedLanguage, UpgradeStrings> = {
  en: {
    engine: {
      modeLabel: 'AI Engine',
      autoOption: 'Auto: Gemini + Edge Fallback',
      forceEdgeOption: 'Force Offline Edge Mode',
      badgeGemini: 'Gemini Vision AI',
      badgeEdge: 'Offline Edge AI — No API Key Required',
      badgeSample: 'Sample Food',
      cachedInstant: 'Instant cached check (0ms)',
    },
    loader: {
      step1: 'Compressing photo & removing GPS data...',
      step2: 'Checking surface color, dark spots & mold...',
      step3: 'Preparing freshness & storage report...',
    },
    guestAuth: {
      continueAsGuest: 'Local Student / Guest Mode',
      guestBadge: 'Guest Profile',
      guestSignOut: 'Local Guest Profile — click to exit',
      orDivider: 'or',
      guestSubtitle: 'Works 100% offline with zero sign-up or API key.',
    },
    recipesExtra: {
      searchPlaceholder: 'Search food, freshness, or fridge place...',
      spoiledWarningTitle: 'Spoiled Food Detected — Do Not Cook',
      spoiledWarningBody:
        'Visible mold or spoilage cannot be cooked away safely. Please discard or compost spoiled food instead of making recipes with it.',
      noMatchesSearch: 'No safe foods or recipes match your search.',
      keylessBadge: 'Offline & Keyless Recipe Match',
    },
    recallsFallback: {
      offlineHeading: 'Live FDA Recall & Safety Check (Keyless Mode)',
      foundMatchesPrefix: 'Found recent FDA food recall records matching',
      noMatchesMsg: 'No active FDA recall records matched this food name right now.',
      generalSafetyTip:
        'Always check brand labels on packaging, wash fresh produce under cool running water just before eating, and keep cold foods at 4°C or below.',
    },
    errors: {
      cameraUnavailable: 'Camera is not available here. Please upload a photo instead.',
      cameraBlocked: 'Camera access was blocked. You can upload a photo directly.',
      readSampleFailed: 'Could not read the selected photo.',
      uploadFailed: 'Could not open the uploaded photo.',
      dropFailed: 'Could not open the dropped photo.',
      storageUpdateFailed: 'Could not update storage days.',
      recallFailed: 'Could not check food recalls right now.',
      photoEmpty: 'The selected photo file is empty.',
      photoFormat: 'Please upload a JPG, PNG, WebP, or HEIC photo.',
      photoTooLarge: 'Photo is too large (max 12 MB). Please choose a smaller photo.',
      choosePhoto: 'Please choose a food photo.',
      recipeFailed: 'Could not load easy recipes right now.',
      assistantFailed: 'Could not reach the food helper right now.',
      emailInvalid: 'Please enter a valid email.',
      subscribeFailed: 'Subscription failed.',
      syncFailed: 'Could not sync changes right now.',
      guestTeamSyncNote: 'Sign in with Google in the top bar to message our live team inbox.',
    },
    time: {
      justNow: 'Just now',
      minutesSuffix: 'm ago',
      hoursSuffix: 'h ago',
      daysSuffix: 'd ago',
    },
    theme: {
      darkMode: 'Dark',
      lightMode: 'Light',
      switchToDark: 'Switch to Obsidian Dark Mode',
      switchToLight: 'Switch to Light Mode',
    },
  },
  hi: {
    engine: {
      modeLabel: 'AI इंजन',
      autoOption: 'ऑटो: Gemini + ऑफ़लाइन बैकअप',
      forceEdgeOption: 'सिर्फ़ ऑफ़लाइन Edge मोड',
      badgeGemini: 'Gemini विज़न AI',
      badgeEdge: 'ऑफ़लाइन Edge AI — बिना API कुंजी के',
      badgeSample: 'उदाहरण',
      cachedInstant: 'तुरंत कैश नतीजा (0ms)',
    },
    loader: {
      step1: 'फ़ोटो छोटा हो रहा है और लोकेशन हटाई जा रही है...',
      step2: 'रंग, काले दाग और फफूंदी की जांच हो रही है...',
      step3: 'ताज़गी और रखने की रिपोर्ट बन रही है...',
    },
    guestAuth: {
      continueAsGuest: 'गेस्ट / छात्र मोड (बिना लॉगिन)',
      guestBadge: 'गेस्ट प्रोफ़ाइल',
      guestSignOut: 'लोकल गेस्ट प्रोफ़ाइल — बाहर निकलने के लिए दबाएं',
      orDivider: 'या',
      guestSubtitle: 'बिना किसी अकाउंट या API कुंजी के 100% मुफ़्त चलता है।',
    },
    recipesExtra: {
      searchPlaceholder: 'खाना, ताज़गी या रखने की जगह खोजें...',
      spoiledWarningTitle: 'खराब खाना मिला — इसे न पकाएं',
      spoiledWarningBody:
        'फफूंदी या सड़ा हुआ खाना पकाने से भी सुरक्षित नहीं होता। कृपया इसे खाने या पकाने के बजाय सुरक्षित फेंक दें।',
      noMatchesSearch: 'आपकी खोज से कोई सुरक्षित खाना या रेसिपी नहीं मिली।',
      keylessBadge: 'ऑफ़लाइन और बिना कुंजी रेसिपी',
    },
    recallsFallback: {
      offlineHeading: 'ताज़ा FDA सुरक्षा और रिकॉल जांच',
      foundMatchesPrefix: 'इस नाम से जुड़े हालिया FDA रिकॉल रिकॉर्ड मिले:',
      noMatchesMsg: 'अभी इस खाने के लिए कोई सक्रिय FDA रिकॉल नहीं मिला।',
      generalSafetyTip:
        'पैकेट पर ब्रांड का नाम ज़रूर देखें, खाने से ठीक पहले साफ़ ठंडे पानी से धोएं और ठंडा खाना फ्रिज (4°C से नीचे) में रखें।',
    },
    errors: {
      cameraUnavailable: 'यहाँ कैमरा उपलब्ध नहीं है। कृपया फ़ोटो अपलोड करें।',
      cameraBlocked: 'कैमरा अनुमति बंद है। आप सीधे फ़ोटो अपलोड कर सकते हैं।',
      readSampleFailed: 'चुनी हुई फ़ोटो नहीं पढ़ी जा सकी।',
      uploadFailed: 'अपलोड की गई फ़ोटो नहीं खुल सकी।',
      dropFailed: 'डाली गई फ़ोटो नहीं खुल सकी।',
      storageUpdateFailed: 'रखने के दिन अपडेट नहीं हो सके।',
      recallFailed: 'अभी सुरक्षा रिकॉल की जांच नहीं हो सकी।',
      photoEmpty: 'चुनी गई फ़ोटो फ़ाइल खाली है।',
      photoFormat: 'कृपया JPG, PNG, WebP या HEIC फ़ोटो अपलोड करें।',
      photoTooLarge: 'फ़ोटो बहुत बड़ी है (अधिकतम 12 MB)। कृपया छोटी फ़ोटो चुनें।',
      choosePhoto: 'कृपया खाने की एक फ़ोटो चुनें।',
      recipeFailed: 'अभी आसान रेसिपी लोड नहीं हो सकी।',
      assistantFailed: 'अभी फूड हेल्पर से संपर्क नहीं हो सका।',
      emailInvalid: 'कृपया सही ईमेल लिखें।',
      subscribeFailed: 'सब्सक्रिप्शन पूरा नहीं हो सका।',
      syncFailed: 'अभी बदलाव सेव नहीं हो सके।',
      guestTeamSyncNote: 'टीम को सीधा संदेश भेजने के लिए ऊपर Google से साइन इन करें।',
    },
    time: {
      justNow: 'अभी',
      minutesSuffix: 'मि पहले',
      hoursSuffix: 'घं पहले',
      daysSuffix: 'दिन पहले',
    },
    theme: {
      darkMode: 'डार्क',
      lightMode: 'लाइट',
      switchToDark: 'डार्क मोड चालू करें',
      switchToLight: 'लाइट मोड चालू करें',
    },
  },
  gu: {
    engine: {
      modeLabel: 'AI એન્જિન',
      autoOption: 'ઓટો: Gemini + ઓફલાઇન બેકઅપ',
      forceEdgeOption: 'ફક્ત ઓફલાઇન Edge મોડ',
      badgeGemini: 'Gemini વિઝન AI',
      badgeEdge: 'ઓફલાઇન Edge AI — API કી વગર',
      badgeSample: 'ઉદાહરણ',
      cachedInstant: 'તરત કેશ પરિણામ (0ms)',
    },
    loader: {
      step1: 'ફોટો નાનો કરીને લોકેશન માહિતી દૂર થાય છે...',
      step2: 'રંગ, કાળા ડાઘ અને ફૂગની તપાસ થાય છે...',
      step3: 'તાજગી અને સાચવણી રિપોર્ટ તૈયાર થાય છે...',
    },
    guestAuth: {
      continueAsGuest: 'ગેસ્ટ / વિદ્યાર્થી મોડ (લોગિન વગર)',
      guestBadge: 'ગેસ્ટ પ્રોફાઇલ',
      guestSignOut: 'લોકલ ગેસ્ટ પ્રોફાઇલ — બહાર નીકળવા ક્લિક કરો',
      orDivider: 'અથવા',
      guestSubtitle: 'કોઈ એકાઉન્ટ કે API કી વગર 100% મફત ચાલે છે.',
    },
    recipesExtra: {
      searchPlaceholder: 'ખોરાક, તાજગી અથવા મૂકવાની જગ્યા શોધો...',
      spoiledWarningTitle: 'બગડેલો ખોરાક મળ્યો — રાંધશો નહીં',
      spoiledWarningBody:
        'ફૂગ લાગેલો કે બગડેલો ખોરાક રાંધવાથી પણ સલામત બનતો નથી. કૃપા કરીને તેમાંથી વાનગી ન બનાવો અને સુરક્ષિત ફેંકી દો.',
      noMatchesSearch: 'તમારી શોધ મુજબ કોઈ સલામત ખોરાક કે રેસીપી મળી નથી.',
      keylessBadge: 'ઓફલાઇન અને મફત રેસીપી',
    },
    recallsFallback: {
      offlineHeading: 'તાજી FDA સુરક્ષા અને રિકોલ તપાસ',
      foundMatchesPrefix: 'આ ખોરાકને લગતા તાજેતરના FDA રિકોલ રેકોર્ડ મળ્યા:',
      noMatchesMsg: 'હાલમાં આ ખોરાક માટે કોઈ સક્રિય FDA રિકોલ મળ્યો નથી.',
      generalSafetyTip:
        'પેકેટ પર બ્રાન્ડનું નામ તપાસો, ખાતા પહેલાં ઠંડા પાણીથી ધોવો અને ઠંડો ખોરાક 4°C નીચે ફ્રિજમાં રાખો.',
    },
    errors: {
      cameraUnavailable: 'અહીં કેમેરો ઉપલબ્ધ નથી. કૃપા કરીને ફોટો અપલોડ કરો.',
      cameraBlocked: 'કેમેરાની મંજૂરી બંધ છે. તમે સીધો ફોટો અપલોડ કરી શકો છો.',
      readSampleFailed: 'પસંદ કરેલો ફોટો વાંચી શકાયો નહીં.',
      uploadFailed: 'અપલોડ કરેલો ફોટો ખૂલી શક્યો નહીં.',
      dropFailed: 'મૂકેલો ફોટો ખૂલી શક્યો નહીં.',
      storageUpdateFailed: 'સાચવવાના દિવસો અપડેટ થઈ શક્યા નહીં.',
      recallFailed: 'હાલ સુરક્ષા રિકોલ તપાસી શકાયા નહીં.',
      photoEmpty: 'પસંદ કરેલી ફોટો ફાઇલ ખાલી છે.',
      photoFormat: 'કૃપા કરીને JPG, PNG, WebP અથવા HEIC ફોટો અપલોડ કરો.',
      photoTooLarge: 'ફોટો ખૂબ મોટો છે (મહત્તમ 12 MB). કૃપા કરીને નાનો ફોટો પસંદ કરો.',
      choosePhoto: 'કૃપા કરીને ખોરાકનો ફોટો પસંદ કરો.',
      recipeFailed: 'હાલમાં સરળ વાનગીઓ મળી શકી નથી.',
      assistantFailed: 'હાલમાં ફૂડ હેલ્પર સુધી પહોંચી શકાયું નહીં.',
      emailInvalid: 'કૃપા કરીને સાચો ઇમેઇલ લખો.',
      subscribeFailed: 'સબ્સ્ક્રિપ્શન નિષ્ફળ ગયું.',
      syncFailed: 'હાલમાં ફેરફારો સેવ થઈ શક્યા નહીં.',
      guestTeamSyncNote: 'અમારી ટીમને સીધો મેસેજ મોકલવા ઉપર Google વડે સાઇન ઇન કરો.',
    },
    time: {
      justNow: 'હમણાં જ',
      minutesSuffix: 'મિ પહેલાં',
      hoursSuffix: 'ક પહેલાં',
      daysSuffix: 'દિ પહેલાં',
    },
    theme: {
      darkMode: 'ડાર્ક',
      lightMode: 'લાઇટ',
      switchToDark: 'ડાર્ક મોડ ચાલુ કરો',
      switchToLight: 'લાઇટ મોડ ચાલુ કરો',
    },
  },
  es: {
    engine: {
      modeLabel: 'Motor IA',
      autoOption: 'Auto: Gemini + Modo Local',
      forceEdgeOption: 'Forzar Modo Local sin Conexión',
      badgeGemini: 'Gemini Vision IA',
      badgeEdge: 'IA Local sin Conexión — Sin Clave API',
      badgeSample: 'Ejemplo',
      cachedInstant: 'Resultado instantáneo (0ms)',
    },
    loader: {
      step1: 'Comprimiendo foto y borrando datos GPS...',
      step2: 'Revisando color, manchas oscuras y moho...',
      step3: 'Preparando reporte de frescura...',
    },
    guestAuth: {
      continueAsGuest: 'Modo Invitado / Estudiante Local',
      guestBadge: 'Invitado',
      guestSignOut: 'Perfil de Invitado Local — toca para salir',
      orDivider: 'o',
      guestSubtitle: 'Funciona sin cuenta ni clave API.',
    },
    recipesExtra: {
      searchPlaceholder: 'Buscar comida, frescura o lugar...',
      spoiledWarningTitle: 'Alimento Malo Detectado — No Cocinar',
      spoiledWarningBody:
        'Cocinar comida con moho o dañada no la vuelve segura. Tírala o úsala en abono en lugar de cocinar con ella.',
      noMatchesSearch: 'No hay alimentos seguros ni recetas que coincidan.',
      keylessBadge: 'Recetas sin Clave API',
    },
    recallsFallback: {
      offlineHeading: 'Revisión FDA en Vivo (Modo Directo)',
      foundMatchesPrefix: 'Se encontraron alertas FDA recientes para:',
      noMatchesMsg: 'No se encontraron retiros FDA activos para este alimento.',
      generalSafetyTip:
        'Revisa siempre las etiquetas del empaque, lava frutas y verduras antes de comer y mantén la nevera a 4°C o menos.',
    },
    errors: {
      cameraUnavailable: 'La cámara no está disponible aquí. Sube una foto.',
      cameraBlocked: 'Se bloqueó la cámara. Puedes subir una foto directamente.',
      readSampleFailed: 'No se pudo leer la foto seleccionada.',
      uploadFailed: 'No se pudo abrir la foto subida.',
      dropFailed: 'No se pudo abrir la foto soltada.',
      storageUpdateFailed: 'No se pudieron actualizar los días.',
      recallFailed: 'No se pudieron revisar las alertas en este momento.',
      photoEmpty: 'El archivo de foto está vacío.',
      photoFormat: 'Sube una foto JPG, PNG, WebP o HEIC.',
      photoTooLarge: 'La foto supera 12 MB. Elige una más pequeña.',
      choosePhoto: 'Elige una foto de comida.',
      recipeFailed: 'No se pudieron cargar las recetas ahora.',
      assistantFailed: 'No se pudo conectar con el asistente de alimentos.',
      emailInvalid: 'Ingresa un correo válido.',
      subscribeFailed: 'No se pudo completar la suscripción.',
      syncFailed: 'No se pudieron guardar los cambios.',
      guestTeamSyncNote: 'Inicia sesión con Google arriba para escribir al equipo.',
    },
    time: {
      justNow: 'Ahora mismo',
      minutesSuffix: 'm',
      hoursSuffix: 'h',
      daysSuffix: 'd',
    },
    theme: {
      darkMode: 'Oscuro',
      lightMode: 'Claro',
      switchToDark: 'Cambiar a modo oscuro',
      switchToLight: 'Cambiar a modo claro',
    },
  },
  fr: {
    engine: {
      modeLabel: 'Moteur IA',
      autoOption: 'Auto : Gemini + Mode Hors Ligne',
      forceEdgeOption: 'Forcer Mode Hors Ligne',
      badgeGemini: 'Gemini Vision IA',
      badgeEdge: 'IA Locale Hors Ligne — Sans Clé API',
      badgeSample: 'Exemple',
      cachedInstant: 'Résultat instantané (0ms)',
    },
    loader: {
      step1: 'Compression et suppression des données GPS...',
      step2: 'Analyse de la couleur, taches et moisissures...',
      step3: 'Préparation du bilan de fraîcheur...',
    },
    guestAuth: {
      continueAsGuest: 'Mode Invité / Étudiant Local',
      guestBadge: 'Invité',
      guestSignOut: 'Profil Invité Local — cliquer pour sortir',
      orDivider: 'ou',
      guestSubtitle: 'Fonctionne sans compte Google ni clé API.',
    },
    recipesExtra: {
      searchPlaceholder: 'Chercher aliment, état ou rangement...',
      spoiledWarningTitle: 'Aliment Gâté Détecté — Ne Pas Cuisiner',
      spoiledWarningBody:
        'La cuisson ne détruit pas les toxines de moisissure. Jetez ou compostez les aliments gâtés sans les cuisiner.',
      noMatchesSearch: 'Aucun aliment sain ou recette ne correspond.',
      keylessBadge: 'Recettes sans Clé API',
    },
    recallsFallback: {
      offlineHeading: 'Vérification FDA en Direct (Mode Autonome)',
      foundMatchesPrefix: 'Rappels FDA récents trouvés pour :',
      noMatchesMsg: 'Aucun rappel FDA actif trouvé pour cet aliment.',
      generalSafetyTip:
        'Vérifiez les étiquettes, rincez les produits frais juste avant de manger et gardez le frigo à 4°C ou moins.',
    },
    errors: {
      cameraUnavailable: 'Caméra indisponible ici. Veuillez importer une photo.',
      cameraBlocked: 'Accès caméra bloqué. Importez une photo directement.',
      readSampleFailed: 'Impossible de lire cette photo.',
      uploadFailed: 'Impossible d’ouvrir la photo importée.',
      dropFailed: 'Impossible d’ouvrir la photo déposée.',
      storageUpdateFailed: 'Impossible de mettre à jour la durée.',
      recallFailed: 'Impossible de vérifier les rappels actuellement.',
      photoEmpty: 'Le fichier image est vide.',
      photoFormat: 'Utilisez une photo JPG, PNG, WebP ou HEIC.',
      photoTooLarge: 'Photo trop grande (max 12 Mo). Choisissez-en une plus petite.',
      choosePhoto: 'Veuillez choisir une photo d’aliment.',
      recipeFailed: 'Impossible de charger les recettes pour le moment.',
      assistantFailed: 'Impossible de joindre l’assistant alimentaire.',
      emailInvalid: 'Veuillez saisir une adresse e-mail valide.',
      subscribeFailed: 'Échec de l’inscription.',
      syncFailed: 'Impossible d’enregistrer les modifications.',
      guestTeamSyncNote: 'Connectez-vous avec Google en haut pour écrire à notre équipe.',
    },
    time: {
      justNow: 'À l’instant',
      minutesSuffix: 'min',
      hoursSuffix: 'h',
      daysSuffix: 'j',
    },
    theme: {
      darkMode: 'Sombre',
      lightMode: 'Clair',
      switchToDark: 'Passer en mode sombre',
      switchToLight: 'Passer en mode clair',
    },
  },
  ar: {
    engine: {
      modeLabel: 'محرك الذكاء',
      autoOption: 'تلقائي: Gemini + وضع بدون إنترنت',
      forceEdgeOption: 'الوضع المحلي بدون إنترنت',
      badgeGemini: 'Gemini Vision الذكي',
      badgeEdge: 'ذكاء محلي — بدون مفتاح API',
      badgeSample: 'مثال',
      cachedInstant: 'نتيجة فورية محفوظة (0ms)',
    },
    loader: {
      step1: 'ضغط الصورة وإزالة بيانات الموقع...',
      step2: 'فحص اللون والبقع الداكنة والعفن...',
      step3: 'تجهيز تقرير الطزاجة والحفظ...',
    },
    guestAuth: {
      continueAsGuest: 'وضع الضيف / الطالب المحلي',
      guestBadge: 'ضيف',
      guestSignOut: 'حساب ضيف محلي — اضغط للخروج',
      orDivider: 'أو',
      guestSubtitle: 'يعمل 100% بدون حساب أو مفتاح API.',
    },
    recipesExtra: {
      searchPlaceholder: 'ابحث عن طعام أو حالة أو مكان الحفظ...',
      spoiledWarningTitle: 'تم اكتشاف طعام فاسد — لا تطبخه',
      spoiledWarningBody:
        'الطهي لا يزيل سموم العفن. تخلص من الطعام الفاسد أو حوله لسماد ولا تستخدمه في الوصفات.',
      noMatchesSearch: 'لا توجد أطعمة صالحة أو وصفات مطابقة لبحثك.',
      keylessBadge: 'وصفات بدون مفتاح API',
    },
    recallsFallback: {
      offlineHeading: 'فحص تحذيرات FDA المباشر (وضع مستقل)',
      foundMatchesPrefix: 'تم العثور على تحذيرات FDA حديثة لـ:',
      noMatchesMsg: 'لا توجد تحذيرات سحب نشطة لهذا الطعام حالياً.',
      generalSafetyTip:
        'تحقق دائماً من ملصق المنتج، واغسل الخضار والفاكهة قبل الأكل مباشرة، واحفظ الطعام البارد تحت 4°C.',
    },
    errors: {
      cameraUnavailable: 'الكاميرا غير متاحة هنا. يرجى رفع صورة.',
      cameraBlocked: 'تم حظر الكاميرا. يمكنك رفع صورة مباشرة.',
      readSampleFailed: 'تعذر قراءة الصورة المختارة.',
      uploadFailed: 'تعذر فتح الصورة المرفوعة.',
      dropFailed: 'تعذر فتح الصورة المسحوبة.',
      storageUpdateFailed: 'تعذر تحديث مدة الحفظ.',
      recallFailed: 'تعذر فحص التحذيرات الآن.',
      photoEmpty: 'ملف الصورة فارغ.',
      photoFormat: 'يرجى رفع صورة بصيغة JPG أو PNG أو WebP أو HEIC.',
      photoTooLarge: 'الصورة كبيرة جداً (الحد 12 MB). اختر صورة أصغر.',
      choosePhoto: 'يرجى اختيار صورة طعام.',
      recipeFailed: 'تعذر تحميل الوصفات الآن.',
      assistantFailed: 'تعذر الوصول إلى مساعد الطعام الآن.',
      emailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.',
      subscribeFailed: 'فشل الاشتراك.',
      syncFailed: 'تعذر حفظ التغييرات الآن.',
      guestTeamSyncNote: 'سجّل الدخول بحساب Google في الأعلى لمراسلة فريقنا مباشرة.',
    },
    time: {
      justNow: 'الآن',
      minutesSuffix: 'د',
      hoursSuffix: 'س',
      daysSuffix: 'ي',
    },
    theme: {
      darkMode: 'داكن',
      lightMode: 'فاتح',
      switchToDark: 'التبديل إلى الوضع الداكن',
      switchToLight: 'التبديل إلى الوضع الفاتح',
    },
  },
};
