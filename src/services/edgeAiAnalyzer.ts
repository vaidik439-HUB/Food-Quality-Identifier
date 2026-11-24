import type { MobileNet } from '@tensorflow-models/mobilenet';
import type {
  ChatMode,
  DegradationPoint,
  GroundingSource,
  MicrobialRisk,
  PantryItem,
  ProduceDiagnostic,
  StorageCondition,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';

let mobilenetPromise: Promise<MobileNet | null> | null = null;
let loadedModel: MobileNet | null = null;

/**
 * Silently loads TensorFlow.js + MobileNet once in the background
 * so Offline Edge AI has zero cold-start delay when needed.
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
        return model;
      } catch (err) {
        console.warn('Edge AI model pre-warm deferred (using pixel heuristics):', err);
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
    assistantReplyIntro: string;
    assistantSearchNoMatch: string;
    assistantSearchMatch: string;
    assistantNoPantry: string;
    assistantPriorityHint: string;
    assistantGeneralTip: string;
  }
> = {
  en: {
    fallbackProduceName: 'Fresh Food Item',
    verdictActionFresh: 'Safe to Eat & Store',
    verdictActionSoon: 'Eat Within 1–2 Days',
    verdictActionSpoiled: 'Discard Safely',
    shelfFridgeDays: (d) => `${d}–${d + 2} days in fridge`,
    shelfCounterDays: (d) => `${d}–${d + 1} days at room temp`,
    shelfZeroDays: '0 days — do not eat',
    vitaminMsg: (pct) => `${pct}% natural goodness retained`,
    microbialLow: 'Surface looks clean with low chance of mold or spoilage.',
    microbialMod: 'Some dark or soft spots detected; eat soon before mold starts.',
    microbialHigh: 'High browning or mold-like patches spotted; unsafe to eat.',
    textureFirm: 'Even surface firmness with healthy structure.',
    textureSoft: 'Mild softening or uneven surface spots beginning to show.',
    textureWeak: 'Patchy surface breakdown and visible soft/spoiled zones.',
    colorBright: 'Natural bright color with minimal dark spots.',
    colorSpots: 'Noticeable brown or dull areas showing aging.',
    colorDark: 'Heavy dark spots or greenish-gray discoloration detected.',
    moistureGood: 'Balanced surface moisture without excess wetness.',
    moistureDryOrWet: 'Slight dryness or surface moisture buildup.',
    moistureSpoiled: 'Unhealthy dampness or decay marks on surface.',
    flagBrowning: 'Dark brown aging or bruising spots detected',
    flagMoldSpots: 'Possible fuzzy mold-like discoloration clusters',
    flagUnevenColor: 'Uneven ripeness and surface dullness',
    recFreshFridge: 'Keep cold and dry inside a clean container or crisper drawer.',
    recFreshCounter: 'Keep in a cool airy spot away from sunlight; refrigerate once ripe.',
    recSoon: 'Use this food first in today’s meal or smoothie and keep refrigerated.',
    recSpoiled: 'Do not taste or cut around spoiled spots. Seal in a bag and discard or compost safely.',
    assistantReplyIntro: 'Here is a simple kitchen answer:',
    assistantSearchNoMatch: 'Live FDA search found no active recalls for your food right now.',
    assistantSearchMatch: 'Recent FDA food recall notices matched — check brand labels carefully:',
    assistantNoPantry: 'Save a food item first so I can check what to cook today.',
    assistantPriorityHint: 'Eat or cook these soonest items first:',
    assistantGeneralTip: 'Keep cold foods at 4°C or below, separate bananas/avocados from leafy greens, and wash berries only right before eating.',
  },
  hi: {
    fallbackProduceName: 'खाने की वस्तु',
    verdictActionFresh: 'खाने के लिए सुरक्षित',
    verdictActionSoon: '1–2 दिन में खा लें',
    verdictActionSpoiled: 'सुरक्षित फेंक दें',
    shelfFridgeDays: (d) => `फ्रिज में ${d}–${d + 2} दिन`,
    shelfCounterDays: (d) => `कमरे में ${d}–${d + 1} दिन`,
    shelfZeroDays: '0 दिन — बिल्कुल न खाएं',
    vitaminMsg: (pct) => `${pct}% पोषण और ताज़गी बाकी है`,
    microbialLow: 'सतह साफ़ दिखती है और फफूंदी का खतरा बहुत कम है।',
    microbialMod: 'कुछ भूरे या नरम हिस्से दिखे हैं; फफूंदी से पहले जल्दी खा लें।',
    microbialHigh: 'काफी गहरे धब्बे या फफूंदी जैसे निशान दिखे हैं; खाना सुरक्षित नहीं है।',
    textureFirm: 'बनावट एक जैसी और मज़बूत दिखती है।',
    textureSoft: 'हल्की नरमी या असमान हिस्से शुरू हो रहे हैं।',
    textureWeak: 'सतह पर कई खराब और पिलपिले हिस्से दिख रहे हैं।',
    colorBright: 'रंग ताज़ा और चमकदार है, काले दाग नहीं हैं।',
    colorSpots: 'कुछ भूरे या फीके धब्बे उम्र बढ़ने का संकेत हैं।',
    colorDark: 'काफी काले दाग या हरा-सफेद बदरंग हिस्सा दिखा है।',
    moistureGood: 'सही नमी है, ज़्यादा गीलापन नहीं है।',
    moistureDryOrWet: 'हल्का सूखापन या सतह पर नमी जमा दिखती है।',
    moistureSpoiled: 'खराब गीलापन या सड़न के निशान मौजूद हैं।',
    flagBrowning: 'गहरे भूरे या दबे हुए दाग दिखे',
    flagMoldSpots: 'फफूंदी जैसे हरे-सफेद धब्बों का संदेह',
    flagUnevenColor: 'रंग फीका और असमान दिख रहा है',
    recFreshFridge: 'साफ़ डिब्बे या सब्ज़ी दराज में ठंडा और सूखा रखें।',
    recFreshCounter: 'धूप से दूर ठंडी हवादार जगह रखें; पकने पर फ्रिज में रख दें।',
    recSoon: 'इसे आज ही खाने या जूस में इस्तेमाल करें और फ्रिज में रखें।',
    recSpoiled: 'खराब हिस्से को काटकर भी न खाएं। थैली में बंद करके सुरक्षित फेंक दें।',
    assistantReplyIntro: 'यहाँ सरल और सीधा जवाब है:',
    assistantSearchNoMatch: 'ताज़ा FDA जांच में अभी इस खाने के लिए कोई सक्रिय रिकॉल नहीं मिला।',
    assistantSearchMatch: 'हालिया FDA सुरक्षा सूचना मिली है — पैकेट पर ब्रांड ध्यान से देखें:',
    assistantNoPantry: 'पहले कोई खाना सेव करें ताकि मैं बता सकूँ कि आज क्या बनाना है।',
    assistantPriorityHint: 'इन चीज़ों को सबसे पहले इस्तेमाल करें:',
    assistantGeneralTip: 'ठंडा खाना 4°C से नीचे फ्रिज में रखें, केले और एवोकाडो को हरी पत्तेदार सब्ज़ियों से दूर रखें, और बेरीज़ खाने से ठीक पहले धोएं।',
  },
  gu: {
    fallbackProduceName: 'ખોરાકની વસ્તુ',
    verdictActionFresh: 'ખાવા માટે સલામત',
    verdictActionSoon: '1–2 દિવસમાં ખાઈ લો',
    verdictActionSpoiled: 'સલામત ફેંકી દો',
    shelfFridgeDays: (d) => `ફ્રિજમાં ${d}–${d + 2} દિવસ`,
    shelfCounterDays: (d) => `રૂમના તાપમાને ${d}–${d + 1} દિવસ`,
    shelfZeroDays: '0 દિવસ — ખાશો નહીં',
    vitaminMsg: (pct) => `${pct}% કુદરતી પોષણ જળવાયું છે`,
    microbialLow: 'સપાટી ચોખ્ખી છે અને ફૂગ લાગવાનું જોખમ ઓછું છે.',
    microbialMod: 'થોડા ઘેરા કે નરમ ડાઘ દેખાય છે; ફૂગ થાય તે પહેલાં જલ્દી ખાઈ લો.',
    microbialHigh: 'વધુ કાળાશ અથવા ફૂગ જેવા ડાઘ દેખાય છે; ખાવું અસલામત છે.',
    textureFirm: 'બનાવટ એકસરખી અને મજબૂત લાગે છે.',
    textureSoft: 'થોડી નરમાશ કે અસમાન ભાગ દેખાવા લાગ્યા છે.',
    textureWeak: 'સપાટી પર ખરાબ અને નરમ પડેલા ભાગ સ્પષ્ટ છે.',
    colorBright: 'રંગ તાજો અને ચમકદાર છે, કાળા ડાઘ નથી.',
    colorSpots: 'થોડા ભૂરા અથવા ઝાંખા ડાઘ ઉંમર બતાવે છે.',
    colorDark: 'વધુ ઘેરા ડાઘ અથવા લીલાશ પડતો બગડેલો રંગ દેખાય છે.',
    moistureGood: 'ભેજનું પ્રમાણ યોગ્ય છે.',
    moistureDryOrWet: 'થોડી શુષ્કતા અથવા વધારાનો ભેજ દેખાય છે.',
    moistureSpoiled: 'બગડેલો ભેજ કે સડાના નિશાન દેખાય છે.',
    flagBrowning: 'ઘેરા ભૂરા કે દબાયેલા ડાઘ જણાયા',
    flagMoldSpots: 'ફૂગ જેવા લીલા-સફેદ ડાઘની શક્યતા',
    flagUnevenColor: 'રંગ ઝાંખો અને અસમાન જણાય છે',
    recFreshFridge: 'ચોખ્ખા ડબ્બા કે શાકભાજીના ખાનામાં ઠંડું અને કોરું રાખો.',
    recFreshCounter: 'તડકાથી દૂર હવાદાર જગ્યાએ રાખો; પાકી જાય ત્યારે ફ્રિજમાં મૂકો.',
    recSoon: 'આ ખોરાકને આજે જ રસોઈમાં વાપરી લો અને ફ્રિજમાં રાખો.',
    recSpoiled: 'બગડેલો ભાગ કાપીને પણ ન ખાઓ. કોથળીમાં બંધ કરીને સુરક્ષિત ફેંકી દો.',
    assistantReplyIntro: 'અહીં સરળ જવાબ છે:',
    assistantSearchNoMatch: 'તાજી FDA તપાસમાં આ ખોરાક માટે કોઈ સક્રિય રિકોલ મળ્યો નથી.',
    assistantSearchMatch: 'તાજેતરની FDA સુરક્ષા માહિતી મળી છે — પેકેટ પર બ્રાન્ડ તપાસો:',
    assistantNoPantry: 'આજે શું બનાવવું તે જાણવા પહેલાં કોઈ ખોરાક સેવ કરો.',
    assistantPriorityHint: 'સૌથી પહેલાં આ વસ્તુઓ વાપરો:',
    assistantGeneralTip: 'ઠંડો ખોરાક 4°C નીચે ફ્રિજમાં રાખો, કેળા અને એવોકાડોને લીલા પાંદડાથી દૂર રાખો અને બેરી ખાતા પહેલાં જ ધોવો.',
  },
  es: {
    fallbackProduceName: 'Alimento',
    verdictActionFresh: 'Seguro para Comer',
    verdictActionSoon: 'Comer en 1–2 Días',
    verdictActionSpoiled: 'Tirar a la Basura',
    shelfFridgeDays: (d) => `${d}–${d + 2} días en nevera`,
    shelfCounterDays: (d) => `${d}–${d + 1} días afuera`,
    shelfZeroDays: '0 días — no comer',
    vitaminMsg: (pct) => `${pct}% de frescura natural`,
    microbialLow: 'La superficie se ve limpia con bajo riesgo de moho.',
    microbialMod: 'Se ven zonas oscuras o blandas; cómelo pronto antes de que salga moho.',
    microbialHigh: 'Manchas oscuras fuertes o zonas tipo moho; no es seguro comerlo.',
    textureFirm: 'Superficie firme y uniforme.',
    textureSoft: 'Ligera suavidad o desgaste empezando a verse.',
    textureWeak: 'Zonas blandas o dañadas visibles en la superficie.',
    colorBright: 'Color natural vivo sin manchas oscuras importantes.',
    colorSpots: 'Áreas marrones u opacas que muestran madurez.',
    colorDark: 'Muchas manchas oscuras o tonos verdosos/grises de daño.',
    moistureGood: 'Humedad natural equilibrada.',
    moistureDryOrWet: 'Un poco seco o con humedad superficial.',
    moistureSpoiled: 'Humedad dañina o señales claras de descomposición.',
    flagBrowning: 'Manchas marrones oscuras o golpes detectados',
    flagMoldSpots: 'Posibles puntos de moho verdoso o blanco',
    flagUnevenColor: 'Color desigual o apagado',
    recFreshFridge: 'Guárdalo frío y seco en un recipiente limpio dentro de la nevera.',
    recFreshCounter: 'Déjalo en un lugar fresco sin sol directo y refrigéralo al madurar.',
    recSoon: 'Úsalo primero en tu comida de hoy y mantenlo refrigerado.',
    recSpoiled: 'No cortes solo la parte mala. Mételo en una bolsa cerrada y tíralo.',
    assistantReplyIntro: 'Aquí tienes una respuesta clara:',
    assistantSearchNoMatch: 'La búsqueda oficial FDA no encontró alertas activas ahora.',
    assistantSearchMatch: 'Se encontraron alertas recientes de la FDA — revisa la marca:',
    assistantNoPantry: 'Guarda un alimento primero para sugerir qué cocinar hoy.',
    assistantPriorityHint: 'Usa primero estos alimentos:',
    assistantGeneralTip: 'Mantén la nevera a 4°C o menos, separa plátanos/aguacates de hojas verdes y lava las fresas justo antes de comer.',
  },
  fr: {
    fallbackProduceName: 'Aliment',
    verdictActionFresh: 'Bon à Manger',
    verdictActionSoon: 'Manger sous 1–2 Jours',
    verdictActionSpoiled: 'Jeter en Sécurité',
    shelfFridgeDays: (d) => `${d}–${d + 2} jours au frigo`,
    shelfCounterDays: (d) => `${d}–${d + 1} jours à température ambiante`,
    shelfZeroDays: '0 jour — ne pas manger',
    vitaminMsg: (pct) => `${pct}% de fraîcheur conservée`,
    microbialLow: 'Surface propre avec faible risque de moisissure.',
    microbialMod: 'Quelques zones sombres ou molles ; à consommer vite.',
    microbialHigh: 'Fort brunissement ou taches de moisissure ; impropre à manger.',
    textureFirm: 'Texture ferme et régulière.',
    textureSoft: 'Léger ramollissement visible.',
    textureWeak: 'Zones molles ou abîmées visibles en surface.',
    colorBright: 'Couleur naturelle vive avec peu de défauts.',
    colorSpots: 'Zones brunes ou ternes montrant le vieillissement.',
    colorDark: 'Nombreuses taches sombres ou décoloration verdâtre.',
    moistureGood: 'Humidité équilibrée.',
    moistureDryOrWet: 'Légère sécheresse ou humidité en surface.',
    moistureSpoiled: 'Humidité anormale ou signes de pourriture.',
    flagBrowning: 'Taches brunes sombres ou meurtrissures repérées',
    flagMoldSpots: 'Zones suspectes pouvant être de la moisissure',
    flagUnevenColor: 'Couleur terne ou irrégulière',
    recFreshFridge: 'Gardez au froid et au sec dans une boîte propre au réfrigérateur.',
    recFreshCounter: 'Gardez dans un endroit frais à l’abri du soleil puis mettez au frigo.',
    recSoon: 'Cuisinez-le en priorité aujourd’hui et laissez-le au frigo.',
    recSpoiled: 'Ne coupez pas autour des taches. Fermez dans un sac et jetez.',
    assistantReplyIntro: 'Voici une réponse simple :',
    assistantSearchNoMatch: 'Aucun rappel FDA actif trouvé pour cet aliment pour le moment.',
    assistantSearchMatch: 'Rappels FDA récents trouvés — vérifiez la marque sur l’emballage :',
    assistantNoPantry: 'Enregistrez un aliment pour voir ce qu’il faut cuisiner en priorité.',
    assistantPriorityHint: 'Utilisez ces aliments en premier :',
    assistantGeneralTip: 'Gardez le frigo à 4°C ou moins, séparez bananes/avocats des salades et lavez les baies juste avant de manger.',
  },
  ar: {
    fallbackProduceName: 'صنف غذائي',
    verdictActionFresh: 'آمن للأكل',
    verdictActionSoon: 'يُؤكل خلال يوم أو يومين',
    verdictActionSpoiled: 'تخلص منه بأمان',
    shelfFridgeDays: (d) => `${d}–${d + 2} أيام في الثلاجة`,
    shelfCounterDays: (d) => `${d}–${d + 1} أيام خارج الثلاجة`,
    shelfZeroDays: '0 يوم — لا تأكله',
    vitaminMsg: (pct) => `يحتفظ بـ ${pct}% من قيمته الطبيعية`,
    microbialLow: 'السطح نظيف واحتمال العفن أو التلف منخفض.',
    microbialMod: 'توجد بعض البقع الداكنة أو الطرية؛ كله قريباً قبل ظهور العفن.',
    microbialHigh: 'بقع داكنة كثيرة أو علامات تشبه العفن؛ غير آمن للأكل.',
    textureFirm: 'القوام متماسك ومتجانس.',
    textureSoft: 'بداية ليونة خفيفة أو تغير بسيط في القوام.',
    textureWeak: 'مناطق طرية أو تالفة واضحة على السطح.',
    colorBright: 'لون طبيعي مشرق بدون بقع داكنة.',
    colorSpots: 'مناطق بنية أو باهتة تدل على النضج الزائد.',
    colorDark: 'بقع داكنة واضحة أو تغير لون مائل للأخضر والرمادي.',
    moistureGood: 'رطوبة طبيعية متوازنة.',
    moistureDryOrWet: 'جفاف خفيف أو رطوبة زائدة على السطح.',
    moistureSpoiled: 'رطوبة غير صحية أو علامات تعفن.',
    flagBrowning: 'تم رصد بقع بنية داكنة أو كدمات',
    flagMoldSpots: 'احتمال وجود بقع عفن خضراء أو بيضاء',
    flagUnevenColor: 'لون غير متجانس أو باهت',
    recFreshFridge: 'احفظه بارداً وجافاً داخل علبة نظيفة في الثلاجة.',
    recFreshCounter: 'احفظه في مكان بارد وجيد التهوية ثم انقله للثلاجة عند النضج.',
    recSoon: 'استخدم هذا الطعام أولاً في وجبة اليوم واحفظه بالثلاجة.',
    recSpoiled: 'لا تقطع الجزء التالف وتأكل الباقي. ضعه في كيس مغلق وارمه بأمان.',
    assistantReplyIntro: 'إليك إجابة واضحة:',
    assistantSearchNoMatch: 'لا توجد تحذيرات سحب FDA نشطة لهذا الطعام حالياً.',
    assistantSearchMatch: 'تم العثور على تحذيرات FDA حديثة — تحقق من اسم الشركة:',
    assistantNoPantry: 'احفظ طعاماً أولاً لأساعدك في اختيار ما تطبخه اليوم.',
    assistantPriorityHint: 'استخدم هذه الأطعمة أولاً:',
    assistantGeneralTip: 'احفظ الأطعمة الباردة تحت 4°C، وأبعد الموز والأفوكادو عن الورقيات الخضراء، واغسل التوت قبل الأكل مباشرة.',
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
      vibrancyScore: 80,
      uniformityScore: 82,
      moistureSheenScore: 84,
      dominantHue: 'green',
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

  // Step by 2 pixels for ultra-fast <5ms analysis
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

    // Dark/brown oxidation spot detection (low luminance + brownish/warm muddy tone)
    if (lum < 0.26 && (hue < 50 || sat < 0.35)) {
      brownCount += 1;
    }
    // Mold-like bluish-green/gray-white fuzzy cluster heuristic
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

  const vibrancyScore = Math.round(Math.max(15, Math.min(98, avgSat * 115 + 22 - browningRatio * 55)));
  const uniformityScore = Math.round(Math.max(15, Math.min(98, 96 - Math.sqrt(lumVariance) * 145)));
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
    dominantHue,
  };
}

function matchFoodFromPredictions(
  predictions: Array<{ className: string; probability: number }>,
  itemHint: string | undefined,
  dominantHue: PixelStats['dominantHue'],
  language: SupportedLanguage
): { itemName: string; category: string } {
  const combinedText = `${itemHint || ''} ${predictions.map((p) => p.className).join(' ')}`.toLowerCase();

  for (const entry of FOOD_DICTIONARY) {
    if (entry.keywords.some((kw) => combinedText.includes(kw))) {
      return {
        itemName: entry.names[language],
        category: CATEGORY_LABELS[entry.categoryKey][language],
      };
    }
  }

  if (itemHint && itemHint.trim().length > 1) {
    return {
      itemName: itemHint.trim(),
      category: CATEGORY_LABELS.produce[language],
    };
  }

  // Fallback cue based on color dominance if MobileNet gave non-food label or couldn't load offline
  if (dominantHue === 'green') {
    return {
      itemName: FOOD_DICTIONARY[7].names[language],
      category: CATEGORY_LABELS.greens[language],
    };
  }
  if (dominantHue === 'red') {
    return {
      itemName: FOOD_DICTIONARY[5].names[language],
      category: CATEGORY_LABELS.produce[language],
    };
  }
  if (dominantHue === 'yellow') {
    return {
      itemName: FOOD_DICTIONARY[2].names[language],
      category: CATEGORY_LABELS.produce[language],
    };
  }

  return {
    itemName: EDGE_TEXT[language].fallbackProduceName,
    category: CATEGORY_LABELS.produce[language],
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
  const { itemName, category } = matchFoodFromPredictions(
    predictions,
    itemHint,
    stats.dominantHue,
    language
  );

  // Derive realistic spoilage & freshness score from pixel heuristics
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

  const verdictAction = isSpoiled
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

  const topConfidence = predictions[0]?.probability
    ? Math.min(96, Math.max(78, Math.round(78 + predictions[0].probability * 18)))
    : 82;

  return {
    itemName,
    category,
    freshnessScore,
    verdict,
    verdictAction,
    confidence: topConfidence,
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

  const active = pantryItems.filter((i) => i.status === 'active');
  const urgent = active
    .filter((i) => i.diagnostic.freshnessScore < 85 && i.diagnostic.freshnessScore >= 50)
    .map((i) => `${i.diagnostic.itemName} (${i.diagnostic.freshnessScore}%)`);

  const lines: string[] = [copy.assistantReplyIntro];
  if (urgent.length > 0) {
    lines.push(`• ${copy.assistantPriorityHint} ${urgent.join(', ')}`);
  } else if (active.length === 0) {
    lines.push(`• ${copy.assistantNoPantry}`);
  }
  lines.push(`• ${copy.assistantGeneralTip}`);

  return {
    reply: lines.join('\n'),
    modelUsed: 'edge-offline-assistant',
    sources: [],
  };
}
