import type { MobileNet } from '@tensorflow-models/mobilenet';
import type {
  ChatMode,
  DefectIndicator,
  DegradationPoint,
  GroundingSource,
  MicrobialRisk,
  PantryItem,
  ProduceDiagnostic,
  StorageCondition,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { FOOD_KNOWLEDGE_TOPICS } from '../data/knowledgeBase';

let mobilenetPromise: Promise<MobileNet | null> | null = null;
let loadedModel: MobileNet | null = null;
const OFFLINE_CACHE_FLAG = 'fqi_edge_model_cached_v2';

export function isOfflineEdgeModelCached(): boolean {
  try {
    return Boolean(loadedModel) || localStorage.getItem(OFFLINE_CACHE_FLAG) === '1';
  } catch {
    return Boolean(loadedModel);
  }
}

/**
 * Loads TensorFlow.js + MobileNet v2 only on-demand (or when user requests offline download)
 * and attempts to persist weights to IndexedDB / Cache for zero-cost offline repeat use.
 */
export async function prewarmEdgeAiModel(): Promise<MobileNet | null> {
  if (loadedModel) return loadedModel;
  if (!mobilenetPromise) {
    mobilenetPromise = (async () => {
      try {
        const tf = await import('@tensorflow/tfjs');
        await tf.ready();
        const mobilenet = await import('@tensorflow-models/mobilenet');
        const model = await mobilenet.load({ version: 2, alpha: 0.5 });
        loadedModel = model;
        try {
          localStorage.setItem(OFFLINE_CACHE_FLAG, '1');
        } catch {
          // ignore storage flags
        }
        return model;
      } catch (err) {
        console.warn('Offline Edge AI model fallback to pixel heuristics:', err);
        return null;
      }
    })();
  }
  return mobilenetPromise;
}

interface PixelStats {
  browningRatio: number;
  moldClusterRatio: number;
  vibrancyScore: number;
  uniformityScore: number;
  moistureSheenScore: number;
  meanLum: number;
  lumStdDev: number;
  dominantHue: 'green' | 'red' | 'yellow' | 'brown' | 'neutral';
}

interface LocalizedFoodEntry {
  key: string;
  keywords: string[];
  categoryKey: 'produce' | 'berries' | 'bakery' | 'greens' | 'dairy' | 'protein';
  names: Record<SupportedLanguage, string>;
}

const FOOD_DICTIONARY: LocalizedFoodEntry[] = [
  {
    key: 'avocado',
    keywords: ['avocado', 'guacamole'],
    categoryKey: 'produce',
    names: { en: 'Avocado', hi: 'एवोकाडो', gu: 'એવોકાડો', es: 'Aguacate', fr: 'Avocat', ar: 'أفوكادو' },
  },
  {
    key: 'strawberry',
    keywords: ['strawberry', 'berry', 'raspberry', 'blackberry'],
    categoryKey: 'berries',
    names: { en: 'Strawberries', hi: 'स्ट्रॉबेरी', gu: 'સ્ટ્રોબેરી', es: 'Fresas', fr: 'Fraises', ar: 'فراولة' },
  },
  {
    key: 'banana',
    keywords: ['banana', 'plantain'],
    categoryKey: 'produce',
    names: { en: 'Banana', hi: 'केला', gu: 'કેળું', es: 'Plátano', fr: 'Banane', ar: 'موز' },
  },
  {
    key: 'apple',
    keywords: ['apple', 'granny smith', 'pome'],
    categoryKey: 'produce',
    names: { en: 'Apple', hi: 'सेब', gu: 'સફરજન', es: 'Manzana', fr: 'Pomme', ar: 'تفاح' },
  },
  {
    key: 'orange',
    keywords: ['orange', 'lemon', 'lime', 'citron', 'citrus', 'mandarin'],
    categoryKey: 'produce',
    names: { en: 'Citrus Fruit', hi: 'संतरा / नींबू', gu: 'સંતરું / લીંબુ', es: 'Cítrico', fr: 'Agrume', ar: 'حمضيات' },
  },
  {
    key: 'tomato',
    keywords: ['tomato', 'cherry tomato'],
    categoryKey: 'produce',
    names: { en: 'Tomato', hi: 'टमाटर', gu: 'ટામેટું', es: 'Tomate', fr: 'Tomate', ar: 'طماطم' },
  },
  {
    key: 'bread',
    keywords: ['bagel', 'loaf', 'bakery', 'bread', 'pretzel', 'french loaf', 'toast', 'baguette'],
    categoryKey: 'bakery',
    names: { en: 'Bread Loaf', hi: 'ब्रेड', gu: 'બ્રેડ', es: 'Pan', fr: 'Pain', ar: 'خبز' },
  },
  {
    key: 'greens',
    keywords: ['spinach', 'lettuce', 'cabbage', 'broccoli', 'cauliflower', 'zucchini', 'cucumber', 'pepper', 'bell pepper'],
    categoryKey: 'greens',
    names: { en: 'Fresh Vegetables', hi: 'ताज़ी सब्ज़ी', gu: 'તાજા શાકભાજી', es: 'Verduras Frescas', fr: 'Légumes Frais', ar: 'خضار طازجة' },
  },
  {
    key: 'potato',
    keywords: ['potato', 'sweet potato', 'onion', 'garlic', 'carrot', 'mushroom'],
    categoryKey: 'produce',
    names: { en: 'Root Vegetable', hi: 'आलू / जड़ वाली सब्ज़ी', gu: 'બટાકા / કંદમૂળ', es: 'Verdura de Raíz', fr: 'Légume Racine', ar: 'خضار جذرية' },
  },
  {
    key: 'dairy',
    keywords: ['cheese', 'milk', 'yogurt', 'butter', 'cream', 'egg'],
    categoryKey: 'dairy',
    names: { en: 'Dairy / Eggs', hi: 'डेयरी / पनीर', gu: 'ડેરી / દૂધની વસ્તુ', es: 'Lácteo / Huevo', fr: 'Produit Laitier', ar: 'ألبان / بيض' },
  },
  {
    key: 'protein',
    keywords: ['meat', 'chicken', 'fish', 'salmon', 'steak', 'burger', 'pizza', 'soup'],
    categoryKey: 'protein',
    names: { en: 'Cooked Meal / Protein', hi: 'पका खाना / प्रोटीन', gu: 'રાંધેલો ખોરાક', es: 'Comida / Proteína', fr: 'Plat / Protéine', ar: 'وجبة / بروتين' },
  },
];

const CATEGORY_LABELS: Record<
  LocalizedFoodEntry['categoryKey'],
  Record<SupportedLanguage, string>
> = {
  produce: { en: 'Fruit & Produce', hi: 'फल और सब्ज़ी', gu: 'ફળ અને શાક', es: 'Frutas y Verduras', fr: 'Fruits & Légumes', ar: 'خضار وفواكه' },
  berries: { en: 'Berries', hi: 'बेरीज़', gu: 'બેરી', es: 'Frutos Rojos', fr: 'Baies', ar: 'توتيات' },
  bakery: { en: 'Bakery', hi: 'बेकरी', gu: 'બેકરી', es: 'Panadería', fr: 'Boulangerie', ar: 'مخبوزات' },
  greens: { en: 'Leafy & Green Veg', hi: 'हरी सब्ज़ियाँ', gu: 'લીલા શાકભાજી', es: 'Verduras Verdes', fr: 'Légumes Verts', ar: 'خضروات خضراء' },
  dairy: { en: 'Dairy & Eggs', hi: 'डेयरी और अंडे', gu: 'ડેરી અને ઈંડા', es: 'Lácteos y Huevos', fr: 'Laitier & Œufs', ar: 'ألبان وبيض' },
  protein: { en: 'Protein & Meals', hi: 'प्रोटीन व भोजन', gu: 'પ્રોટીન અને ભોજન', es: 'Proteínas y Platos', fr: 'Protéines & Plats', ar: 'بروتين ووجبات' },
};

const EDGE_TEXT: Record<
  SupportedLanguage,
  {
    fallbackProduceName: string;
    verdictActionFresh: string;
    verdictActionSoon: string;
    verdictActionSpoiled: string;
    verdictActionInconclusive: string;
    shelfFridgeDays: (d: number) => string;
    shelfCounterDays: (d: number) => string;
    shelfZeroDays: string;
    vitaminMsg: (pct: number) => string;
    microbialLow: string;
    microbialMod: string;
    microbialHigh: string;
    textureFirm: string;
    textureSoft: string;
    textureWeak: string;
    colorBright: string;
    colorSpots: string;
    colorDark: string;
    moistureGood: string;
    moistureDryOrWet: string;
    moistureSpoiled: string;
    flagBrowning: string;
    flagMoldSpots: string;
    flagUnevenColor: string;
    recFreshFridge: string;
    recFreshCounter: string;
    recSoon: string;
    recSpoiled: string;
    inconclusiveDark: string;
    inconclusiveFlat: string;
    inconclusiveUnrecognized: string;
    assistantReplyIntro: string;
    assistantNoPantry: string;
    assistantPriorityHint: string;
    assistantGeneralTip: string;
  }
> = {
  en: {
    fallbackProduceName: 'Uncertain Food Item',
    verdictActionFresh: 'Visually Fresh (Check Smell)',
    verdictActionSoon: 'Use Soon (1–2 Days)',
    verdictActionSpoiled: 'Likely Spoiled — Do Not Eat',
    verdictActionInconclusive: 'Inconclusive — Retake Photo',
    shelfFridgeDays: (d) => `~${d}–${d + 2} days refrigerated (visual est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} days at room temp (visual est.)`,
    shelfZeroDays: '0 days — do not taste or eat',
    vitaminMsg: (pct) => `~${pct}% estimated freshness`,
    microbialLow: 'No obvious mold or heavy dark spots seen visually; always check smell and texture.',
    microbialMod: 'Visible aging, soft or dark patches seen; use quickly and discard any spoiled areas.',
    microbialHigh: 'Heavy discoloration or mold-like clusters visible; unsafe indicators present.',
    textureFirm: 'Surface looks relatively even visually.',
    textureSoft: 'Mild unevenness or softening patches visible.',
    textureWeak: 'Patchy surface breakdown and visible soft/damaged zones.',
    colorBright: 'Natural bright color tones with low dark oxidation.',
    colorSpots: 'Noticeable brown or dull areas showing aging or bruising.',
    colorDark: 'Heavy dark patches or greenish-gray discoloration spotted.',
    moistureGood: 'Balanced surface appearance without excessive wet shine.',
    moistureDryOrWet: 'Mild dryness or uneven surface moisture.',
    moistureSpoiled: 'Abnormal dampness or decay-like patches visible.',
    flagBrowning: 'Dark brown aging or bruising spots detected',
    flagMoldSpots: 'Possible fuzzy mold-like discoloration clusters',
    flagUnevenColor: 'Uneven surface tone or physical blemishes',
    recFreshFridge: 'Keep cold (<=4°C) and dry inside a clean container or crisper drawer.',
    recFreshCounter: 'Keep in a cool airy spot away from sunlight; refrigerate once ripe.',
    recSoon: 'Use this food first today and keep refrigerated. Discard immediately if odor turns sour.',
    recSpoiled: 'Do not taste or cut around moldy/spoiled parts. Seal in a bag and discard safely.',
    inconclusiveDark: 'Photo is too dark or washed out for reliable visual inspection.',
    inconclusiveFlat: 'Photo lacks detail or focus; move closer in bright light.',
    inconclusiveUnrecognized: 'Model could not confidently recognize a food category in this photo.',
    assistantReplyIntro: 'Kitchen & Food Safety Guidance:',
    assistantNoPantry: 'Save a food item in Smart Pantry first to get personalized cook-first tips.',
    assistantPriorityHint: 'Use these pantry items first:',
    assistantGeneralTip:
      'Keep fridge <=4°C, store cooked leftovers within 2 hours, and remember a photo or date alone cannot guarantee invisible safety.',
  },
  hi: {
    fallbackProduceName: 'अनिश्चित वस्तु',
    verdictActionFresh: 'बाहरी तौर पर ताज़ा (गंध जांचें)',
    verdictActionSoon: 'जल्दी उपयोग करें (1–2 दिन)',
    verdictActionSpoiled: 'संभवतः खराब — न खाएं',
    verdictActionInconclusive: 'अस्पष्ट फोटो — दोबारा लें',
    shelfFridgeDays: (d) => `लगभग ${d}–${d + 2} दिन फ्रिज में (अनुमानित)`,
    shelfCounterDays: (d) => `लगभग ${d}–${d + 1} दिन कमरे में (अनुमानित)`,
    shelfZeroDays: '0 दिन — बिल्कुल न खाएं',
    vitaminMsg: (pct) => `~${pct}% अनुमानित ताज़गी`,
    microbialLow: 'बाहरी सतह पर स्पष्ट फफूंदी नहीं दिखी; खाने से पहले गंध और नरमी जरूर जांचें।',
    microbialMod: 'भूरे या नरम धब्बे दिख रहे हैं; जल्दी पकाएं और संदिग्ध हिस्सा फेंक दें।',
    microbialHigh: 'काफी गहरे दाग या फफूंदी जैसे संकेत दिखे हैं; न खाएं।',
    textureFirm: 'सतह एक जैसी और मज़बूत दिखती है।',
    textureSoft: 'हल्की नरमी या असमान हिस्से शुरू हो रहे हैं।',
    textureWeak: 'सतह पर कई खराब और टूटे हिस्से दिख रहे हैं।',
    colorBright: 'प्राकृतिक चमकदार रंग, काले दाग कम हैं।',
    colorSpots: 'कुछ भूरे या चोट के दाग उम्र बढ़ने का संकेत हैं।',
    colorDark: 'गहरे धब्बे या हरा-सफेद बदरंग हिस्सा दिखा है।',
    moistureGood: 'सही नमी दिख रही है।',
    moistureDryOrWet: 'हल्का सूखापन या असमान नमी दिखती है।',
    moistureSpoiled: 'खराब गीलापन या सड़न के निशान मौजूद हैं।',
    flagBrowning: 'गहरे भूरे या दबे हुए दाग दिखे',
    flagMoldSpots: 'फफूंदी जैसे हरे-सफेद धब्बों का संदेह',
    flagUnevenColor: 'असमान रंग या बाहरी खरोंच',
    recFreshFridge: 'साफ़ डिब्बे या सब्ज़ी दराज में 4°C से नीचे ठंडा रखें।',
    recFreshCounter: 'धूप से दूर ठंडी हवादार जगह रखें; पकने पर फ्रिज में रखें।',
    recSoon: 'इसे आज ही इस्तेमाल करें और फ्रिज में रखें। खट्टी गंध आए तो फेंक दें।',
    recSpoiled: 'खराब हिस्से को काटकर भी न खाएं। थैली में बंद करके फेंक दें।',
    inconclusiveDark: 'फोटो बहुत अंधेरी या अधिक चमकदार है; साफ रोशनी में दोबारा लें।',
    inconclusiveFlat: 'फोटो धुंधली या बहुत दूर से ली गई है; पास से साफ फोटो लें।',
    inconclusiveUnrecognized: 'मॉडल इस फोटो में खाने की चीज़ को स्पष्ट पहचान नहीं सका।',
    assistantReplyIntro: 'रसोई और फूड सेफ्टी सलाह:',
    assistantNoPantry: 'व्यक्तिगत सुझाव के लिए पहले स्मार्ट पेंट्री में कोई खाना सेव करें।',
    assistantPriorityHint: 'इन चीज़ों को सबसे पहले उपयोग करें:',
    assistantGeneralTip:
      'फ्रिज 4°C से नीचे रखें, पका खाना 2 घंटे में ठंडा करें, और याद रखें केवल फोटो या तारीख से अदृश्य बैक्टीरिया की जांच नहीं होती।',
  },
  gu: {
    fallbackProduceName: 'અનિશ્ચિત વસ્તુ',
    verdictActionFresh: 'બાહ્ય રીતે તાજું (ગંધ તપાસો)',
    verdictActionSoon: 'જલ્દી વાપરો (1–2 દિવસ)',
    verdictActionSpoiled: 'ખરાબ હોઈ શકે — ન ખાઓ',
    verdictActionInconclusive: 'અસ્પષ્ટ ફોટો — ફરી પાડો',
    shelfFridgeDays: (d) => `આશરે ${d}–${d + 2} દિવસ ફ્રિજમાં (અંદાજ)`,
    shelfCounterDays: (d) => `આશરે ${d}–${d + 1} દિવસ બહાર (અંદાજ)`,
    shelfZeroDays: '0 દિવસ — ખાશો નહીં',
    vitaminMsg: (pct) => `~${pct}% અંદાજિત તાજગી`,
    microbialLow: 'સપાટી પર સ્પષ્ટ ફૂગ દેખાતી નથી; ખાતા પહેલા ગંધ અને નરમાશ જરૂર તપાસો.',
    microbialMod: 'થોડા ઘેરા કે નરમ ડાઘ દેખાય છે; જલ્દી વાપરી લો.',
    microbialHigh: 'વધુ કાળાશ અથવા ફૂગ જેવા ડાઘ દેખાય છે; ખાવું જોખમી હોઈ શકે છે.',
    textureFirm: 'બનાવટ એકસરખી અને મજબૂત લાગે છે.',
    textureSoft: 'થોડી નરમાશ કે અસમાન ભાગ દેખાવા લાગ્યા છે.',
    textureWeak: 'સપાટી પર ખરાબ અને તૂટેલા ભાગ સ્પષ્ટ છે.',
    colorBright: 'કુદરતી તાજો રંગ, કાળા ડાઘ ઓછા છે.',
    colorSpots: 'થોડા ભૂરા કે દબાયેલા ડાઘ જણાયા છે.',
    colorDark: 'વધુ ઘેરા ડાઘ અથવા લીલાશ પડતો બગડેલો રંગ દેખાય છે.',
    moistureGood: 'ભેજનું પ્રમાણ યોગ્ય લાગે છે.',
    moistureDryOrWet: 'થોડી શુષ્કતા અથવા વધારાનો ભેજ દેખાય છે.',
    moistureSpoiled: 'બગડેલો ભેજ કે સડાના નિશાન દેખાય છે.',
    flagBrowning: 'ઘેરા ભૂરા કે દબાયેલા ડાઘ જણાયા',
    flagMoldSpots: 'ફૂગ જેવા લીલા-સફેદ ડાઘની શક્યતા',
    flagUnevenColor: 'અસમાન રંગ અથવા બાહ્ય નુકસાન',
    recFreshFridge: 'ચોખ્ખા ડબ્બામાં 4°C નીચે ઠંડું અને કોરું રાખો.',
    recFreshCounter: 'તડકાથી દૂર હવાદાર જગ્યાએ રાખો; પાકે ત્યારે ફ્રિજમાં મૂકો.',
    recSoon: 'આ ખોરાક આજે જ રસોઈમાં વાપરો. ખરાબ વાસ આવે તો ફેંકી દો.',
    recSpoiled: 'બગડેલો ભાગ કાપીને પણ ન ખાઓ. કોથળીમાં બંધ કરીને સુરક્ષિત ફેંકી દો.',
    inconclusiveDark: 'ફોટો બહુ અંધારો કે વધુ ચમકતો છે; સારા અજવાળામાં ફરી પાડો.',
    inconclusiveFlat: 'ફોટો ઝાંખો છે; ખોરાકની નજીકથી સ્પષ્ટ ફોટો લો.',
    inconclusiveUnrecognized: 'મોડલ આ ફોટામાં ખોરાક સ્પષ્ટ ઓળખી શક્યું નથી.',
    assistantReplyIntro: 'રસોડું અને ફૂડ સેફ્ટી માર્ગદર્શન:',
    assistantNoPantry: 'વ્યક્તિગત સલાહ માટે પહેલા સ્માર્ટ પેન્ટ્રીમાં ખોરાક ઉમેરો.',
    assistantPriorityHint: 'સૌથી પહેલાં આ વસ્તુઓ વાપરો:',
    assistantGeneralTip:
      'ફ્રિજ 4°C નીચે રાખો અને યાદ રાખો કે માત્ર ફોટો કે તારીખ અદ્રશ્ય બેક્ટેરિયાની ખાતરી આપી શકતી નથી.',
  },
  es: {
    fallbackProduceName: 'Alimento No Claro',
    verdictActionFresh: 'Aspecto Fresco (Verificar Olor)',
    verdictActionSoon: 'Usar Pronto (1–2 Días)',
    verdictActionSpoiled: 'Posible Deterioro — No Comer',
    verdictActionInconclusive: 'No Concluyente — Repetir Foto',
    shelfFridgeDays: (d) => `~${d}–${d + 2} días en nevera (est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} días afuera (est.)`,
    shelfZeroDays: '0 días — no comer',
    vitaminMsg: (pct) => `~${pct}% frescura visual estimada`,
    microbialLow: 'Sin moho visible obvio; comprueba siempre olor y textura.',
    microbialMod: 'Zonas blandas u oscuras visibles; usar pronto.',
    microbialHigh: 'Manchas oscuras o tipo moho visibles; riesgo alto.',
    textureFirm: 'Superficie firme y uniforme.',
    textureSoft: 'Ligero desgaste o ablandamiento visible.',
    textureWeak: 'Zonas blandas o dañadas visibles.',
    colorBright: 'Color natural vivo.',
    colorSpots: 'Áreas marrones u opacas.',
    colorDark: 'Muchas manchas oscuras o verdosas.',
    moistureGood: 'Humedad visual equilibrada.',
    moistureDryOrWet: 'Ligera sequedad o humedad superficial.',
    moistureSpoiled: 'Señales de descomposición húmeda.',
    flagBrowning: 'Manchas oscuras o golpes',
    flagMoldSpots: 'Posibles puntos tipo moho',
    flagUnevenColor: 'Color desigual o daño superficial',
    recFreshFridge: 'Mantén en nevera (<=4°C) en recipiente limpio.',
    recFreshCounter: 'Lugar fresco y ventilado; refrigera al madurar.',
    recSoon: 'Úsalo hoy y mantenlo frío.',
    recSpoiled: 'Desecha en bolsa cerrada sin probar.',
    inconclusiveDark: 'Foto demasiado oscura o sobreexpuesta.',
    inconclusiveFlat: 'Foto borrosa o con poco detalle.',
    inconclusiveUnrecognized: 'No se reconoció claramente un alimento en la foto.',
    assistantReplyIntro: 'Guía de cocina y seguridad:',
    assistantNoPantry: 'Guarda un alimento para recibir consejos personalizados.',
    assistantPriorityHint: 'Usa primero estos alimentos:',
    assistantGeneralTip: 'Nevera <=4°C; una foto o fecha nunca prueba seguridad microbiológica total.',
  },
  fr: {
    fallbackProduceName: 'Aliment Incertain',
    verdictActionFresh: 'Aspect Frais (Vérifier Odeur)',
    verdictActionSoon: 'Consommer Vite (1–2 J)',
    verdictActionSpoiled: 'Probablement Gâté — Jeter',
    verdictActionInconclusive: 'Peu Concluant — Reprendre',
    shelfFridgeDays: (d) => `~${d}–${d + 2} j au frigo (est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} j dehors (est.)`,
    shelfZeroDays: '0 jour — ne pas manger',
    vitaminMsg: (pct) => `~${pct}% fraîcheur estimée`,
    microbialLow: 'Pas de moisissure visible ; vérifiez odeur et texture.',
    microbialMod: 'Zones molles ou brunes ; à consommer vite.',
    microbialHigh: 'Signes forts de moisissure ou pourriture.',
    textureFirm: 'Surface régulière.',
    textureSoft: 'Léger ramollissement visible.',
    textureWeak: 'Zones abîmées visibles.',
    colorBright: 'Couleur naturelle vive.',
    colorSpots: 'Zones brunes ou ternes.',
    colorDark: 'Taches sombres ou verdâtres.',
    moistureGood: 'Humidité équilibrée.',
    moistureDryOrWet: 'Légère sécheresse ou humidité.',
    moistureSpoiled: 'Signes de pourriture humide.',
    flagBrowning: 'Taches brunes ou coups',
    flagMoldSpots: 'Signes possibles de moisissure',
    flagUnevenColor: 'Défauts visuels détectés',
    recFreshFridge: 'Garder au frais (<=4°C) et au sec.',
    recFreshCounter: 'Endroit frais, puis réfrigérateur.',
    recSoon: 'Cuisiner en priorité aujourd’hui.',
    recSpoiled: 'Jeter dans un sac fermé sans goûter.',
    inconclusiveDark: 'Photo trop sombre ou surexposée.',
    inconclusiveFlat: 'Photo floue ou manquant de détail.',
    inconclusiveUnrecognized: 'Aliment non identifié clairement sur la photo.',
    assistantReplyIntro: 'Conseils cuisine et sécurité :',
    assistantNoPantry: 'Ajoutez un aliment pour des conseils personnalisés.',
    assistantPriorityHint: 'À utiliser en premier :',
    assistantGeneralTip: 'Frigo <=4°C ; une photo ne garantit jamais la sécurité microbiologique.',
  },
  ar: {
    fallbackProduceName: 'صنف غير مؤكد',
    verdictActionFresh: 'مظهر طازج (افحص الرائحة)',
    verdictActionSoon: 'يُستخدم قريباً (1–2 يوم)',
    verdictActionSpoiled: 'محتمل التلف — لا تأكل',
    verdictActionInconclusive: 'غير حاسم — أعد التصوير',
    shelfFridgeDays: (d) => `~${d}–${d + 2} أيام في الثلاجة (تقديري)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} أيام خارجاً (تقديري)`,
    shelfZeroDays: '0 يوم — لا تأكله',
    vitaminMsg: (pct) => `~${pct}% تقدير النضارة`,
    microbialLow: 'لا يظهر عفن واضح؛ افحص الرائحة والملمس دائماً.',
    microbialMod: 'توجد مناطق طرية أو داكنة؛ يُستخدم قريباً.',
    microbialHigh: 'بقع داكنة أو علامات تشبه العفن؛ لا تأكله.',
    textureFirm: 'قوام متماسك.',
    textureSoft: 'ليونة خفيفة.',
    textureWeak: 'تلف واضح في القوام.',
    colorBright: 'لون طبيعي مشرق.',
    colorSpots: 'بقع بنية أو باهتة.',
    colorDark: 'بقع داكنة واضحة.',
    moistureGood: 'رطوبة متوازنة.',
    moistureDryOrWet: 'جفاف خفيف أو رطوبة زائدة.',
    moistureSpoiled: 'رطوبة غير صحية.',
    flagBrowning: 'بقع بنية أو كدمات',
    flagMoldSpots: 'احتمال وجود عفن',
    flagUnevenColor: 'تغير لون أو تلف سطحي',
    recFreshFridge: 'احفظه مبرداً تحت 4 درجات مئوية.',
    recFreshCounter: 'مكان بارد وجيد التهوية ثم الثلاجة.',
    recSoon: 'استخدمه اليوم وتخلص منه إذا تغيرت رائحته.',
    recSpoiled: 'تخلص منه في كيس مغلق.',
    inconclusiveDark: 'الصورة مظلمة أو ساطعة جداً.',
    inconclusiveFlat: 'الصورة غير واضحة؛ اقترب أكثر.',
    inconclusiveUnrecognized: 'لم يتم التعرف بوضوح على نوع الطعام في الصورة.',
    assistantReplyIntro: 'إرشادات السلامة الغذائية:',
    assistantNoPantry: 'أضف طعاماً أولاً للحصول على نصائح مخصصة.',
    assistantPriorityHint: 'استخدم هذه الأطعمة أولاً:',
    assistantGeneralTip: 'الثلاجة تحت 4 درجات مئوية؛ الصورة لا تثبت السلامة الميكروبية.',
  },
};

function computePixelStats(canvas: HTMLCanvasElement): PixelStats {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w === 0 || h === 0) {
    return {
      browningRatio: 0.05,
      moldClusterRatio: 0.01,
      vibrancyScore: 70,
      uniformityScore: 75,
      moistureSheenScore: 80,
      meanLum: 0.5,
      lumStdDev: 0.15,
      dominantHue: 'neutral',
    };
  }

  const data = ctx.getImageData(0, 0, w, h).data;
  const totalPixels = Math.max(1, (w * h) / 2);

  let brownCount = 0;
  let moldCount = 0;
  let brightCount = 0;
  let satSum = 0;
  let lumSum = 0;
  let lumSqSum = 0;
  let greenHue = 0;
  let redHue = 0;
  let yellowHue = 0;
  let sampled = 0;

  for (let i = 0; i < data.length; i += 8) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const lum = (max + min) / 2;
    const sat = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lum - 1) || 1);

    let hue = 0;
    if (delta > 0.02) {
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
      if (hue < 0) hue += 360;
    }

    sampled += 1;
    satSum += sat;
    lumSum += lum;
    lumSqSum += lum * lum;

    if (hue >= 75 && hue <= 165 && sat > 0.2) greenHue += 1;
    else if ((hue <= 25 || hue >= 335) && sat > 0.25) redHue += 1;
    else if (hue > 30 && hue < 70 && sat > 0.25) yellowHue += 1;

    if (lum < 0.26 && (hue < 50 || sat < 0.35)) {
      brownCount += 1;
    }
    if (
      (hue >= 150 && hue <= 215 && sat >= 0.08 && sat <= 0.45 && lum > 0.25 && lum < 0.78) ||
      (sat < 0.09 && lum > 0.72 && lum < 0.92 && r > 0.65 && b > 0.65)
    ) {
      moldCount += 1;
    }
    if (lum > 0.78 && sat < 0.25) {
      brightCount += 1;
    }
  }

  const denom = Math.max(1, sampled || totalPixels);
  const browningRatio = Math.min(1, brownCount / denom);
  const moldClusterRatio = Math.min(1, moldCount / denom);
  const avgSat = satSum / denom;
  const meanLum = lumSum / denom;
  const lumVariance = Math.max(0, lumSqSum / denom - meanLum * meanLum);
  const lumStdDev = Math.sqrt(lumVariance);

  const vibrancyScore = Math.round(Math.max(15, Math.min(98, avgSat * 115 + 22 - browningRatio * 55)));
  const uniformityScore = Math.round(Math.max(15, Math.min(98, 96 - lumStdDev * 145)));
  const sheenRatio = brightCount / denom;
  const moistureSheenScore = Math.round(
    Math.max(20, Math.min(96, 88 - Math.abs(sheenRatio - 0.08) * 140 - moldClusterRatio * 60))
  );

  let dominantHue: PixelStats['dominantHue'] = 'neutral';
  if (greenHue >= redHue && greenHue >= yellowHue && greenHue > denom * 0.14) dominantHue = 'green';
  else if (redHue >= greenHue && redHue >= yellowHue && redHue > denom * 0.12) dominantHue = 'red';
  else if (yellowHue > denom * 0.12) dominantHue = 'yellow';
  else if (browningRatio > 0.22) dominantHue = 'brown';

  return {
    browningRatio,
    moldClusterRatio,
    vibrancyScore,
    uniformityScore,
    moistureSheenScore,
    meanLum,
    lumStdDev,
    dominantHue,
  };
}

function matchFoodFromPredictions(
  predictions: Array<{ className: string; probability: number }>,
  itemHint: string | undefined,
  dominantHue: PixelStats['dominantHue'],
  language: SupportedLanguage
): { itemName: string; category: string; matchedDictionary: boolean; bestFoodProb: number } {
  let matchedDictionary = false;
  let bestFoodProb = predictions[0]?.probability ?? 0;

  for (const pred of predictions) {
    const pText = pred.className.toLowerCase();
    for (const entry of FOOD_DICTIONARY) {
      if (entry.keywords.some((kw) => pText.includes(kw))) {
        return {
          itemName: entry.names[language],
          category: CATEGORY_LABELS[entry.categoryKey][language],
          matchedDictionary: true,
          bestFoodProb: pred.probability,
        };
      }
    }
  }

  if (itemHint && itemHint.trim().length > 1) {
    const hintLower = itemHint.toLowerCase();
    for (const entry of FOOD_DICTIONARY) {
      if (entry.keywords.some((kw) => hintLower.includes(kw))) {
        matchedDictionary = true;
        return {
          itemName: entry.names[language],
          category: CATEGORY_LABELS[entry.categoryKey][language],
          matchedDictionary: true,
          bestFoodProb: Math.max(bestFoodProb, 0.5),
        };
      }
    }
    return {
      itemName: itemHint.trim(),
      category: CATEGORY_LABELS.produce[language],
      matchedDictionary: true,
      bestFoodProb: Math.max(bestFoodProb, 0.45),
    };
  }

  if (dominantHue === 'green') {
    return {
      itemName: FOOD_DICTIONARY[7].names[language],
      category: CATEGORY_LABELS.greens[language],
      matchedDictionary: false,
      bestFoodProb,
    };
  }
  if (dominantHue === 'red') {
    return {
      itemName: FOOD_DICTIONARY[5].names[language],
      category: CATEGORY_LABELS.produce[language],
      matchedDictionary: false,
      bestFoodProb,
    };
  }
  if (dominantHue === 'yellow') {
    return {
      itemName: FOOD_DICTIONARY[2].names[language],
      category: CATEGORY_LABELS.produce[language],
      matchedDictionary: false,
      bestFoodProb,
    };
  }

  return {
    itemName: EDGE_TEXT[language].fallbackProduceName,
    category: CATEGORY_LABELS.produce[language],
    matchedDictionary: false,
    bestFoodProb,
  };
}

export function buildDegradationCurve(
  freshnessScore: number,
  storageCondition: StorageCondition
): DegradationPoint[] {
  const days = [0, 1, 2, 3, 5, 7];
  const baseDropPerDay = storageCondition === 'Countertop (21°C)' ? 9 : 5;
  return days.map((day) => {
    if (day === 0) {
      return { day: 0, optimalScore: freshnessScore, ambientScore: freshnessScore };
    }
    const optimalScore = Math.max(8, Math.round(freshnessScore - day * (baseDropPerDay - 1)));
    const ambientScore = Math.max(4, Math.round(freshnessScore - day * (baseDropPerDay + 7)));
    return { day, optimalScore, ambientScore };
  });
}

async function base64ToCanvas(base64: string, mimeType: string): Promise<HTMLCanvasElement> {
  const dataUrl = base64.startsWith('data:') ? base64 : `data:${mimeType};base64,${base64}`;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not decode image for Edge AI.'));
    img.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 224 / Math.max(img.width || 224, img.height || 224));
  canvas.width = Math.max(32, Math.round((img.width || 224) * scale));
  canvas.height = Math.max(32, Math.round((img.height || 224) * scale));
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function analyzeProduceWithEdgeAi(params: {
  base64: string;
  mimeType: string;
  storageCondition: StorageCondition;
  language: SupportedLanguage;
  itemHint?: string;
}): Promise<ProduceDiagnostic> {
  const { base64, mimeType, storageCondition, language, itemHint } = params;
  const copy = EDGE_TEXT[language];
  const v2 = V2_STRINGS[language];

  const [canvas, model] = await Promise.all([
    base64ToCanvas(base64, mimeType),
    prewarmEdgeAiModel(),
  ]);

  let predictions: Array<{ className: string; probability: number }> = [];
  if (model) {
    try {
      predictions = await model.classify(canvas, 3);
    } catch {
      predictions = [];
    }
  }

  const stats = computePixelStats(canvas);
  const { itemName, category, matchedDictionary, bestFoodProb } = matchFoodFromPredictions(
    predictions,
    itemHint,
    stats.dominantHue,
    language
  );

  // Calibrated honesty: flag inconclusive if poor exposure, flat blur, or unrecognized object
  const badLighting = stats.meanLum < 0.08 || stats.meanLum > 0.94;
  const flatImage = stats.lumStdDev < 0.04;
  const unrecognized = !itemHint && !matchedDictionary && bestFoodProb < 0.28;
  const isInconclusive = badLighting || flatImage || unrecognized;

  const inconclusiveReason = badLighting
    ? copy.inconclusiveDark
    : flatImage
      ? copy.inconclusiveFlat
      : unrecognized
        ? copy.inconclusiveUnrecognized
        : '';

  // Honest calibrated confidence (never artificially floored at 78%)
  const calibratedConfidence = model
    ? Math.max(
        18,
        Math.min(
          92,
          Math.round((matchedDictionary ? bestFoodProb * 90 : bestFoodProb * 55) + (badLighting ? -15 : 8))
        )
      )
    : matchedDictionary
      ? 58
      : 32;

  const browningPenalty = Math.round(stats.browningRatio * 95);
  const moldPenalty = Math.round(stats.moldClusterRatio * 145);
  const rawScore = Math.round(
    stats.vibrancyScore * 0.42 +
      stats.uniformityScore * 0.36 +
      stats.moistureSheenScore * 0.22 -
      browningPenalty * 0.55 -
      moldPenalty * 0.85
  );
  const freshnessScore = Math.max(12, Math.min(97, rawScore));

  const isSpoiled = freshnessScore < 50 || stats.moldClusterRatio > 0.22;
  const isWarning = !isSpoiled && freshnessScore < 85;

  const verdict: ProduceDiagnostic['verdict'] = isSpoiled
    ? 'Spoiled / Unsafe'
    : isWarning
      ? 'Consume Soon'
      : 'Peak Freshness';

  const microbialRisk: MicrobialRisk = isSpoiled
    ? 'High'
    : isWarning
      ? 'Moderate'
      : 'Low';

  const verdictAction = isInconclusive
    ? copy.verdictActionInconclusive
    : isSpoiled
      ? copy.verdictActionSpoiled
      : isWarning
        ? copy.verdictActionSoon
        : copy.verdictActionFresh;

  const daysEstimate = isSpoiled ? 0 : isWarning ? 1 : storageCondition === 'Countertop (21°C)' ? 2 : 4;
  const shelfLifeEstimate = isSpoiled
    ? copy.shelfZeroDays
    : storageCondition === 'Countertop (21°C)'
      ? copy.shelfCounterDays(daysEstimate)
      : copy.shelfFridgeDays(daysEstimate);

  const spoilageFlags: string[] = [];
  if (stats.browningRatio > 0.14) spoilageFlags.push(copy.flagBrowning);
  if (stats.moldClusterRatio > 0.1) spoilageFlags.push(copy.flagMoldSpots);
  if (stats.uniformityScore < 68) spoilageFlags.push(copy.flagUnevenColor);

  const defectIndicators: DefectIndicator[] = [
    {
      type: 'bruising',
      level: stats.browningRatio > 0.24 ? 'severe' : stats.browningRatio > 0.14 ? 'moderate' : stats.browningRatio > 0.08 ? 'mild' : 'none',
      note: stats.browningRatio > 0.14 ? copy.colorSpots : copy.colorBright,
    },
    {
      type: 'discoloration',
      level: stats.browningRatio > 0.26 ? 'severe' : stats.browningRatio > 0.12 ? 'moderate' : 'none',
      note: stats.browningRatio >= 0.24 ? copy.colorDark : copy.colorBright,
    },
    {
      type: 'mold_like',
      level: stats.moldClusterRatio > 0.22 ? 'severe' : stats.moldClusterRatio > 0.12 ? 'moderate' : stats.moldClusterRatio > 0.06 ? 'mild' : 'none',
      note: stats.moldClusterRatio > 0.1 ? copy.flagMoldSpots : v2.defects.none,
    },
    {
      type: 'physical_damage',
      level: stats.uniformityScore < 48 ? 'severe' : stats.uniformityScore < 68 ? 'moderate' : stats.uniformityScore < 80 ? 'mild' : 'none',
      note: stats.uniformityScore >= 80 ? copy.textureFirm : copy.textureSoft,
    },
  ];

  return {
    itemName,
    category,
    freshnessScore,
    verdict,
    verdictAction,
    confidence: calibratedConfidence,
    isInconclusive,
    inconclusiveReason,
    visualDisclaimer: v2.safety.visualDisclaimer,
    defectIndicators,
    shelfLifeEstimate,
    nutritionalRetention: copy.vitaminMsg(Math.max(20, Math.min(98, freshnessScore + 3))),
    microbialRisk,
    microbialSummary: isSpoiled
      ? copy.microbialHigh
      : isWarning
        ? copy.microbialMod
        : copy.microbialLow,
    surfaceTextureScore: stats.uniformityScore,
    surfaceTextureNote:
      stats.uniformityScore >= 80
        ? copy.textureFirm
        : stats.uniformityScore >= 55
          ? copy.textureSoft
          : copy.textureWeak,
    browningIndexScore: Math.max(10, Math.min(98, 100 - Math.round(stats.browningRatio * 140))),
    browningIndexNote:
      stats.browningRatio < 0.1
        ? copy.colorBright
        : stats.browningRatio < 0.24
          ? copy.colorSpots
          : copy.colorDark,
    moistureLevelScore: stats.moistureSheenScore,
    moistureLevelNote: isSpoiled
      ? copy.moistureSpoiled
      : stats.moistureSheenScore >= 75
        ? copy.moistureGood
        : copy.moistureDryOrWet,
    spoilageFlags,
    storageRecommendation: isSpoiled
      ? copy.recSpoiled
      : isWarning
        ? copy.recSoon
        : storageCondition === 'Countertop (21°C)'
          ? copy.recFreshCounter
          : copy.recFreshFridge,
    degradationCurve: buildDegradationCurve(freshnessScore, storageCondition),
  };
}

export function recalibrateWithEdgeHeuristic(params: {
  freshnessScore: number;
  targetStorage: StorageCondition;
  language: SupportedLanguage;
}): {
  shelfLifeEstimate: string;
  storageRecommendation: string;
  degradationCurve: DegradationPoint[];
} {
  const { freshnessScore, targetStorage, language } = params;
  const copy = EDGE_TEXT[language];
  const isSpoiled = freshnessScore < 50;
  const isWarning = !isSpoiled && freshnessScore < 85;
  const baseDays = isSpoiled ? 0 : isWarning ? 1 : targetStorage === 'Countertop (21°C)' ? 2 : 5;

  return {
    shelfLifeEstimate: isSpoiled
      ? copy.shelfZeroDays
      : targetStorage === 'Countertop (21°C)'
        ? copy.shelfCounterDays(baseDays)
        : copy.shelfFridgeDays(baseDays),
    storageRecommendation: isSpoiled
      ? copy.recSpoiled
      : isWarning
        ? copy.recSoon
        : targetStorage === 'Countertop (21°C)'
          ? copy.recFreshCounter
          : copy.recFreshFridge,
    degradationCurve: buildDegradationCurve(freshnessScore, targetStorage),
  };
}

export async function runClientOpenFdaFallback(
  itemName: string,
  language: SupportedLanguage
): Promise<{ summary: string; sources: GroundingSource[] }> {
  const str = UPGRADE_STRINGS[language].recallsFallback;
  const cleaned = itemName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .pop() || itemName;

  const sources: GroundingSource[] = [
    {
      title: 'FDA Recalls, Market Withdrawals, & Safety Alerts',
      uri: 'https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts',
    },
    {
      title: 'USDA FSIS Food Recalls',
      uri: 'https://www.fsis.usda.gov/recalls',
    },
  ];

  try {
    const url = `https://api.fda.gov/food/enforcement.json?search=${encodeURIComponent(
      `product_description:${cleaned}`
    )}&sort=report_date:desc&limit=3`;
    const resp = await fetch(url);
    if (resp.ok) {
      const data = (await resp.json()) as {
        results?: Array<{
          recalling_firm?: string;
          reason_for_recall?: string;
          report_date?: string;
        }>;
      };
      const matches = data.results || [];
      if (matches.length > 0) {
        const bullets = matches
          .slice(0, 2)
          .map(
            (m) =>
              `• ${m.recalling_firm || itemName} (${m.report_date || ''}): ${(m.reason_for_recall || '').slice(0, 140)}`
          );
        return {
          summary: [
            `• ${str.foundMatchesPrefix} ${itemName}:`,
            ...bullets,
            `• ${str.generalSafetyTip}`,
          ].join('\n'),
          sources: [
            {
              title: `openFDA Enforcement Search (${cleaned})`,
              uri: url,
            },
            ...sources,
          ],
        };
      }
    }
  } catch {
    // Fall through to clean offline safety summary
  }

  return {
    summary: [`• ${str.noMatchesMsg}`, `• ${str.generalSafetyTip}`].join('\n'),
    sources,
  };
}

export async function answerAssistantWithEdgeFallback(params: {
  question: string;
  mode: ChatMode;
  pantryItems: PantryItem[];
  language: SupportedLanguage;
}): Promise<{ reply: string; modelUsed: string; sources: GroundingSource[] }> {
  const { question, mode, pantryItems, language } = params;
  const copy = EDGE_TEXT[language];

  if (mode === 'search') {
    const fda = await runClientOpenFdaFallback(question, language);
    return {
      reply: fda.summary,
      modelUsed: 'edge-openfda-offline',
      sources: fda.sources,
    };
  }

  const qLower = question.toLowerCase();
  const matchedTopic = FOOD_KNOWLEDGE_TOPICS.find(
    (topic) =>
      topic.keywords.some((kw) => qLower.includes(kw)) ||
      topic.title[language].toLowerCase().includes(qLower)
  );

  const active = pantryItems.filter((i) => i.status === 'active');
  const urgent = active
    .filter((i) => i.diagnostic.freshnessScore < 85 && i.diagnostic.freshnessScore >= 50)
    .map((i) => `${i.diagnostic.itemName} (${i.diagnostic.freshnessScore}%)`);

  const lines: string[] = [];
  if (matchedTopic) {
    lines.push(`${matchedTopic.title[language]}:`);
    for (const b of matchedTopic.bullets[language]) {
      lines.push(`• ${b}`);
    }
  } else {
    lines.push(copy.assistantReplyIntro);
    if (urgent.length > 0) {
      lines.push(`• ${copy.assistantPriorityHint} ${urgent.join(', ')}`);
    } else if (active.length === 0) {
      lines.push(`• ${copy.assistantNoPantry}`);
    }
    lines.push(`• ${copy.assistantGeneralTip}`);
  }

  return {
    reply: lines.join('\n'),
    modelUsed: 'edge-offline-knowledge',
    sources: [],
  };
}
