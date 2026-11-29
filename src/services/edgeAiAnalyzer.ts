import type {
  ChatMode,
  DegradationPoint,
  GroundingSource,
  PantryItem,
  ProduceDiagnostic,
  StorageCondition,
} from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { UPGRADE_STRINGS } from '../i18n/upgradeStrings';
import { FOOD_KNOWLEDGE_TOPICS } from '../data/knowledgeBase';

/**
 * TensorFlow.js freshness scoring audit result (Milestone 2):
 * The bundled `@tensorflow-models/mobilenet` weights are generic 1000-class ImageNet
 * object recognition weights, NOT a trained food-spoilage/freshness classifier, and
 * HSV pixel heuristics cannot reliably detect spoilage or biological hazards.
 * Therefore local TensorFlow freshness inference is explicitly disabled so the app
 * never fabricates fake freshness scores when Cloud Gemini Vision is unavailable.
 */
export const EDGE_FRESHNESS_MODEL_AVAILABLE = false;

export const EDGE_MODEL_UNAVAILABLE_REASON =
  'No verified offline TensorFlow food-freshness model is installed. Please sign in with a verified Google account to run Cloud Gemini Vision analysis.';

export function isOfflineEdgeModelCached(): boolean {
  return false;
}

export async function prewarmEdgeAiModel(): Promise<null> {
  return null;
}

export async function analyzeProduceWithEdgeAi(_params: {
  base64: string;
  mimeType: string;
  storageCondition: StorageCondition;
  language: SupportedLanguage;
  itemHint?: string;
}): Promise<ProduceDiagnostic> {
  throw new Error(EDGE_MODEL_UNAVAILABLE_REASON);
}

const HELPER_TEXT: Record<
  SupportedLanguage,
  {
    shelfFridgeDays: (d: number) => string;
    shelfCounterDays: (d: number) => string;
    shelfZeroDays: string;
    recFreshFridge: string;
    recFreshCounter: string;
    recSoon: string;
    recSpoiled: string;
    assistantReplyIntro: string;
    assistantNoPantry: string;
    assistantPriorityHint: string;
    assistantGeneralTip: string;
  }
> = {
  en: {
    shelfFridgeDays: (d) => `~${d}–${d + 2} days refrigerated (est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} days at room temp (est.)`,
    shelfZeroDays: '0 days — do not taste or eat',
    recFreshFridge: 'Keep cold (<=4°C) and dry inside a clean container or crisper drawer.',
    recFreshCounter: 'Keep in a cool airy spot away from sunlight; refrigerate once ripe.',
    recSoon: 'Use this food first today and keep refrigerated. Discard immediately if odor turns sour.',
    recSpoiled: 'Do not taste or cut around moldy/spoiled parts. Seal in a bag and discard safely.',
    assistantReplyIntro: 'Kitchen & Food Safety Guidance:',
    assistantNoPantry: 'Save a food item in Smart Pantry first to get personalized cook-first tips.',
    assistantPriorityHint: 'Use these pantry items first:',
    assistantGeneralTip:
      'Keep fridge <=4°C, store cooked leftovers within 2 hours, and remember a photo or date alone cannot guarantee invisible safety.',
  },
  hi: {
    shelfFridgeDays: (d) => `लगभग ${d}–${d + 2} दिन फ्रिज में (अनुमानित)`,
    shelfCounterDays: (d) => `लगभग ${d}–${d + 1} दिन कमरे में (अनुमानित)`,
    shelfZeroDays: '0 दिन — बिल्कुल न खाएं',
    recFreshFridge: 'साफ़ डिब्बे या सब्ज़ी दराज में 4°C से नीचे ठंडा रखें।',
    recFreshCounter: 'धूप से दूर ठंडी हवादार जगह रखें; पकने पर फ्रिज में रखें।',
    recSoon: 'इसे आज ही इस्तेमाल करें और फ्रिज में रखें। खट्टी गंध आए तो फेंक दें।',
    recSpoiled: 'खराब हिस्से को काटकर भी न खाएं। थैली में बंद करके फेंक दें।',
    assistantReplyIntro: 'रसोई और फूड सेफ्टी सलाह:',
    assistantNoPantry: 'व्यक्तिगत सुझाव के लिए पहले स्मार्ट पेंट्री में कोई खाना सेव करें।',
    assistantPriorityHint: 'इन चीज़ों को सबसे पहले उपयोग करें:',
    assistantGeneralTip:
      'फ्रिज 4°C से नीचे रखें, पका खाना 2 घंटे में ठंडा करें, और याद रखें केवल फोटो या तारीख से अदृश्य बैक्टीरिया की जांच नहीं होती।',
  },
  gu: {
    shelfFridgeDays: (d) => `આશરે ${d}–${d + 2} દિવસ ફ્રિજમાં (અંદાજ)`,
    shelfCounterDays: (d) => `આશરે ${d}–${d + 1} દિવસ બહાર (અંદાજ)`,
    shelfZeroDays: '0 દિવસ — ખાશો નહીં',
    recFreshFridge: 'ચોખ્ખા ડબ્બામાં 4°C નીચે ઠંડું અને કોરું રાખો.',
    recFreshCounter: 'તડકાથી દૂર હવાદાર જગ્યાએ રાખો; પાકે ત્યારે ફ્રિજમાં મૂકો.',
    recSoon: 'આ ખોરાક આજે જ રસોઈમાં વાપરો. ખરાબ વાસ આવે તો ફેંકી દો.',
    recSpoiled: 'બગડેલો ભાગ કાપીને પણ ન ખાઓ. કોથળીમાં બંધ કરીને સુરક્ષિત ફેંકી દો.',
    assistantReplyIntro: 'રસોડું અને ફૂડ સેફ્ટી માર્ગદર્શન:',
    assistantNoPantry: 'વ્યક્તિગત સલાહ માટે પહેલા સ્માર્ટ પેન્ટ્રીમાં ખોરાક ઉમેરો.',
    assistantPriorityHint: 'સૌથી પહેલાં આ વસ્તુઓ વાપરો:',
    assistantGeneralTip:
      'ફ્રિજ 4°C નીચે રાખો અને યાદ રાખો કે માત્ર ફોટો કે તારીખ અદ્રશ્ય બેક્ટેરિયાની ખાતરી આપી શકતી નથી.',
  },
  es: {
    shelfFridgeDays: (d) => `~${d}–${d + 2} días en nevera (est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} días afuera (est.)`,
    shelfZeroDays: '0 días — no comer',
    recFreshFridge: 'Mantén en nevera (<=4°C) en recipiente limpio.',
    recFreshCounter: 'Lugar fresco y ventilado; refrigera al madurar.',
    recSoon: 'Úsalo hoy y mantenlo frío.',
    recSpoiled: 'Desecha en bolsa cerrada sin probar.',
    assistantReplyIntro: 'Guía de cocina y seguridad:',
    assistantNoPantry: 'Guarda un alimento para recibir consejos personalizados.',
    assistantPriorityHint: 'Usa primero estos alimentos:',
    assistantGeneralTip: 'Nevera <=4°C; una foto o fecha nunca prueba seguridad microbiológica total.',
  },
  fr: {
    shelfFridgeDays: (d) => `~${d}–${d + 2} j au frigo (est.)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} j dehors (est.)`,
    shelfZeroDays: '0 jour — ne pas manger',
    recFreshFridge: 'Garder au frais (<=4°C) et au sec.',
    recFreshCounter: 'Endroit frais, puis réfrigérateur.',
    recSoon: 'Cuisiner en priorité aujourd’hui.',
    recSpoiled: 'Jeter dans un sac fermé sans goûter.',
    assistantReplyIntro: 'Conseils cuisine et sécurité :',
    assistantNoPantry: 'Ajoutez un aliment pour des conseils personnalisés.',
    assistantPriorityHint: 'À utiliser en premier :',
    assistantGeneralTip: 'Frigo <=4°C ; une photo ne garantit jamais la sécurité microbiologique.',
  },
  ar: {
    shelfFridgeDays: (d) => `~${d}–${d + 2} أيام في الثلاجة (تقديري)`,
    shelfCounterDays: (d) => `~${d}–${d + 1} أيام خارجاً (تقديري)`,
    shelfZeroDays: '0 يوم — لا تأكله',
    recFreshFridge: 'احفظه مبرداً تحت 4 درجات مئوية.',
    recFreshCounter: 'مكان بارد وجيد التهوية ثم الثلاجة.',
    recSoon: 'استخدمه اليوم وتخلص منه إذا تغيرت رائحته.',
    recSpoiled: 'تخلص منه في كيس مغلق.',
    assistantReplyIntro: 'إرشادات السلامة الغذائية:',
    assistantNoPantry: 'أضف طعاماً أولاً للحصول على نصائح مخصصة.',
    assistantPriorityHint: 'استخدم هذه الأطعمة أولاً:',
    assistantGeneralTip: 'الثلاجة تحت 4 درجات مئوية؛ الصورة لا تثبت السلامة الميكروبية.',
  },
};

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
  const copy = HELPER_TEXT[language];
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
  const cleaned =
    itemName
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
  const copy = HELPER_TEXT[language];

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
