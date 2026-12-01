import type { SupportedLanguage } from './translations';

export interface V2LanguageStrings {
  nav: {
    business: string;
    homeMode: string;
    businessMode: string;
  };
  safety: {
    visualDisclaimer: string;
    inconclusiveTitle: string;
    inconclusiveHint: string;
    expirySafetyNotice: string;
    confidenceLabel: string;
    uncalibratedNote: string;
  };
  defects: {
    heading: string;
    bruising: string;
    discoloration: string;
    moldLike: string;
    physicalDamage: string;
    none: string;
    mild: string;
    moderate: string;
    severe: string;
  };
  crop: {
    title: string;
    subtitle: string;
    zoomLabel: string;
    rotateBtn: string;
    aspectFree: string;
    aspectSquare: string;
    aspectLandscape: string;
    retakeBtn: string;
    useFullBtn: string;
    analyzeCroppedBtn: string;
    cancelBtn: string;
  };
  scannerModes: {
    photoTab: string;
    barcodeTab: string;
    modelCacheReady: string;
    cacheModelBtn: string;
    cachingModelBtn: string;
  };
  barcode: {
    title: string;
    subtitle: string;
    startScan: string;
    stopScan: string;
    uploadBarcodePhoto: string;
    manualLabel: string;
    manualPlaceholder: string;
    lookupBtn: string;
    sampleLabel: string;
    scanningHint: string;
    notFound: string;
    apiError: string;
    decodeError: string;
    ingredientsTitle: string;
    allergensTitle: string;
    additivesTitle: string;
    labelsTitle: string;
    nutritionTitle: string;
    per100g: string;
    calories: string;
    protein: string;
    carbs: string;
    sugars: string;
    fat: string;
    salt: string;
    nutriScore: string;
    novaGroup: string;
    missingDataNote: string;
    communitySourceNote: string;
    viewOnOff: string;
    saveToPantry: string;
    savedToPantry: string;
    cachedBadge: string;
    torchOnBtn: string;
    torchOffBtn: string;
    quickAddTitle: string;
    quickAddHint: string;
    quickAddNameLabel: string;
    quickAddBrandLabel: string;
    quickAddExpiryLabel: string;
    quickAddBtn: string;
    flipCameraBtn: string;
    captureDeepScanBtn: string;
    aiReadingLabel: string;
    fssaiLookupBtn: string;
    fssaiVerifiedLabel: string;
    gs1RegistryLabel: string;
    verifyFoscosBtn: string;
    manufacturerLabel: string;
    groundingSourcesTitle: string;
    checkDigitValid: string;
    checkDigitInvalid: string;
    licenseTypeLabel: string;
    stateLabel: string;
    yearLabel: string;
    fboSerialLabel: string;
  };
  pantry2: {
    addItemBtn: string;
    editBtn: string;
    deleteConfirmBtn: string;
    listViewBtn: string;
    calendarViewBtn: string;
    filterExpiring: string;
    expiredBadge: string;
    expiringSoonBadge: string;
    freshDateBadge: string;
    daysLeft: string;
    daysAgo: string;
    purchaseDateLabel: string;
    expiryDateLabel: string;
    quantityLabel: string;
    unitLabel: string;
    zoneLabel: string;
    notesLabel: string;
    foodNameLabel: string;
    categoryLabel: string;
    brandLabel: string;
    saveItemBtn: string;
    cancelBtn: string;
    modalAddTitle: string;
    modalEditTitle: string;
    calendarEmpty: string;
    calendarNoDate: string;
    zones: {
      fridge: string;
      crisper: string;
      freezer: string;
      pantry: string;
      counter: string;
    };
  };
  knowledge: {
    quickGuidesTitle: string;
    quickGuidesSubtitle: string;
    searchPlaceholder: string;
    noMatches: string;
    askAssistantBtn: string;
  };
  insights2: {
    chartsTitle: string;
    chartsSubtitle: string;
    categoryChartTitle: string;
    statusChartTitle: string;
    downloadPdfBtn: string;
    generatingPdf: string;
    freshLabel: string;
    soonLabel: string;
    spoiledLabel: string;
    itemsLabel: string;
    avgScoreLabel: string;
  };
  businessQc: {
    title: string;
    subtitle: string;
    newInspectionTitle: string;
    itemNameLabel: string;
    categoryLabel: string;
    supplierLabel: string;
    batchCodeLabel: string;
    tempLabel: string;
    quantityKgLabel: string;
    notesLabel: string;
    checklistTitle: string;
    checkNoMold: string;
    checkNoBruising: string;
    checkPackaging: string;
    checkTemp: string;
    checkNoOdor: string;
    decisionLabel: string;
    pass: string;
    hold: string;
    reject: string;
    saveRecordBtn: string;
    exportCsvBtn: string;
    exportPdfBtn: string;
    recordsTitle: string;
    emptyRecords: string;
    totalBatches: string;
    passRate: string;
    holdCount: string;
    rejectCount: string;
  };
}

const EN: V2LanguageStrings = {
  nav: {
    business: 'Business QC',
    homeMode: 'Home Kitchen',
    businessMode: 'Business QC',
  },
  safety: {
    visualDisclaimer:
      'Visual & surface screening only. A photo check or expiry date cannot detect invisible bacteria, toxins, or chemical contamination.',
    inconclusiveTitle: 'Inconclusive Visual Check',
    inconclusiveHint:
      'Confidence is low because the item is unclear, too dark, blurry, or not clearly recognized as produce/food. Retake a close, bright photo.',
    expirySafetyNotice:
      'Never judge food safe merely because its expiry date has not passed—always check smell, texture, mold, and cold storage.',
    confidenceLabel: 'Estimated certainty',
    uncalibratedNote: 'Visual estimate',
  },
  defects: {
    heading: 'Visible Defect Signals',
    bruising: 'Bruising',
    discoloration: 'Discoloration',
    moldLike: 'Mold-Like Spots',
    physicalDamage: 'Physical Damage',
    none: 'None seen',
    mild: 'Mild',
    moderate: 'Moderate',
    severe: 'High',
  },
  crop: {
    title: 'Crop & Frame Food Photo',
    subtitle: 'Center the food closely before checking so background clutter is removed.',
    zoomLabel: 'Zoom',
    rotateBtn: 'Rotate 90°',
    aspectFree: '4:3 Frame',
    aspectSquare: '1:1 Square',
    aspectLandscape: '16:9 Wide',
    retakeBtn: 'Choose Another',
    useFullBtn: 'Use Full Photo',
    analyzeCroppedBtn: 'Crop & Analyze Food',
    cancelBtn: 'Cancel',
  },
  scannerModes: {
    photoTab: 'Food Photo AI',
    barcodeTab: 'Barcode & Packaged Food',
    modelCacheReady: 'Offline AI model ready',
    cacheModelBtn: 'Download Offline Model (~4MB)',
    cachingModelBtn: 'Loading Offline Model...',
  },
  barcode: {
    title: 'Barcode & Packaged Food Lookup',
    subtitle: 'Scan a barcode with your camera, upload a package photo, or type the number using Open Food Facts (free database).',
    startScan: 'Scan Barcode with Camera',
    stopScan: 'Stop Camera Scanner',
    uploadBarcodePhoto: 'Upload Barcode Photo',
    manualLabel: 'Barcode (EAN / UPC / GTIN) or 14-Digit FSSAI Lic. No.',
    manualPlaceholder: 'e.g. 8901491101837, 3017620422003 or FSSAI 10014022002751',
    lookupBtn: 'Lookup Product',
    sampleLabel: 'Try sample barcodes:',
    scanningHint: 'Hold barcode or FSSAI QR steady inside the green frame under good light.',
    notFound: 'Product not found in public catalogs. You can inspect its GS1/FSSAI format details or save it to Smart Pantry.',
    apiError: 'Could not reach product catalog servers right now. Check your connection and try again.',
    decodeError: 'No readable barcode spotted in that photo. Try a sharper close-up, use Capture & AI Read, or type the numbers.',
    ingredientsTitle: 'Ingredients',
    allergensTitle: 'Declared Allergens',
    additivesTitle: 'Additives & E-Numbers',
    labelsTitle: 'Labels & Certifications',
    nutritionTitle: 'Nutrition Facts',
    per100g: 'per 100g',
    calories: 'Energy',
    protein: 'Protein',
    carbs: 'Carbs',
    sugars: 'Sugars',
    fat: 'Fat',
    salt: 'Salt',
    nutriScore: 'Nutri-Score',
    novaGroup: 'NOVA Processing',
    missingDataNote: 'Partial catalog entry — some fields are missing:',
    communitySourceNote: 'Sources: Open Food Facts (Global & India), GS1 Prefix Structure, Preliminary FSSAI 14-Digit Format Decoder & Public Web Results. Always check the physical package and verify official FSSAI status on FoSCoS.',
    viewOnOff: 'View Source Record',
    saveToPantry: 'Save to Smart Pantry',
    savedToPantry: 'Saved to Pantry',
    cachedBadge: 'Offline Cached',
    torchOnBtn: 'Flashlight On',
    torchOffBtn: 'Flashlight Off',
    quickAddTitle: 'Barcode Scanned — Add to Smart Pantry',
    quickAddHint: 'This barcode was read cleanly, though no public database has this local/new product yet. Enter or confirm its name below to save and track expiry.',
    quickAddNameLabel: 'Product Name',
    quickAddBrandLabel: 'Brand / Company (optional)',
    quickAddExpiryLabel: 'Expiry / Best-Before',
    quickAddBtn: 'Save Scanned Barcode',
    flipCameraBtn: 'Flip Camera',
    captureDeepScanBtn: 'Capture & AI Read Label',
    aiReadingLabel: 'Reading barcode, brand & FSSAI Lic. No. with AI...',
    fssaiLookupBtn: 'Check FSSAI No.',
    fssaiVerifiedLabel: 'Preliminary FSSAI 14-Digit Format Check (Not Official Verification)',
    gs1RegistryLabel: 'GS1 Barcode Structure & Prefix',
    verifyFoscosBtn: 'Check Official Licence Status on FSSAI FoSCoS Portal',
    manufacturerLabel: 'Manufacturer / Packer',
    groundingSourcesTitle: 'Public Web Sources (Verify Official Label Independently)',
    checkDigitValid: 'Valid Check Digit',
    checkDigitInvalid: 'Check Digit Mismatch',
    licenseTypeLabel: 'License Tier',
    stateLabel: 'State / UT',
    yearLabel: 'Reg. Year',
    fboSerialLabel: 'FBO Serial',
  },
  pantry2: {
    addItemBtn: 'Add Food',
    editBtn: 'Edit',
    deleteConfirmBtn: 'Remove',
    listViewBtn: 'List View',
    calendarViewBtn: 'Expiry Calendar',
    filterExpiring: 'Expiring ≤ 3d',
    expiredBadge: 'Past Date',
    expiringSoonBadge: 'Use Soon',
    freshDateBadge: 'On Track',
    daysLeft: 'd left',
    daysAgo: 'd past',
    purchaseDateLabel: 'Bought On',
    expiryDateLabel: 'Best-Before / Expiry',
    quantityLabel: 'Quantity',
    unitLabel: 'Unit',
    zoneLabel: 'Storage Zone',
    notesLabel: 'Notes',
    foodNameLabel: 'Food Name',
    categoryLabel: 'Category',
    brandLabel: 'Brand (optional)',
    saveItemBtn: 'Save Item',
    cancelBtn: 'Cancel',
    modalAddTitle: 'Add Food to Smart Pantry',
    modalEditTitle: 'Edit Pantry Item & Expiry',
    calendarEmpty: 'No items match this expiry view.',
    calendarNoDate: 'No Expiry Date Set',
    zones: {
      fridge: 'Fridge (4°C)',
      crisper: 'Crisper Drawer (2°C)',
      freezer: 'Freezer (-18°C)',
      pantry: 'Dry Pantry (20°C)',
      counter: 'Countertop (21°C)',
    },
  },
  knowledge: {
    quickGuidesTitle: 'Offline Kitchen & Food Safety Guides',
    quickGuidesSubtitle: 'Works with zero paid APIs — tap any guide to view storage, labels, defects, and hygiene rules.',
    searchPlaceholder: 'Search guides (e.g. mold, milk, best-before, fridge)...',
    noMatches: 'No offline guides matched that keyword.',
    askAssistantBtn: 'Send Question to Helper',
  },
  insights2: {
    chartsTitle: 'Visual Analytics & Waste Trends',
    chartsSubtitle: 'Interactive breakdown by category and freshness state.',
    categoryChartTitle: 'Average Freshness by Food Type',
    statusChartTitle: 'Inventory Health Mix',
    downloadPdfBtn: 'Download PDF Report',
    generatingPdf: 'Creating PDF...',
    freshLabel: 'Peak Fresh',
    soonLabel: 'Use Soon',
    spoiledLabel: 'Spoiled / Low',
    itemsLabel: 'Items',
    avgScoreLabel: 'Avg Score',
  },
  businessQc: {
    title: 'Business & Kitchen Receiving QC',
    subtitle: 'Log incoming produce/food batches, check receiving temperature, record visual defects, and export CSV/PDF inspection sheets.',
    newInspectionTitle: 'Log Batch Inspection',
    itemNameLabel: 'Item / Lot Name',
    categoryLabel: 'Category',
    supplierLabel: 'Supplier / Farm',
    batchCodeLabel: 'Lot / Batch #',
    tempLabel: 'Received Temp (°C)',
    quantityKgLabel: 'Batch Weight (kg)',
    notesLabel: 'Inspector Notes',
    checklistTitle: '5-Point Visual & Hygiene Check',
    checkNoMold: 'No visible mold or slime',
    checkNoBruising: 'No severe bruising or rot',
    checkPackaging: 'Clean & intact packaging/crates',
    checkTemp: 'Within safe receiving temperature',
    checkNoOdor: 'No sour or off-odor noted',
    decisionLabel: 'Batch Decision',
    pass: 'Pass',
    hold: 'Hold',
    reject: 'Reject',
    saveRecordBtn: 'Save QC Inspection',
    exportCsvBtn: 'Export CSV',
    exportPdfBtn: 'Download QC PDF',
    recordsTitle: 'Recent Batch Inspections',
    emptyRecords: 'No batch inspections recorded yet. Log your first incoming food check above.',
    totalBatches: 'Batches Checked',
    passRate: 'Pass Rate',
    holdCount: 'On Hold',
    rejectCount: 'Rejected',
  },
};

const HI: V2LanguageStrings = {
  nav: {
    business: 'बिज़नेस QC',
    homeMode: 'घर की रसोई',
    businessMode: 'बिज़नेस QC',
  },
  safety: {
    visualDisclaimer:
      'यह केवल बाहरी फोटो जांच है। कोई भी फोटो या एक्सपायरी तारीख छिपे बैक्टीरिया, ज़हर या केमिकल मिलावट की पक्की जांच नहीं कर सकती।',
    inconclusiveTitle: 'अस्पष्ट फोटो — दोबारा जांचें',
    inconclusiveHint:
      'फोटो धुंधली, कम रोशनी में या खाने की चीज़ साफ न दिखने से नतीजा पक्का नहीं है। पास से और साफ रोशनी में फोटो लें।',
    expirySafetyNotice:
      'सिर्फ इसलिए खाना सुरक्षित न मानें कि तारीख बाकी है — गंध, बनावट, फफूंदी और फ्रिज का तापमान हमेशा जांचें।',
    confidenceLabel: 'अनुमानित विश्वास',
    uncalibratedNote: 'बाहरी दृश्य अनुमान',
  },
  defects: {
    heading: 'दिखने वाले दोष संकेत',
    bruising: 'दबे / चोट के निशान',
    discoloration: 'रंग बदलना',
    moldLike: 'फफूंदी जैसे धब्बे',
    physicalDamage: 'बाहरी टूट-फूट',
    none: 'नहीं दिखा',
    mild: 'हल्का',
    moderate: 'मध्यम',
    severe: 'ज़्यादा',
  },
  crop: {
    title: 'फोटो क्रॉप और फ्रेम करें',
    subtitle: 'सटीक जांच के लिए खाने को बीच में लाएं ताकि आसपास की चीज़ें हट जाएं।',
    zoomLabel: 'ज़ूम',
    rotateBtn: '90° घुमाएं',
    aspectFree: '4:3 फ्रेम',
    aspectSquare: '1:1 चौकोर',
    aspectLandscape: '16:9 चौड़ा',
    retakeBtn: 'दूसरी फोटो चुनें',
    useFullBtn: 'पूरी फोटो उपयोग करें',
    analyzeCroppedBtn: 'क्रॉप करके जांचें',
    cancelBtn: 'रद्द करें',
  },
  scannerModes: {
    photoTab: 'फोटो AI जांच',
    barcodeTab: 'बारकोड और पैकेट जांच',
    modelCacheReady: 'ऑफ़लाइन AI मॉडल तैयार',
    cacheModelBtn: 'ऑफ़लाइन मॉडल सेव करें (~4MB)',
    cachingModelBtn: 'मॉडल लोड हो रहा है...',
  },
  barcode: {
    title: 'बारकोड और पैकेट फूड जानकारी',
    subtitle: 'कैमरे से बारकोड स्कैन करें, फोटो अपलोड करें, या नंबर लिखें (Open Food Facts मुफ्त डेटाबेस)।',
    startScan: 'कैमरे से बारकोड स्कैन करें',
    stopScan: 'कैमरा बंद करें',
    uploadBarcodePhoto: 'बारकोड फोटो अपलोड करें',
    manualLabel: 'बारकोड नंबर (EAN / UPC) या 14-अंकों का FSSAI लाइसेंस नं.',
    manualPlaceholder: 'जैसे 8901491101837 या FSSAI 10014022002751',
    lookupBtn: 'प्रोडक्ट खोजें',
    sampleLabel: 'नमूना बारकोड आज़माएं:',
    scanningHint: 'अच्छी रोशनी में बारकोड या FSSAI QR को हरे फ्रेम के अंदर स्थिर रखें।',
    notFound: 'यह प्रोडक्ट पब्लिक डेटाबेस में नहीं मिला। आप इसकी GS1/FSSAI जांच देख सकते हैं या स्मार्ट पेंट्री में जोड़ सकते हैं।',
    apiError: 'अभी प्रोडक्ट डेटाबेस से जुड़ नहीं पाए। इंटरनेट जांचें और दोबारा कोशिश करें।',
    decodeError: 'फोटो में बारकोड पढ़ा नहीं जा सका। पास से साफ फोटो लें, "फोटो से AI रीड" दबाएं, या नंबर लिखें।',
    ingredientsTitle: 'सामग्री (Ingredients)',
    allergensTitle: 'एलर्जी चेतावनी (Allergens)',
    additivesTitle: 'एडिटिव्स व रंग',
    labelsTitle: 'लेबल और सर्टिफिकेट',
    nutritionTitle: 'पोषण जानकारी',
    per100g: 'प्रति 100g',
    calories: 'ऊर्जा',
    protein: 'प्रोटीन',
    carbs: 'कार्बोहाइड्रेट',
    sugars: 'शक्कर',
    fat: 'वसा',
    salt: 'नमक',
    nutriScore: 'Nutri-Score',
    novaGroup: 'NOVA प्रोसेसिंग',
    missingDataNote: 'अधूरी एंट्री — कुछ जानकारी यहाँ उपलब्ध नहीं है:',
    communitySourceNote: 'स्रोत: Open Food Facts (Global व India), GS1 संरचना, प्रारंभिक FSSAI 14-अंक फॉर्मेट जांच व पब्लिक वेब खोज। एलर्जी व आधिकारिक लाइसेंस स्थिति के लिए FoSCoS और असली पैकेट देखें।',
    viewOnOff: 'मूल रिकॉर्ड देखें',
    saveToPantry: 'स्मार्ट पेंट्री में सेव करें',
    savedToPantry: 'पेंट्री में सेव हो गया',
    cachedBadge: 'ऑफ़लाइन सेव',
    torchOnBtn: 'फ्लैशलाइट चालू',
    torchOffBtn: 'फ्लैशलाइट बंद',
    quickAddTitle: 'बारकोड स्कैन हो गया — पेंट्री में जोड़ें',
    quickAddHint: 'बारकोड नंबर साफ पढ़ा गया है, लेकिन यह लोकल/नया प्रोडक्ट अभी मुफ्त डेटाबेस में नहीं है। एक्सपायरी ट्रैक करने के लिए नाम लिखकर सेव करें।',
    quickAddNameLabel: 'प्रोडक्ट का नाम',
    quickAddBrandLabel: 'ब्रांड / कंपनी (वैकल्पिक)',
    quickAddExpiryLabel: 'एक्सपायरी तारीख',
    quickAddBtn: 'स्कैन बारकोड सेव करें',
    flipCameraBtn: 'कैमरा बदलें',
    captureDeepScanBtn: 'फोटो खींचकर AI से पढ़ें',
    aiReadingLabel: 'AI से बारकोड, ब्रांड और FSSAI नंबर पढ़ा जा रहा है...',
    fssaiLookupBtn: 'FSSAI नंबर जांचें',
    fssaiVerifiedLabel: 'प्रारंभिक FSSAI 14-अंक फॉर्मेट जांच (आधिकारिक सत्यापन नहीं)',
    gs1RegistryLabel: 'GS1 बारकोड संरचना व प्रीफिक्स',
    verifyFoscosBtn: 'आधिकारिक स्थिति FSSAI FoSCoS पोर्टल पर जांचें',
    manufacturerLabel: 'निर्माता / पैकर',
    groundingSourcesTitle: 'पब्लिक वेब स्रोत (पैकेट से स्वतंत्र पुष्टि करें)',
    checkDigitValid: 'सही चेक डिजिट',
    checkDigitInvalid: 'चेक डिजिट असंगत',
    licenseTypeLabel: 'लाइसेंस प्रकार',
    stateLabel: 'राज्य / क्षेत्र',
    yearLabel: 'पंजीकरण वर्ष',
    fboSerialLabel: 'FBO क्रमांक',
  },
  pantry2: {
    addItemBtn: 'खाना जोड़ें',
    editBtn: 'बदलें',
    deleteConfirmBtn: 'हटाएं',
    listViewBtn: 'लिस्ट देखें',
    calendarViewBtn: 'एक्सपायरी कैलेंडर',
    filterExpiring: '3 दिन में खराब',
    expiredBadge: 'तारीख बीत गई',
    expiringSoonBadge: 'जल्दी खाएं',
    freshDateBadge: 'ठीक समय',
    daysLeft: 'दिन बाकी',
    daysAgo: 'दिन बीते',
    purchaseDateLabel: 'खरीद की तारीख',
    expiryDateLabel: 'एक्सपायरी / बेस्ट-बिफोर',
    quantityLabel: 'मात्रा',
    unitLabel: 'इकाई',
    zoneLabel: 'रखने की जगह',
    notesLabel: 'नोट्स',
    foodNameLabel: 'खाने का नाम',
    categoryLabel: 'श्रेणी',
    brandLabel: 'ब्रांड (वैकल्पिक)',
    saveItemBtn: 'सेव करें',
    cancelBtn: 'रद्द करें',
    modalAddTitle: 'पेंट्री में नया खाना जोड़ें',
    modalEditTitle: 'मात्रा और एक्सपायरी बदलें',
    calendarEmpty: 'इस दृश्य में कोई आइटम नहीं है।',
    calendarNoDate: 'एक्सपायरी तारीख नहीं लिखी',
    zones: {
      fridge: 'फ्रिज (4°C)',
      crisper: 'सब्ज़ी दराज (2°C)',
      freezer: 'फ्रीज़र (-18°C)',
      pantry: 'सूखी अलमारी (20°C)',
      counter: 'कमरे में बाहर (21°C)',
    },
  },
  knowledge: {
    quickGuidesTitle: 'ऑफ़लाइन रसोई और फूड सेफ्टी गाइड',
    quickGuidesSubtitle: 'बिना किसी पेड API के काम करता है — स्टोरेज, एक्सपायरी लेबल, और फफूंदी नियम पढ़ें।',
    searchPlaceholder: 'गाइड खोजें (जैसे फफूंदी, दूध, एक्सपायरी, फ्रिज)...',
    noMatches: 'इस शब्द से जुड़ी गाइड नहीं मिली।',
    askAssistantBtn: 'सहायक से पूछें',
  },
  insights2: {
    chartsTitle: 'ताज़गी चार्ट और बचत विश्लेषण',
    chartsSubtitle: 'खाने के प्रकार और ताज़गी के हिसाब से स्पष्ट ग्राफ़।',
    categoryChartTitle: 'प्रकार के अनुसार औसत ताज़गी',
    statusChartTitle: 'पेंट्री की स्थिति',
    downloadPdfBtn: 'PDF रिपोर्ट डाउनलोड करें',
    generatingPdf: 'PDF बन रहा है...',
    freshLabel: 'बिल्कुल ताज़ा',
    soonLabel: 'जल्दी उपयोग करें',
    spoiledLabel: 'खराब / कम स्कोर',
    itemsLabel: 'आइटम',
    avgScoreLabel: 'औसत स्कोर',
  },
  businessQc: {
    title: 'बिज़नेस और किचन QC जांच',
    subtitle: 'आने वाले माल के बैच, सप्लायर, तापमान (°C) और बाहरी जांच का रिकॉर्ड रखें तथा CSV/PDF रिपोर्ट निकालें।',
    newInspectionTitle: 'नया बैच दर्ज करें',
    itemNameLabel: 'आइटम का नाम',
    categoryLabel: 'श्रेणी',
    supplierLabel: 'सप्लायर / फार्म',
    batchCodeLabel: 'बैच / लॉट नंबर',
    tempLabel: 'तापमान (°C)',
    quantityKgLabel: 'वज़न (kg)',
    notesLabel: 'जांच टिप्पणी',
    checklistTitle: '5-बिंदु स्वच्छता व गुणवत्ता जांच',
    checkNoMold: 'कोई फफूंदी या चिकनापन नहीं',
    checkNoBruising: 'ज़्यादा चोट या सड़न नहीं',
    checkPackaging: 'पैकिंग साफ़ और सुरक्षित है',
    checkTemp: 'सही ठंडे तापमान पर प्राप्त',
    checkNoOdor: 'कोई खराब या खट्टी गंध नहीं',
    decisionLabel: 'बैच निर्णय',
    pass: 'पास (Pass)',
    hold: 'रोकें (Hold)',
    reject: 'अस्वीकार (Reject)',
    saveRecordBtn: 'QC रिकॉर्ड सेव करें',
    exportCsvBtn: 'CSV डाउनलोड',
    exportPdfBtn: 'QC PDF डाउनलोड',
    recordsTitle: 'हाल के बैच रिकॉर्ड',
    emptyRecords: 'अभी कोई बैच रिकॉर्ड नहीं है। ऊपर पहला बैच जोड़ें।',
    totalBatches: 'कुल बैच',
    passRate: 'पास प्रतिशत',
    holdCount: 'होल्ड पर',
    rejectCount: 'अस्वीकृत',
  },
};

const GU: V2LanguageStrings = {
  nav: {
    business: 'બિઝનેસ QC',
    homeMode: 'ઘરનું રસોડું',
    businessMode: 'બિઝનેસ QC',
  },
  safety: {
    visualDisclaimer:
      'આ માત્ર બાહ્ય ફોટો તપાસ છે. કોઈ ફોટો કે એક્સપાયરી તારીખ અદ્રશ્ય બેક્ટેરિયા, ઝેર કે કેમિકલ ભેળસેળની ખાતરી આપી શકતી નથી.',
    inconclusiveTitle: 'અસ્પષ્ટ ફોટો — ફરી તપાસો',
    inconclusiveHint:
      'ફોટો ઝાંખો, અંધારાવાળો અથવા ખોરાક સ્પષ્ટ ન દેખાતો હોવાથી પરિણામ અનિશ્ચિત છે. નજીકથી અને પૂરતા અજવાળામાં ફોટો પાડો.',
    expirySafetyNotice:
      'ફક્ત એક્સપાયરી તારીખ બાકી હોવાથી ખોરાક સલામત ન માનો — હંમેશા ગંધ, રંગ, ફૂગ અને ઠંડક તપાસો.',
    confidenceLabel: 'અંદાજિત ચોકસાઈ',
    uncalibratedNote: 'દ્રશ્ય અંદાજ',
  },
  defects: {
    heading: 'દેખાતી ખામીના સંકેતો',
    bruising: 'દબાયેલા ડાઘ',
    discoloration: 'રંગ બદલાવો',
    moldLike: 'ફૂગ જેવા ડાઘ',
    physicalDamage: 'બાહ્ય નુકસાન',
    none: 'નથી દેખાતું',
    mild: 'હળવું',
    moderate: 'મધ્યમ',
    severe: 'વધારે',
  },
  crop: {
    title: 'ફોટો ક્રોપ અને ફ્રેમ કરો',
    subtitle: 'વધુ સારી તપાસ માટે ખોરાકને વચ્ચે રાખો જેથી આજુબાજુની વધારાની વસ્તુ દૂર થાય.',
    zoomLabel: 'ઝૂમ',
    rotateBtn: '90° ફેરવો',
    aspectFree: '4:3 ફ્રેમ',
    aspectSquare: '1:1 ચોરસ',
    aspectLandscape: '16:9 પહોળો',
    retakeBtn: 'બીજો ફોટો પસંદ કરો',
    useFullBtn: 'આખો ફોટો વાપરો',
    analyzeCroppedBtn: 'ક્રોપ કરીને તપાસો',
    cancelBtn: 'રદ કરો',
  },
  scannerModes: {
    photoTab: 'ફોટો AI તપાસ',
    barcodeTab: 'બારકોડ અને પેકેટ તપાસ',
    modelCacheReady: 'ઓફલાઇન AI મોડલ તૈયાર',
    cacheModelBtn: 'ઓફલાઇન મોડલ સાચવો (~4MB)',
    cachingModelBtn: 'મોડલ લોડ થઈ રહ્યું છે...',
  },
  barcode: {
    title: 'બારકોડ અને પેકેટ ફૂડ માહિતી',
    subtitle: 'કેમેરાથી બારકોડ સ્કેન કરો, ફોટો અપલોડ કરો અથવા નંબર લખો (Open Food Facts મફત ડેટાબેઝ).',
    startScan: 'કેમેરાથી બારકોડ સ્કેન કરો',
    stopScan: 'કેમેરા બંધ કરો',
    uploadBarcodePhoto: 'બારકોડ ફોટો અપલોડ કરો',
    manualLabel: 'બારકોડ નંબર (EAN / UPC) અથવા 14-અંકનો FSSAI લાઇસન્સ નં.',
    manualPlaceholder: 'દા.ત. 8901491101837 અથવા FSSAI 10014022002751',
    lookupBtn: 'પ્રોડક્ટ શોધો',
    sampleLabel: 'નમૂના બારકોડ અજમાવો:',
    scanningHint: 'સારા અજવાળામાં બારકોડ અથવા FSSAI QR ને લીલી ફ્રેમની અંદર સ્થિર રાખો.',
    notFound: 'આ પ્રોડક્ટ પબ્લિક ડેટાબેઝમાં મળ્યું નથી. તમે તેની GS1/FSSAI વિગત જોઈ શકો છો અથવા સ્માર્ટ પેન્ટ્રીમાં ઉમેરી શકો છો.',
    apiError: 'હાલ પ્રોડક્ટ ડેટાબેઝ સાથે જોડાઈ શકાયું નથી. ઇન્ટરનેટ તપાસો અને ફરી પ્રયાસ કરો.',
    decodeError: 'ફોટોમાં બારકોડ વાંચી શકાયો નહીં. નજીકથી સ્પષ્ટ ફોટો લો, AI રીડ વાપરો અથવા નંબર લખો.',
    ingredientsTitle: 'ઘટકો (Ingredients)',
    allergensTitle: 'એલર્જી ચેતવણી (Allergens)',
    additivesTitle: 'એડિટિવ્સ અને રંગ',
    labelsTitle: 'લેબલ અને પ્રમાણપત્ર',
    nutritionTitle: 'પોષણ માહિતી',
    per100g: 'પ્રતિ 100g',
    calories: 'કેલરી / ઊર્જા',
    protein: 'પ્રોટીન',
    carbs: 'કાર્બ્સ',
    sugars: 'ખાંડ',
    fat: 'ચરબી',
    salt: 'મીઠું',
    nutriScore: 'Nutri-Score',
    novaGroup: 'NOVA પ્રોસેસિંગ',
    missingDataNote: 'અધૂરી માહિતી — અમુક વિગત ઉપલબ્ધ નથી:',
    communitySourceNote: 'સ્ત્રોત: Open Food Facts (Global અને India), GS1 રચના, પ્રાથમિક FSSAI 14-અંક ફોર્મેટ તપાસ અને જાહેર વેબ પરિણામો. એલર્જી તથા સત્તાવાર લાઇસન્સ માટે FoSCoS અને અસલી પેકેટ ચકાસો.',
    viewOnOff: 'મૂળ રેકોર્ડ જુઓ',
    saveToPantry: 'સ્માર્ટ પેન્ટ્રીમાં સાચવો',
    savedToPantry: 'પેન્ટ્રીમાં સાચવાયું',
    cachedBadge: 'ઓફલાઇન સેવ',
    torchOnBtn: 'ફ્લેશલાઇટ ચાલુ',
    torchOffBtn: 'ફ્લેશલાઇટ બંધ',
    quickAddTitle: 'બારકોડ સ્કેન થયો — પેન્ટ્રીમાં ઉમેરો',
    quickAddHint: 'બારકોડ નંબર બરાબર વંચાયો છે, પરંતુ આ સ્થાનિક/નવું પ્રોડક્ટ હજી જાહેર ડેટાબેઝમાં નથી. એક્સપાયરી ટ્રેક કરવા નીચે નામ લખીને સાચવો.',
    quickAddNameLabel: 'પ્રોડક્ટનું નામ',
    quickAddBrandLabel: 'બ્રાન્ડ / કંપની (મરજિયાત)',
    quickAddExpiryLabel: 'એક્સપાયરી તારીખ',
    quickAddBtn: 'સ્કેન બારકોડ સાચવો',
    flipCameraBtn: 'કેમેરા ફેરવો',
    captureDeepScanBtn: 'ફોટો પાડી AI થી વાંચો',
    aiReadingLabel: 'AI વડે બારકોડ, બ્રાન્ડ અને FSSAI નંબર વાંચી રહ્યા છીએ...',
    fssaiLookupBtn: 'FSSAI નંબર તપાસો',
    fssaiVerifiedLabel: 'પ્રાથમિક FSSAI 14-અંક ફોર્મેટ તપાસ (સત્તાવાર ચકાસણી નથી)',
    gs1RegistryLabel: 'GS1 બારકોડ માળખું અને પ્રિફિક્સ',
    verifyFoscosBtn: 'સત્તાવાર સ્થિતિ FSSAI FoSCoS પોર્ટલ પર તપાસો',
    manufacturerLabel: 'ઉત્પાદક / પેકર',
    groundingSourcesTitle: 'જાહેર વેબ સ્ત્રોતો (અસલી પેકેટ પરથી ચકાસો)',
    checkDigitValid: 'સાચો ચેક ડિજિટ',
    checkDigitInvalid: 'ચેક ડિજિટ મેળ ખાતો નથી',
    licenseTypeLabel: 'લાઇસન્સ પ્રકાર',
    stateLabel: 'રાજ્ય / વિસ્તાર',
    yearLabel: 'નોંધણી વર્ષ',
    fboSerialLabel: 'FBO નંબર',
  },
  pantry2: {
    addItemBtn: 'ખોરાક ઉમેરો',
    editBtn: 'ફેરફાર',
    deleteConfirmBtn: 'દૂર કરો',
    listViewBtn: 'લિસ્ટ જુઓ',
    calendarViewBtn: 'એક્સપાયરી કેલેન્ડર',
    filterExpiring: '3 દિવસમાં પૂરું',
    expiredBadge: 'તારીખ વીતી',
    expiringSoonBadge: 'જલ્દી વાપરો',
    freshDateBadge: 'સમય છે',
    daysLeft: 'દિવસ બાકી',
    daysAgo: 'દિવસ વીત્યા',
    purchaseDateLabel: 'ખરીદીની તારીખ',
    expiryDateLabel: 'એક્સપાયરી / બેસ્ટ-બિફોર',
    quantityLabel: 'જથ્થો',
    unitLabel: 'એકમ',
    zoneLabel: 'રાખવાની જગ્યા',
    notesLabel: 'નોંધ',
    foodNameLabel: 'ખોરાકનું નામ',
    categoryLabel: 'પ્રકાર',
    brandLabel: 'બ્રાન્ડ (મરજિયાત)',
    saveItemBtn: 'સાચવો',
    cancelBtn: 'રદ કરો',
    modalAddTitle: 'પેન્ટ્રીમાં નવો ખોરાક ઉમેરો',
    modalEditTitle: 'જથ્થો અને એક્સપાયરી બદલો',
    calendarEmpty: 'આ વિભાગમાં કોઈ વસ્તુ નથી.',
    calendarNoDate: 'એક્સપાયરી તારીખ લખી નથી',
    zones: {
      fridge: 'ફ્રિજ (4°C)',
      crisper: 'શાકભાજીનું ખાનું (2°C)',
      freezer: 'ફ્રીઝર (-18°C)',
      pantry: 'સૂકી અભરાઈ (20°C)',
      counter: 'રૂમમાં બહાર (21°C)',
    },
  },
  knowledge: {
    quickGuidesTitle: 'ઓફલાઇન રસોડું અને ફૂડ સેફ્ટી ગાઇડ',
    quickGuidesSubtitle: 'કોઈ પેઇડ API વગર ચાલે છે — સ્ટોરેજ, એક્સપાયરી લેબલ અને ફૂગના નિયમો વાંચો.',
    searchPlaceholder: 'ગાઇડ શોધો (દા.ત. ફૂગ, દૂધ, એક્સપાયરી, ફ્રિજ)...',
    noMatches: 'આ શબ્દ માટે કોઈ ગાઇડ મળી નથી.',
    askAssistantBtn: 'સહાયકને પૂછો',
  },
  insights2: {
    chartsTitle: 'તાજગી ગ્રાફ અને બચત વિશ્લેષણ',
    chartsSubtitle: 'ખોરાકના પ્રકાર અને તાજગી મુજબ સરળ ચાર્ટ.',
    categoryChartTitle: 'પ્રકાર મુજબ સરેરાશ તાજગી',
    statusChartTitle: 'પેન્ટ્રીની સ્થિતિ',
    downloadPdfBtn: 'PDF રિપોર્ટ ડાઉનલોડ કરો',
    generatingPdf: 'PDF બની રહ્યું છે...',
    freshLabel: 'એકદમ તાજું',
    soonLabel: 'જલ્દી વાપરો',
    spoiledLabel: 'ખરાબ / ઓછો સ્કોર',
    itemsLabel: 'વસ્તુઓ',
    avgScoreLabel: 'સરેરાશ સ્કોર',
  },
  businessQc: {
    title: 'બિઝનેસ અને કિચન QC તપાસ',
    subtitle: 'આવતા માલના બેચ, સપ્લાયર, તાપમાન (°C) અને ગુણવત્તા તપાસ નોંધો તથા CSV/PDF રિપોર્ટ ડાઉનલોડ કરો.',
    newInspectionTitle: 'નવો બેચ નોંધો',
    itemNameLabel: 'વસ્તુનું નામ',
    categoryLabel: 'પ્રકાર',
    supplierLabel: 'સપ્લાયર / ફાર્મ',
    batchCodeLabel: 'બેચ / લોટ નંબર',
    tempLabel: 'તાપમાન (°C)',
    quantityKgLabel: 'વજન (kg)',
    notesLabel: 'તપાસ નોંધ',
    checklistTitle: '5-મુદ્દાની સ્વચ્છતા અને ગુણવત્તા તપાસ',
    checkNoMold: 'કોઈ ફૂગ કે ચીકાશ નથી',
    checkNoBruising: 'વધારે દબાયેલું કે સડેલું નથી',
    checkPackaging: 'પેકિંગ ચોખ્ખું અને અખંડ છે',
    checkTemp: 'યોગ્ય ઠંડા તાપમાને મળેલ છે',
    checkNoOdor: 'કોઈ ખરાબ કે ખાટી વાસ નથી',
    decisionLabel: 'બેચ નિર્ણય',
    pass: 'પાસ (Pass)',
    hold: 'રોકો (Hold)',
    reject: 'રદ (Reject)',
    saveRecordBtn: 'QC રેકોર્ડ સાચવો',
    exportCsvBtn: 'CSV ડાઉનલોડ',
    exportPdfBtn: 'QC PDF ડાઉનલોડ',
    recordsTitle: 'તાજેતરના બેચ રેકોર્ડ',
    emptyRecords: 'હજુ સુધી કોઈ બેચ નોંધાયો નથી. ઉપર પહેલી તપાસ ઉમેરો.',
    totalBatches: 'કુલ બેચ',
    passRate: 'પાસ ટકાવારી',
    holdCount: 'હોલ્ડ પર',
    rejectCount: 'રદ થયેલ',
  },
};

const ES: V2LanguageStrings = {
  ...EN,
  nav: { business: 'QC Comercial', homeMode: 'Cocina Hogar', businessMode: 'QC Comercial' },
  safety: {
    visualDisclaimer:
      'Solo evaluación visual superficial. Una foto o fecha de caducidad no detecta bacterias invisibles, toxinas ni contaminación química.',
    inconclusiveTitle: 'Resultado Visual No Concluyente',
    inconclusiveHint:
      'La confianza es baja porque la foto está borrosa, oscura o no muestra claramente el alimento. Toma otra foto más cerca y con buena luz.',
    expirySafetyNotice:
      'Nunca asumas que un alimento es seguro solo por la fecha: revisa olor, textura, moho y refrigeración.',
    confidenceLabel: 'Certeza estimada',
    uncalibratedNote: 'Estimación visual',
  },
  crop: {
    ...EN.crop,
    title: 'Recortar Foto del Alimento',
    subtitle: 'Centra el alimento para eliminar el fondo antes de analizar.',
    analyzeCroppedBtn: 'Recortar y Analizar',
    useFullBtn: 'Usar Foto Completa',
    retakeBtn: 'Elegir Otra',
    cancelBtn: 'Cancelar',
  },
  scannerModes: {
    ...EN.scannerModes,
    photoTab: 'Foto Alimento IA',
    barcodeTab: 'Código de Barras',
  },
  barcode: {
    ...EN.barcode,
    title: 'Escáner de Código de Barras (Open Food Facts)',
    startScan: 'Escanear con Cámara',
    stopScan: 'Detener Escáner',
    uploadBarcodePhoto: 'Subir Foto de Código',
    lookupBtn: 'Buscar Producto',
    saveToPantry: 'Guardar en Despensa',
    savedToPantry: 'Guardado',
  },
  pantry2: {
    ...EN.pantry2,
    addItemBtn: 'Añadir Alimento',
    listViewBtn: 'Lista',
    calendarViewBtn: 'Calendario',
    filterExpiring: 'Caduca ≤ 3d',
  },
  insights2: {
    ...EN.insights2,
    chartsTitle: 'Gráficos y Tendencias',
    downloadPdfBtn: 'Descargar Informe PDF',
  },
};

const FR: V2LanguageStrings = {
  ...EN,
  nav: { business: 'Contrôle QC', homeMode: 'Cuisine Maison', businessMode: 'Contrôle QC' },
  safety: {
    visualDisclaimer:
      'Contrôle visuel de surface uniquement. Une photo ou une date limite ne prouve pas l’absence de bactéries invisibles ou de contaminants chimiques.',
    inconclusiveTitle: 'Analyse Visuelle Peu Concluante',
    inconclusiveHint:
      'La confiance est faible (photo floue, sombre ou aliment peu clair). Reprenez une photo nette et proche.',
    expirySafetyNotice:
      'Une date non dépassée ne garantit pas la sécurité : vérifiez toujours l’odeur, la texture et le froid.',
    confidenceLabel: 'Certitude estimée',
    uncalibratedNote: 'Estimation visuelle',
  },
  crop: {
    ...EN.crop,
    title: 'Recadrer la Photo',
    analyzeCroppedBtn: 'Recadrer & Analyser',
    useFullBtn: 'Photo Complète',
    retakeBtn: 'Autre Photo',
    cancelBtn: 'Annuler',
  },
  scannerModes: {
    ...EN.scannerModes,
    photoTab: 'Photo Aliment IA',
    barcodeTab: 'Code-Barres Produit',
  },
  barcode: {
    ...EN.barcode,
    title: 'Lecteur Code-Barres (Open Food Facts)',
    startScan: 'Scanner avec Caméra',
    stopScan: 'Arrêter Caméra',
    uploadBarcodePhoto: 'Importer Code-Barres',
    lookupBtn: 'Rechercher',
    saveToPantry: 'Ajouter au Garde-Manger',
    savedToPantry: 'Enregistré',
  },
  pantry2: {
    ...EN.pantry2,
    addItemBtn: 'Ajouter',
    listViewBtn: 'Liste',
    calendarViewBtn: 'Calendrier',
    filterExpiring: 'Expire ≤ 3j',
  },
  insights2: {
    ...EN.insights2,
    chartsTitle: 'Graphiques & Tendances',
    downloadPdfBtn: 'Télécharger le PDF',
  },
};

const AR: V2LanguageStrings = {
  ...EN,
  nav: { business: 'فحص الأعمال', homeMode: 'مطبخ المنزل', businessMode: 'فحص الأعمال' },
  safety: {
    visualDisclaimer:
      'هذا فحص بصري للسطح فقط. الصورة أو تاريخ الصلاحية لا يثبتان خلو الطعام من البكتيريا غير المرئية أو المواد الكيميائية.',
    inconclusiveTitle: 'فحص غير حاسم — أعد التصوير',
    inconclusiveHint:
      'الثقة منخفضة لأن الصورة غير واضحة أو مظلمة. يرجى التقاط صورة قريبة وواضحة.',
    expirySafetyNotice:
      'لا تعتبر الطعام آمناً لمجرد عدم انتهاء صلاحيته — افحص الرائحة والملمس والتبريد دائماً.',
    confidenceLabel: 'نسبة الثقة التقديرية',
    uncalibratedNote: 'تقدير بصري',
  },
  crop: {
    ...EN.crop,
    title: 'قص وتأطير الصورة',
    analyzeCroppedBtn: 'قص وفحص الطعام',
    useFullBtn: 'استخدام الصورة كاملة',
    retakeBtn: 'اختيار صورة أخرى',
    cancelBtn: 'إلغاء',
  },
  scannerModes: {
    ...EN.scannerModes,
    photoTab: 'فحص الصورة بالذكاء',
    barcodeTab: 'الباركود والأغذية المعبأة',
  },
  barcode: {
    ...EN.barcode,
    title: 'فحص الباركود (Open Food Facts)',
    startScan: 'مسح الباركود بالكاميرا',
    stopScan: 'إيقاف الماسح',
    uploadBarcodePhoto: 'رفع صورة باركود',
    lookupBtn: 'بحث المنتج',
    saveToPantry: 'حفظ في مخزوني',
    savedToPantry: 'تم الحفظ',
  },
  pantry2: {
    ...EN.pantry2,
    addItemBtn: 'إضافة طعام',
    listViewBtn: 'قائمة',
    calendarViewBtn: 'تقويم الصلاحية',
    filterExpiring: 'ينتهي ≤ 3 أيام',
  },
  insights2: {
    ...EN.insights2,
    chartsTitle: 'الرسوم البيانية والتحليلات',
    downloadPdfBtn: 'تحميل تقرير PDF',
  },
};

export const V2_STRINGS: Record<SupportedLanguage, V2LanguageStrings> = {
  en: EN,
  hi: HI,
  gu: GU,
  es: ES,
  fr: FR,
  ar: AR,
};
