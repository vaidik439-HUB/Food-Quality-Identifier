import type { SupportedLanguage } from '../i18n/translations';

export interface KnowledgeGuideTopic {
  id: string;
  keywords: string[];
  title: Record<SupportedLanguage, string>;
  summary: Record<SupportedLanguage, string>;
  bullets: Record<SupportedLanguage, string[]>;
}

export const FOOD_KNOWLEDGE_TOPICS: KnowledgeGuideTopic[] = [
  {
    id: 'expiry-labels',
    keywords: ['expiry', 'use by', 'best before', 'sell by', 'date', 'label', 'तारीख', 'एक्सपायरी', 'તારીખ', 'એક્સપાયરી'],
    title: {
      en: 'Best-Before vs. Use-By vs. Sell-By Dates',
      hi: 'बेस्ट-बिफोर (Best-Before) बनाम यूज़-बाय (Use-By) तारीख',
      gu: 'બેસ્ટ-બિફોર (Best-Before) અને યુઝ-બાય (Use-By) તફાવત',
      es: 'Consumo preferente vs. Fecha de caducidad',
      fr: 'DDM (À consommer de préférence) vs DLC',
      ar: 'تاريخ انتهاء الصلاحية مقابل الأفضل قبل',
    },
    summary: {
      en: 'Expiry dates never guarantee safety if cold storage failed.',
      hi: 'फ्रिज बंद रहा हो तो एक्सपायरी बाकी होने पर भी खाना खराब हो सकता है।',
      gu: 'જો ફ્રિજ બગડ્યું હોય તો તારીખ બાકી હોવા છતાં ખોરાક બગડી શકે છે.',
      es: 'La fecha no garantiza seguridad si falló la cadena de frío.',
      fr: 'Une date non dépassée ne garantit pas la sécurité sans chaîne du froid.',
      ar: 'التاريخ لا يضمن السلامة إذا تعطل التبريد.',
    },
    bullets: {
      en: [
        'Use-By: Strict safety cutoff on meat, dairy, chilled ready meals — do not eat after.',
        'Best-Before: Quality guide for dry goods, pasta, snacks — check smell & mold even before date.',
        'Never assume any food is safe solely because the date has not passed.',
      ],
      hi: [
        'Use-By: दूध, पनीर, मांस और ठंडे खाने के लिए सख्त सुरक्षा सीमा — तारीख के बाद न खाएं।',
        'Best-Before: सूखे अनाज और पैकेट स्वाद की गुणवत्ता बताते हैं — तारीख से पहले भी फफूंदी और गंध जांचें।',
        'सिर्फ तारीख बाकी होने से खाना सुरक्षित न मानें।',
      ],
      gu: [
        'Use-By: દૂધ, પનીર, માંસ અને ઠંડા ખોરાક માટે સખત સુરક્ષા મર્યાદા — પછી ન ખાઓ.',
        'Best-Before: સૂકા અનાજ કે નાસ્તાની ગુણવત્તા દર્શાવે છે — તારીખ પહેલાં પણ ગંધ અને ફૂગ તપાસો.',
        'માત્ર તારીખ બાકી હોવાથી ખોરાક સલામત ન માનો.',
      ],
      es: [
        'Caducidad (Use-By): límite de seguridad en carnes, lácteos y frescos.',
        'Consumo preferente (Best-Before): guía de calidad; revisa olor y moho siempre.',
      ],
      fr: [
        'DLC (À consommer jusqu’au) : limite stricte pour viandes, laitages et plats frais.',
        'DDM (De préférence avant) : qualité optimale ; vérifiez odeur et moisissures.',
      ],
      ar: [
        'يُستخدم حتى (Use-By): حد أمان صارم للحوم والألبان.',
        'الأفضل قبل (Best-Before): مؤشر جودة؛ افحص الرائحة والعفن دائماً.',
      ],
    },
  },
  {
    id: 'mold-rules',
    keywords: ['mold', 'fungi', 'fuzzy', 'bread', 'cheese', 'tomato', 'फफूंदी', 'ब्रेड', 'ફૂગ', 'બ્રેડ', 'moho', 'moisissure'],
    title: {
      en: 'Mold & Spoilage Safety Rules',
      hi: 'फफूंदी (Mold) दिखने पर क्या करें?',
      gu: 'ખોરાક પર ફૂગ (Mold) દેખાય તો શું કરવું?',
      es: 'Reglas de seguridad ante moho',
      fr: 'Règles de sécurité face aux moisissures',
      ar: 'قواعد السلامة عند ظهور العفن',
    },
    summary: {
      en: 'Soft & porous foods carry invisible mold roots below the surface.',
      hi: 'नरम खाने में फफूंदी की जड़ें अंदर तक फैल जाती हैं — काटकर न खाएं।',
      gu: 'નરમ ખોરાકમાં ફૂગના મૂળ ઊંડે સુધી ફેલાય છે — કાપીને ન ખાઓ.',
      es: 'Los alimentos blandos tienen raíces de moho invisibles.',
      fr: 'Les aliments mous abritent des filaments invisibles sous la surface.',
      ar: 'الأطعمة الطرية تحمل جذور عفن غير مرئية بالداخل.',
    },
    bullets: {
      en: [
        'Discard immediately: Bread, soft fruit (berries/tomatoes), yogurt, cooked leftovers, jams.',
        'Hard cheese / firm carrots & cabbage: Trim at least 2.5 cm (1 inch) around and below the spot without touching the mold with your knife.',
        'Never sniff moldy food directly; bag it before throwing away.',
      ],
      hi: [
        'तुरंत फेंक दें: ब्रेड, टमाटर, बेरीज़, दही, पका खाना, और जैम — ऊपर से काटकर न खाएं।',
        'कठोर चीज़ या गाजर: दाग के चारों ओर कम से कम 2.5 सेमी हिस्सा काटकर अलग करें, चाकू फफूंदी पर न लगे।',
        'फफूंदी वाले खाने को सूंघें नहीं; थैली में बंद करके फेंकें।',
      ],
      gu: [
        'તરત જ ફેંકી દો: બ્રેડ, ટામેટાં, બેરી, દહીં, રાંધેલો ખોરાક અને જામ — કાપીને બાકીનું ન ખાઓ.',
        'કઠણ ચીઝ કે ગાજર: ડાઘની આસપાસ ઓછામાં ઓછું 2.5 સેમી કાપી નાખો અને છરી ફૂગને અડે નહીં તેનું ધ્યાન રાખો.',
        'ફૂગવાળો ખોરાક સુંઘશો નહીં; કોથળીમાં બંધ કરીને ફેંકો.',
      ],
      es: [
        'Desecha pan, frutas blandas, yogur y sobras con moho.',
        'En quesos muy duros o zanahorias firmes, corta al menos 2.5 cm alrededor.',
      ],
      fr: [
        'Jetez le pain, fruits mous, yaourts et restes moisis.',
        'Pour les fromages à pâte très dure, retirez au moins 2,5 cm autour.',
      ],
      ar: [
        'تخلص فوراً من الخبز والفواكه الطرية واللبن والأطعمة المطبوخة المتعفنة.',
        'للأجبان الصلبة جداً، اقطع 2.5 سم حول البقعة دون لمس العفن بالسكين.',
      ],
    },
  },
  {
    id: 'fridge-temps',
    keywords: ['fridge', 'freezer', 'storage', 'temp', 'cold', 'milk', 'egg', 'फ्रिज', 'तापमान', 'दूध', 'ફ્રિજ', 'દૂધ'],
    title: {
      en: 'Safe Fridge & Pantry Temperature Guide',
      hi: 'फ्रिज, फ्रीज़र और रसोई स्टोरेज गाइड',
      gu: 'ફ્રિજ, ફ્રીઝર અને રસોડાના તાપમાનની ગાઇડ',
      es: 'Guía de temperaturas de nevera y despensa',
      fr: 'Guide des températures frigo et congélateur',
      ar: 'دليل درجات حرارة الثلاجة والمخزن',
    },
    summary: {
      en: 'Keep fridge <= 4°C (40°F) and freezer <= -18°C (0°F).',
      hi: 'फ्रिज को 4°C से नीचे और फ्रीज़र को -18°C पर रखें।',
      gu: 'ફ્રિજ 4°C નીચે અને ફ્રીઝર -18°C પર રાખો.',
      es: 'Nevera a 4°C o menos; congelador a -18°C.',
      fr: 'Frigo à 4°C max et congélateur à -18°C.',
      ar: 'الثلاجة تحت 4 درجات مئوية والمجمد عند -18 درجة.',
    },
    bullets: {
      en: [
        'Danger Zone (5°C – 60°C): Bacteria double rapidly; refrigerate cooked food within 2 hours.',
        'Ethylene separation: Keep bananas, apples, tomatoes, and avocados away from leafy greens.',
        'Never store milk in the warm fridge door — keep dairy on middle/lower shelves.',
      ],
      hi: [
        'खतरनाक तापमान (5°C – 60°C): पका हुआ खाना 2 घंटे के भीतर फ्रिज में रखें।',
        'केले, सेब, टमाटर और एवोकाडो को हरी सब्ज़ियों से अलग रखें ताकि पत्ते पीले न पड़ें।',
        'दूध और दही को फ्रिज के दरवाज़े के बजाय अंदर ठंडी शेल्फ पर रखें।',
      ],
      gu: [
        'જોખમી તાપમાન (5°C – 60°C): રાંધેલો ખોરાક 2 કલાકમાં ફ્રિજમાં મૂકો.',
        'કેળા, સફરજન, ટામેટાં અને એવોકાડોને લીલા પાંદડાથી દૂર રાખો.',
        'દૂધ અને દહીં ફ્રિજનાં દરવાજાને બદલે અંદર ઠંડી શેલ્ફ પર રાખો.',
      ],
      es: [
        'Refrigera comida cocida antes de 2 horas (zona de peligro 5°C–60°C).',
        'Guarda la leche en baldas interiores, no en la puerta.',
      ],
      fr: [
        'Réfrigérez les plats cuisinés sous 2 heures (zone critique 5°C–60°C).',
        'Rangez le lait sur les étagères intérieures, pas dans la porte.',
      ],
      ar: [
        'برّد الطعام المطبوخ خلال ساعتين لتجنب منطقة الخطر (5-60 درجة مئوية).',
        'احفظ الحليب داخل الرفوف الداخلية للثلاجة وليس في الباب.',
      ],
    },
  },
  {
    id: 'visible-defects',
    keywords: ['bruise', 'brown', 'spot', 'slimy', 'soft', 'wilt', 'चोट', 'दाग', 'ડાઘ', 'નરમ'],
    title: {
      en: 'Understanding Visible Defects (Bruising, Browning, Slime)',
      hi: 'दबे हिस्से, भूरे दाग और चिकनेपन का मतलब',
      gu: 'દબાયેલા ડાઘ, કાળાશ અને ચીકાશનો અર્થ',
      es: 'Cómo interpretar golpes, manchas y textura viscosa',
      fr: 'Comprendre meurtrissures, brunissement et aspect visqueux',
      ar: 'فهم الكدمات وتغير اللون واللزوجة',
    },
    summary: {
      en: 'Tell harmless ripening spots apart from true decay.',
      hi: 'पकने के सामान्य दाग और सड़न के खतरनाक संकेतों में फर्क पहचानें।',
      gu: 'સામાન્ય પાકવાના ડાઘ અને બગાડની નિશાની વચ્ચેનો તફાવત સમજો.',
      es: 'Distingue la madurez normal de la descomposición real.',
      fr: 'Distinguez maturation normale et réelle dégradation.',
      ar: 'فرّق بين النضج الطبيعي والتلف الحقيقي.',
    },
    bullets: {
      en: [
        'Browning/Sugar Spots: Small freckles on ripe bananas or cut apples are harmless if firm and sweet-smelling.',
        'Sliminess / Wet Ooze: Bacterial breakdown on greens, meat, or cut melons — discard immediately.',
        'Foul/Sour Smell or Fizzing: Signs of fermentation/spoilage — do not taste.',
      ],
      hi: [
        'हल्के भूरे दाग: पके केले पर छोटे भूरे धब्बे सामान्य हैं यदि अंदर से सख्त और गंध ठीक हो।',
        'चिकनापन या पानी छोड़ना: हरी पत्तियों या कटे फलों पर चिकनापन बैक्टीरिया का संकेत है — फेंक दें।',
        'खट्टी या खराब गंध या झाग दिखने पर बिल्कुल न चखें।',
      ],
      gu: [
        'હળવા ભૂરા ડાઘ: પાકેલા કેળા પર નાના ટપકાં સામાન્ય છે જો અંદરથી સારું અને સુગંધિત હોય.',
        'ચીકાશ કે પાણી છૂટવું: પાંદડા કે કાપેલા ફળ પર ચીકાશ બેક્ટેરિયા બતાવે છે — ફેંકી દો.',
        'ખાટી વાસ કે ફીણ દેખાય તો ચાખશો પણ નહીં.',
      ],
      es: [
        'Pecas en plátanos maduros son normales si está firme y sin mal olor.',
        'Textura viscosa o mal olor indica deterioro bacteriano: desechar.',
      ],
      fr: [
        'Taches sucrées sur bananes mûres : normales si la chair reste ferme.',
        'Aspect visqueux ou odeur aigre : jeter sans goûter.',
      ],
      ar: [
        'النمش البني على الموز الناضج طبيعي إذا كان متماسكاً ورائحته طبيعية.',
        'اللزوجة أو الرائحة الحامضة تعني تلفاً بكتيرياً — تخلص منه فوراً.',
      ],
    },
  },
];

export function searchKnowledgeTopics(
  query: string,
  language: SupportedLanguage
): KnowledgeGuideTopic[] {
  const q = query.trim().toLowerCase();
  if (!q) return FOOD_KNOWLEDGE_TOPICS;
  return FOOD_KNOWLEDGE_TOPICS.filter((topic) => {
    const title = topic.title[language].toLowerCase();
    const sum = topic.summary[language].toLowerCase();
    const bullets = topic.bullets[language].join(' ').toLowerCase();
    return (
      topic.keywords.some((kw) => q.includes(kw) || kw.includes(q)) ||
      title.includes(q) ||
      sum.includes(q) ||
      bullets.includes(q)
    );
  });
}
