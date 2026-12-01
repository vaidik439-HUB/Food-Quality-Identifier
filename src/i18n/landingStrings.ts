import type { SupportedLanguage } from './translations';

export interface LandingCopy {
  nav: {
    home: string;
    foodAnalysis: string;
    howItWorks: string;
    features: string;
    aboutUs: string;
    contact: string;
    menuLabel: string;
  };
  hero: {
    headline: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    capabilityLine: string;
    visualCaption: string;
    activePreviewLabel: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: {
      number: string;
      title: string;
      description: string;
    }[];
  };
  features: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: {
      id: 'scanner' | 'pantry' | 'insights' | 'assistant' | 'barcode' | 'offline';
      title: string;
      description: string;
      actionLabel: string;
    }[];
  };
  whyUs: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: {
      title: string;
      description: string;
    }[];
    honestTitle: string;
    honestDescription: string;
    sessionItemsLabel: string;
    enginesLabel: string;
    enginesValue: string;
    languagesLabel: string;
    languagesValue: string;
  };
  categories: {
    eyebrow: string;
    title: string;
    subtitle: string;
    scanBtn: string;
    items: {
      id: string;
      title: string;
      examples: string;
      image: string;
      mode: 'photo' | 'barcode';
    }[];
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: {
      q: string;
      a: string;
    }[];
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    messagePlaceholder: string;
    submitBtn: string;
    sentMsg: string;
    invalidEmailMsg: string;
    emptyMsgError: string;
    openInboxBtn: string;
  };
  footer: {
    brandDescription: string;
    navTitle: string;
    resourcesTitle: string;
    copyright: string;
    faqLink: string;
    contactLink: string;
  };
  scannerWorkspace: {
    dropzoneTitle: string;
    dropzoneHint: string;
    dropzoneBrowse: string;
    dropzoneCamera: string;
    workspaceLabel: string;
  };
}

const EN_LANDING: LandingCopy = {
  nav: {
    home: 'Home',
    foodAnalysis: 'Food Analysis',
    howItWorks: 'How It Works',
    features: 'Features',
    aboutUs: 'About Us',
    contact: 'Contact',
    menuLabel: 'Toggle navigation menu',
  },
  hero: {
    headline: 'Know Your Food. Protect Your Health.',
    subtitle: 'AI-powered food quality analysis that helps you make smarter and safer food choices.',
    primaryCta: 'Analyze Food',
    secondaryCta: 'Explore Features',
    capabilityLine: 'Cloud Visual Screening · Open Food Facts Barcodes · Smart Expiry Pantry · 6 Languages',
    visualCaption: 'Live optical surface inspection & calibrated freshness assessment',
    activePreviewLabel: 'Active Specimen Preview',
  },
  howItWorks: {
    eyebrow: 'Workflow',
    title: 'How It Works',
    subtitle: 'Three straightforward steps from kitchen counter photo to clear freshness and storage guidance.',
    steps: [
      {
        number: '01',
        title: 'Upload food image.',
        description:
          'Drag and drop a photo, browse your gallery, or snap directly from your device camera with optional cropping and automatic EXIF metadata removal.',
      },
      {
        number: '02',
        title: 'AI analyzes the image.',
        description:
          'Your photo is inspected by Cloud Gemini Vision AI for surface texture, bruising, browning, and visible mold cues (requires verified sign-in).',
      },
      {
        number: '03',
        title: 'View the analysis results.',
        description:
          'Review food identification, freshness score, visible defect signals, calibrated confidence, storage advice, and 7-day shelf-life projections.',
      },
    ],
  },
  features: {
    eyebrow: 'Platform Capabilities',
    title: 'Key Features Built for Everyday Decisions',
    subtitle: 'Every feature below runs live inside your workspace with zero subscription fees.',
    items: [
      {
        id: 'scanner',
        title: 'AI Food Recognition',
        description:
          'Identifies fruits, vegetables, bakery loaves, greens, and everyday ingredients from photos or packaged barcodes.',
        actionLabel: 'Open Food Scanner',
      },
      {
        id: 'offline',
        title: 'Food Quality Assessment',
        description:
          'Flags visible surface bruising, oxidation discoloration, dehydration, and mold-like texture patterns with transparent confidence scores.',
        actionLabel: 'Check Visible Quality',
      },
      {
        id: 'insights',
        title: 'Freshness Insights',
        description:
          'Compares refrigerated versus room-temperature shelf life across 7 days, tracks pantry trends, and generates printable PDF quality reports.',
        actionLabel: 'View Freshness Insights',
      },
      {
        id: 'pantry',
        title: 'Smart Recommendations',
        description:
          'Tailors storage advice to your exact fridge or countertop setup, suggests rescue recipes for aging items, and checks live FDA food recalls.',
        actionLabel: 'Open Smart Pantry',
      },
      {
        id: 'barcode',
        title: 'Easy-to-Use Interface',
        description:
          'Clean bilingual and 6-language interface with audio voice readout, responsive mobile layout, and instant Light or Deep Navy Dark mode.',
        actionLabel: 'Try Barcode Lookup',
      },
      {
        id: 'assistant',
        title: 'Fast Analysis',
        description:
          '640px offscreen canvas compression, SHA-256 repeat scan caching, and built-in offline storage guides deliver fast kitchen checks.',
        actionLabel: 'Open Food Helper',
      },
    ],
  },
  whyUs: {
    eyebrow: 'About Us & Transparency',
    title: 'Why Choose Us?',
    subtitle:
      'Designed with scientific honesty: clear visual quality screening, open public nutrition data, and zero hidden costs.',
    pillars: [
      {
        title: 'Cloud Vision + Offline Pantry',
        description:
          'Combines Cloud Gemini Vision surface screening (for signed-in accounts) with offline Open Food Facts caching, preliminary FSSAI format checks, and smart expiry tracking.',
      },
      {
        title: 'Open Public Barcode Data',
        description:
          'Integrates directly with Open Food Facts to surface real ingredients, allergens, Nutri-Score, and additives from packaged food barcodes.',
      },
      {
        title: 'Privacy & Speed First',
        description:
          'Photos are resized locally before inspection, EXIF location tags are stripped on-device, and pantry storage works in IndexedDB or Firestore.',
      },
    ],
    honestTitle: 'Clear Distinction: Visual Screening vs. Lab Testing',
    honestDescription:
      'Camera images and AI models identify visible surface clues such as bruising, wilting, and surface mold. When confidence is low, we explicitly mark results Inconclusive—visual analysis never replaces microbiological or chemical food safety testing.',
    sessionItemsLabel: 'Tracked Pantry Items',
    enginesLabel: 'Analysis Engines',
    enginesValue: 'Cloud Gemini Vision + Open Catalogs',
    languagesLabel: 'Supported Languages',
    languagesValue: '6 Languages + Voice',
  },
  categories: {
    eyebrow: 'Coverage',
    title: 'Supported Food Categories',
    subtitle: 'Inspect fresh whole produce visually or scan packaged grocery barcodes.',
    scanBtn: 'Inspect Category',
    items: [
      {
        id: 'fruits',
        title: 'Fresh Fruits & Berries',
        examples: 'Avocados, strawberries, mangoes, citrus, apples, bananas',
        image: '/src/assets/images/cat_fresh_fruits_1795682469756.jpg',
        mode: 'photo',
      },
      {
        id: 'vegetables',
        title: 'Leafy Greens & Vegetables',
        examples: 'Spinach, kale, tomatoes, broccoli, bell peppers, herbs',
        image: '/src/assets/images/cat_leafy_vegetables_1795682470330.jpg',
        mode: 'photo',
      },
      {
        id: 'bakery',
        title: 'Bakery & Dairy Staples',
        examples: 'Sourdough loaves, sliced bread, cheese, eggs, cultured dairy',
        image: '/src/assets/images/cat_dairy_bakery_1795682470681.jpg',
        mode: 'photo',
      },
      {
        id: 'packaged',
        title: 'Packaged & Pantry Goods',
        examples: 'Grains, snacks, cereals, beverages via Open Food Facts barcodes',
        image: '/src/assets/images/cat_packaged_pantry_1795682471406.jpg',
        mode: 'barcode',
      },
    ],
  },
  faq: {
    eyebrow: 'Questions & Answers',
    title: 'Frequently Asked Questions',
    subtitle: 'Honest details about how Food Quality Identifier works and what its results mean.',
    items: [
      {
        q: 'Can an AI photo prove that food is 100% microbiologically safe?',
        a: 'No. Visual AI screens surface appearance—such as discoloration, softness cues, bruising, and visible mold—to help you spot warning signs. Invisible pathogens or toxins cannot be detected from a photograph; when in doubt, always discard questionable food.',
      },
      {
        q: 'Can I still use the pantry, barcode tools, and food safety guides offline?',
        a: 'Yes. Your Smart Pantry, storage guides, offline sample specimens, cached barcode lookups, and 14-digit FSSAI structure check work offline. Live Cloud AI photo scanning requires an internet connection and verified sign-in.',
      },
      {
        q: 'How does the barcode scanner identify packaged food?',
        a: 'It decodes EAN/UPC/QR barcodes using your camera or uploaded package photo and fetches verified product details—including ingredients, allergens, Nutri-Score, and NOVA processing group—from the open-source Open Food Facts database.',
      },
      {
        q: 'Are my uploaded food photos private?',
        a: 'Yes. Before inspection, images are resized to 640px on an offscreen canvas in your browser, which strips camera EXIF metadata and GPS location tags automatically.',
      },
      {
        q: 'What happens when the model is unsure about a blurry or poorly lit photo?',
        a: 'When confidence falls below threshold or image clarity is insufficient, the dashboard flags the scan as Inconclusive and prompts you to retake or crop a clearer photo instead of guessing.',
      },
      {
        q: 'Can I save my scanned foods and track spoilage over time?',
        a: 'Yes. Sign in with Google or continue locally as a guest to track items in your Smart Pantry, monitor freshness check-ins, and generate cooking rescue ideas for items nearing expiry.',
      },
    ],
  },
  contact: {
    eyebrow: 'Contact & Support',
    title: 'Questions, Feedback, or Quality Reports?',
    subtitle: 'Send a note directly to the Food Quality Identifier team or open the live Assistant & Team Inbox.',
    nameLabel: 'Your Name',
    emailLabel: 'Email Address',
    messageLabel: 'How can we help?',
    namePlaceholder: 'Alex Rivera',
    emailPlaceholder: 'you@example.com',
    messagePlaceholder: 'Tell us about your food scanning workflow or share feedback...',
    submitBtn: 'Send Message',
    sentMsg: 'Message received. Thank you for helping us improve Food Quality Identifier.',
    invalidEmailMsg: 'Please enter a valid email address.',
    emptyMsgError: 'Please enter a short message before sending.',
    openInboxBtn: 'Open Assistant & Team Inbox',
  },
  footer: {
    brandDescription:
      'AI-powered food quality screening platform combining Cloud Gemini Vision, Open Food Facts barcode lookups, transparent ingredient/additive notes, and smart expiry tracking.',
    navTitle: 'Platform',
    resourcesTitle: 'Transparency & Legal',
    copyright: 'Food Quality Identifier. Built for transparent, zero-cost food quality awareness.',
    faqLink: 'FAQ',
    contactLink: 'Contact',
  },
  scannerWorkspace: {
    dropzoneTitle: 'Drop a food photo here to inspect',
    dropzoneHint: 'Supports JPG, PNG, WebP · Auto-cropped & EXIF stripped on device',
    dropzoneBrowse: 'Choose Image',
    dropzoneCamera: 'Use Camera',
    workspaceLabel: 'Live Analysis Workspace',
  },
};

export const LANDING_STRINGS: Record<SupportedLanguage, LandingCopy> = {
  en: EN_LANDING,
  hi: {
    ...EN_LANDING,
    nav: {
      home: 'होम',
      foodAnalysis: 'फ़ूड विश्लेषण',
      howItWorks: 'यह कैसे काम करता है',
      features: 'विशेषताएँ',
      aboutUs: 'हमारे बारे में',
      contact: 'संपर्क',
      menuLabel: 'नेविगेशन मेनू खोलें',
    },
    hero: {
      headline: 'Know Your Food. Protect Your Health.',
      subtitle: 'AI-आधारित भोजन गुणवत्ता विश्लेषण जो आपको अधिक समझदार और सुरक्षित विकल्प चुनने में मदद करता है।',
      primaryCta: 'Analyze Food',
      secondaryCta: 'Explore Features',
      capabilityLine: 'क्लाउड दृश्य गुणवत्ता जांच · Open Food Facts बारकोड · स्मार्ट पेंट्री · 6 भाषाएँ',
      visualCaption: 'लाइव ऑप्टिकल सतह निरीक्षण और ताज़गी मूल्यांकन',
      activePreviewLabel: 'सक्रिय नमूना पूर्वावलोकन',
    },
    howItWorks: {
      ...EN_LANDING.howItWorks,
      title: 'यह कैसे काम करता है',
      steps: [
        { number: '01', title: 'भोजन की फ़ोटो अपलोड करें', description: 'फ़ोटो खींचें या अपलोड करें; EXIF मेटाडेटा डिवाइस पर ही हटा दिया जाता है।' },
        { number: '02', title: 'AI फ़ोटो का विश्लेषण करता है', description: 'क्लाउड Gemini Vision सतह, रंग और दिखने वाली फफूंदी या चोट की जांच करता है।' },
        { number: '03', title: 'परिणाम देखें', description: 'ताज़गी स्कोर, दृश्य दोष, आत्मविश्वास स्तर और भंडारण सलाह तुरंत देखें।' },
      ],
    },
    scannerWorkspace: {
      dropzoneTitle: 'जांच के लिए भोजन की फ़ोटो यहाँ छोड़ें',
      dropzoneHint: 'JPG, PNG, WebP समर्थित · डिवाइस पर सुरक्षित संपीड़न',
      dropzoneBrowse: 'फ़ोटो चुनें',
      dropzoneCamera: 'कैमरा खोलें',
      workspaceLabel: 'लाइव फ़ूड विश्लेषण कार्यक्षेत्र',
    },
  },
  gu: {
    ...EN_LANDING,
    nav: {
      home: 'હોમ',
      foodAnalysis: 'ફૂડ વિશ્લેષણ',
      howItWorks: 'કેવી રીતે કાર્ય કરે છે',
      features: 'સુવિધાઓ',
      aboutUs: 'અમારા વિશે',
      contact: 'સંપર્ક',
      menuLabel: 'મેનુ ખોલો',
    },
    hero: {
      headline: 'Know Your Food. Protect Your Health.',
      subtitle: 'AI-આધારિત ખાદ્ય ગુણવત્તા વિશ્લેષણ જે તમને વધુ સુરક્ષિત અને સમજદાર ખોરાક પસંદ કરવામાં મદદ કરે છે.',
      primaryCta: 'Analyze Food',
      secondaryCta: 'Explore Features',
      capabilityLine: 'ક્લાઉડ દૃશ્ય તપાસ · Open Food Facts બારકોડ · સ્માર્ટ પેન્ટ્રી · 6 ભાષાઓ',
      visualCaption: 'લાઇવ ઓપ્ટિકલ સપાટી તપાસ અને તાજગી મૂલ્યાંકન',
      activePreviewLabel: 'સક્રિય નમૂના પૂર્વાવલોકન',
    },
    scannerWorkspace: {
      dropzoneTitle: 'તપાસ માટે ખોરાકનો ફોટો અહીં મૂકો',
      dropzoneHint: 'JPG, PNG, WebP સપોર્ટેડ · ડિવાઇસ પર સુરક્ષિત કમ્પ્રેશન',
      dropzoneBrowse: 'ફોટો પસંદ કરો',
      dropzoneCamera: 'કેમેરા ખોલો',
      workspaceLabel: 'લાઇવ ફૂડ વિશ્લેષણ વર્કસ્પેસ',
    },
  },
  es: {
    ...EN_LANDING,
    nav: {
      home: 'Inicio',
      foodAnalysis: 'Análisis',
      howItWorks: 'Cómo Funciona',
      features: 'Funciones',
      aboutUs: 'Nosotros',
      contact: 'Contacto',
      menuLabel: 'Abrir menú de navegación',
    },
    hero: {
      headline: 'Know Your Food. Protect Your Health.',
      subtitle: 'Análisis de calidad alimentaria con IA para tomar decisiones más inteligentes y seguras.',
      primaryCta: 'Analyze Food',
      secondaryCta: 'Explore Features',
      capabilityLine: 'Inspección Visual Cloud · Códigos Open Food Facts · Despensa · 6 Idiomas',
      visualCaption: 'Inspección óptica en tiempo real y evaluación de frescura calibrada',
      activePreviewLabel: 'Vista Previa Activa',
    },
    scannerWorkspace: {
      dropzoneTitle: 'Arrastra o suelta una foto del alimento aquí',
      dropzoneHint: 'JPG, PNG, WebP · Compresión y eliminación de EXIF en tu dispositivo',
      dropzoneBrowse: 'Elegir Imagen',
      dropzoneCamera: 'Usar Cámara',
      workspaceLabel: 'Panel de Análisis de Alimentos',
    },
  },
  fr: {
    ...EN_LANDING,
    nav: {
      home: 'Accueil',
      foodAnalysis: 'Analyse',
      howItWorks: 'Fonctionnement',
      features: 'Fonctionnalités',
      aboutUs: 'À propos',
      contact: 'Contact',
      menuLabel: 'Ouvrir le menu',
    },
    hero: {
      headline: 'Know Your Food. Protect Your Health.',
      subtitle: 'Analyse de qualité alimentaire par IA pour des choix plus éclairés et plus sûrs.',
      primaryCta: 'Analyze Food',
      secondaryCta: 'Explore Features',
      capabilityLine: 'Inspection Visuelle Cloud · Codes-barres Open Food Facts · Garde-manger · 6 Langues',
      visualCaption: 'Inspection optique en direct et évaluation calibrée de la fraîcheur',
      activePreviewLabel: 'Aperçu Actif',
    },
    scannerWorkspace: {
      dropzoneTitle: 'Déposez une photo alimentaire ici pour l’analyser',
      dropzoneHint: 'JPG, PNG, WebP · Redimensionnement local et suppression EXIF',
      dropzoneBrowse: 'Choisir une image',
      dropzoneCamera: 'Caméra',
      workspaceLabel: 'Espace d’Analyse Alimentaire',
    },
  },
  ar: {
    ...EN_LANDING,
    nav: {
      home: 'الرئيسية',
      foodAnalysis: 'تحليل الطعام',
      howItWorks: 'كيف يعمل',
      features: 'المميزات',
      aboutUs: 'من نحن',
      contact: 'تواصل معنا',
      menuLabel: 'فتح قائمة التنقل',
    },
    hero: {
      headline: 'Know Your Food. Protect Your Health.',
      subtitle: 'تحليل جودة الطعام بالذكاء الاصطناعي لمساعدتك على اتخاذ خيارات غذائية أذكى وأكثر أماناً.',
      primaryCta: 'Analyze Food',
      secondaryCta: 'Explore Features',
      capabilityLine: 'فحص بصري · ذكاء اصطناعي محلي · باركود Open Food Facts · 6 لغات',
      visualCaption: 'فحص بصري مباشر وتقييم معاير للنضارة',
      activePreviewLabel: 'معاينة العينة النشطة',
    },
    scannerWorkspace: {
      dropzoneTitle: 'أسقط صورة الطعام هنا للفحص',
      dropzoneHint: 'يدعم JPG وPNG وWebP · إزالة بيانات EXIF على جهازك تلقائياً',
      dropzoneBrowse: 'اختر صورة',
      dropzoneCamera: 'الكاميرا',
      workspaceLabel: 'مساحة تحليل جودة الطعام',
    },
  },
};
