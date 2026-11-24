import type { DietaryFilter, PantryItem, RescueRecipe } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';

interface MealDbFilterItem {
  idMeal: string;
  strMeal: string;
}

interface MealDbDetailItem {
  idMeal: string;
  strMeal: string;
  strInstructions?: string;
  strCategory?: string;
  [key: string]: string | undefined;
}

const DIFFICULTY_BY_LANG: Record<SupportedLanguage, string> = {
  en: 'Easy',
  hi: 'आसान',
  gu: 'સરળ',
  es: 'Fácil',
  fr: 'Facile',
  ar: 'سهل',
};

const OFFLINE_RECIPES: Record<SupportedLanguage, RescueRecipe[]> = {
  en: [
    {
      title: '10-Minute Fresh Kitchen Bowl',
      prepMinutes: 10,
      difficulty: 'Easy',
      usesUrgentItems: ['Fresh Produce'],
      pantryIngredients: ['1–2 cups chopped ripe fruit or greens', '1 tbsp lemon juice', '1 pinch salt & olive oil (or honey for fruit)'],
      steps: [
        'Wash all safe ingredients well under cool water and pat dry.',
        'Cut away any tiny soft spots, then dice into bite-sized pieces.',
        'Toss gently with lemon juice so everything stays bright and serve right away.',
      ],
      wasteSavedNote: 'Turns soon-to-spoil produce into a fast healthy meal in 10 minutes.',
    },
    {
      title: 'Quick Skillet Stir-Up',
      prepMinutes: 15,
      difficulty: 'Easy',
      usesUrgentItems: ['Vegetables'],
      pantryIngredients: ['2 cups chopped vegetables or greens', '1 tbsp cooking oil', '1 clove garlic or mild spices', 'Cooked rice or toast'],
      steps: [
        'Warm oil in a pan over medium heat for 1 minute.',
        'Add chopped firm vegetables first and cook 4 minutes until tender.',
        'Stir in soft greens and seasonings for 2 more minutes and serve warm.',
      ],
      wasteSavedNote: 'Saves soft veggies before they wilt and locks in nutrients.',
    },
    {
      title: 'Creamy Smoothie Blend',
      prepMinutes: 5,
      difficulty: 'Easy',
      usesUrgentItems: ['Ripe Fruit'],
      pantryIngredients: ['1 cup ripe berries or banana/avocado', '1 cup milk, yogurt, or water', 'Ice cubes'],
      steps: [
        'Rinse fresh fruit and remove stems or pits.',
        'Blend fruit with milk or yogurt for 30 seconds until smooth.',
        'Pour into a glass and enjoy cold right away.',
      ],
      wasteSavedNote: 'Uses up soft ripe fruits immediately with zero waste.',
    },
  ],
  hi: [
    {
      title: '10 मिनट का ताज़ा किचन बाउल',
      prepMinutes: 10,
      difficulty: 'आसान',
      usesUrgentItems: ['ताज़ा खाना'],
      pantryIngredients: ['1–2 कप कटे हुए फल या सब्ज़ी', '1 चम्मच नींबू का रस', 'चुटकी भर नमक या शहद'],
      steps: [
        'सभी सुरक्षित चीज़ों को साफ़ ठंडे पानी से अच्छी तरह धो लें।',
        'छोटे टुकड़ों में काट लें और किसी भी हल्के नरम हिस्से को हटा दें।',
        'ऊपर से नींबू का रस मिलाकर तुरंत परोसें।',
      ],
      wasteSavedNote: 'जल्दी खराब होने वाले खाने को 10 मिनट में स्वादिष्ट नाश्ते में बदलता है।',
    },
    {
      title: 'झटपट कढ़ाही सब्ज़ी टोस्ट',
      prepMinutes: 15,
      difficulty: 'आसान',
      usesUrgentItems: ['सब्ज़ियाँ'],
      pantryIngredients: ['2 कप कटी सब्ज़ियाँ', '1 चम्मच तेल या मक्खन', 'हल्का नमक और जीरा'],
      steps: [
        'कढ़ाही में थोड़ा तेल मध्यम आंच पर गरम करें।',
        'कटी हुई सब्ज़ियाँ डालकर 5 मिनट नरम होने तक पकाएं।',
        'रोटी, चावल या टोस्ट के साथ गरमा-गरम खाएं।',
      ],
      wasteSavedNote: 'नरम पड़ती सब्ज़ियों को खराब होने से पहले बचाता है।',
    },
    {
      title: '5 मिनट फ्रूट स्मूदी',
      prepMinutes: 5,
      difficulty: 'आसान',
      usesUrgentItems: ['पके फल'],
      pantryIngredients: ['1 कप पकी बेरी या केला/एवोकाडो', '1 कप दूध या दही', 'बर्फ के टुकड़े'],
      steps: [
        'फलों को धोकर डंठल और बीज निकाल दें।',
        'दूध या दही के साथ मिक्सर में 30 सेकंड पीस लें।',
        'तुरंत ठंडा परोसें।',
      ],
      wasteSavedNote: 'ज़्यादा पके फलों का तुरंत सही उपयोग करता है।',
    },
  ],
  gu: [
    {
      title: '10 મિનિટનો તાજો કિચન બાઉલ',
      prepMinutes: 10,
      difficulty: 'સરળ',
      usesUrgentItems: ['તાજો ખોરાક'],
      pantryIngredients: ['1–2 કપ સમારેલા ફળ કે શાક', '1 ચમચી લીંબુનો રસ', 'ચપટી મીઠું અથવા મધ'],
      steps: [
        'બધી સલામત વસ્તુઓને ઠંડા ચોખ્ખા પાણીથી ધોઈ લો.',
        'નાના ટુકડામાં કાપી લો.',
        'ઉપર થોડો લીંબુ રસ ભેળવીને તરત પીરસો.',
      ],
      wasteSavedNote: 'જલ્દી વપરાય તેવા ખોરાકને 10 મિનિટમાં સરળ નાસ્તો બનાવે છે.',
    },
    {
      title: 'ઝટપટ વઘારેલા શાકભાજી',
      prepMinutes: 15,
      difficulty: 'સરળ',
      usesUrgentItems: ['શાકભાજી'],
      pantryIngredients: ['2 કપ સમારેલા શાક', '1 ચમચી તેલ', 'મીઠું અને હળદર'],
      steps: [
        'કડાઈમાં મધ્યમ તાપે 1 ચમચી તેલ ગરમ કરો.',
        'શાકભાજી ઉમેરીને 5 મિનિટ નરમ થાય ત્યાં સુધી સાંતળો.',
        'રોટલી કે ભાત સાથે ગરમ ખાઓ.',
      ],
      wasteSavedNote: 'નરમ પડતા શાકભાજીને બગડતા પહેલાં બચાવે છે.',
    },
    {
      title: '5 મિનિટ ફ્રૂટ સ્મૂધી',
      prepMinutes: 5,
      difficulty: 'સરળ',
      usesUrgentItems: ['પાકા ફળ'],
      pantryIngredients: ['1 કપ પાકેલી સ્ટ્રોબેરી કે કેળા', '1 કપ દૂધ કે દહીં', 'બરફના ટુકડા'],
      steps: [
        'ફળ ધોઈને ઠળિયા અને પાંદડા કાઢી નાખો.',
        'દૂધ કે દહીં સાથે 30 સેકન્ડ બ્લેન્ડ કરો.',
        'તરત જ ઠંડું પીવો.',
      ],
      wasteSavedNote: 'પાકેલા ફળોનો બગાડ અટકાવી તરત સ્વાદિષ્ટ પીણું બનાવે છે.',
    },
  ],
  es: [
    {
      title: 'Bol Fresco en 10 Minutos',
      prepMinutes: 10,
      difficulty: 'Fácil',
      usesUrgentItems: ['Alimentos Frescos'],
      pantryIngredients: ['1–2 tazas de fruta o verduras picadas', '1 cucharada de limón', 'Pizca de sal y aceite de oliva'],
      steps: [
        'Lava bien todos los ingredientes seguros con agua fría.',
        'Corta en trozos pequeños y quita partes muy blandas.',
        'Mezcla con unas gotas de limón y sirve enseguida.',
      ],
      wasteSavedNote: 'Aprovecha alimentos maduros en una comida rápida y saludable.',
    },
    {
      title: 'Salteado Rápido de Sartén',
      prepMinutes: 15,
      difficulty: 'Fácil',
      usesUrgentItems: ['Verduras'],
      pantryIngredients: ['2 tazas de verduras picadas', '1 cucharada de aceite', 'Sal y especias suaves'],
      steps: [
        'Calienta el aceite en una sartén a fuego medio.',
        'Agrega las verduras y cocina 5 minutos moviendo suavemente.',
        'Sirve caliente con arroz, tortilla o pan.',
      ],
      wasteSavedNote: 'Rescata verduras antes de que se pongan blandas.',
    },
    {
      title: 'Batido Cremoso de Frutas',
      prepMinutes: 5,
      difficulty: 'Fácil',
      usesUrgentItems: ['Fruta Madura'],
      pantryIngredients: ['1 taza de fresas o plátano/aguacate', '1 taza de leche o yogur', 'Hielo al gusto'],
      steps: [
        'Lava la fruta y retira hojas o huesos.',
        'Licúa con la leche o yogur por 30 segundos.',
        'Sirve frío de inmediato.',
      ],
      wasteSavedNote: 'Evita desperdiciar fruta madura con una bebida nutritiva.',
    },
  ],
  fr: [
    {
      title: 'Bol Frais en 10 Minutes',
      prepMinutes: 10,
      difficulty: 'Facile',
      usesUrgentItems: ['Aliments Frais'],
      pantryIngredients: ['1–2 tasses de fruits ou légumes coupés', '1 c. à soupe de jus de citron', 'Filet d’huile d’olive ou yaourt'],
      steps: [
        'Rincez bien les aliments sains sous l’eau froide.',
        'Coupez en petits morceaux et retirez les tiges.',
        'Mélangez avec un peu de citron et servez aussitôt.',
      ],
      wasteSavedNote: 'Transforme les aliments mûrs en un repas sain sans attente.',
    },
    {
      title: 'Poêlée Rapide de Légumes',
      prepMinutes: 15,
      difficulty: 'Facile',
      usesUrgentItems: ['Légumes'],
      pantryIngredients: ['2 tasses de légumes coupés', '1 c. à soupe d’huile', 'Sel et herbes douces'],
      steps: [
        'Chauffez l’huile dans une poêle à feu moyen.',
        'Faites revenir les légumes 5 à 6 minutes en remuant.',
        'Servez chaud avec du riz ou du pain grillé.',
      ],
      wasteSavedNote: 'Sauve les légumes avant qu’ils ne flétrissent.',
    },
    {
      title: 'Smoothie Express aux Fruits',
      prepMinutes: 5,
      difficulty: 'Facile',
      usesUrgentItems: ['Fruits Mûrs'],
      pantryIngredients: ['1 tasse de fraises ou banane/avocat', '1 verre de lait ou yaourt', 'Quelques glaçons'],
      steps: [
        'Rincez les fruits et retirez les noyaux ou feuilles.',
        'Mixez 30 secondes jusqu’à obtenir une texture lisse.',
        'Dégustez bien frais tout de suite.',
      ],
      wasteSavedNote: 'Utilise les fruits bien mûrs sans aucun gaspillage.',
    },
  ],
  ar: [
    {
      title: 'طبق طازج في 10 دقائق',
      prepMinutes: 10,
      difficulty: 'سهل',
      usesUrgentItems: ['أطعمة طازجة'],
      pantryIngredients: ['كوب إلى كوبين فواكه أو خضار مقطعة', 'ملعقة عصير ليمون', 'رشة ملح وزيت زيتون'],
      steps: [
        'اغسل جميع المكونات الصالحة جيداً بالماء البارد.',
        'قطّعها إلى قطع صغيرة وأزل الأجزاء القاسية.',
        'أضف عصير الليمون وقدّمها فوراً.',
      ],
      wasteSavedNote: 'يحوّل الأطعمة القريبة من النضج إلى وجبة سريعة وصحية.',
    },
    {
      title: 'خضار سريعة في المقلاة',
      prepMinutes: 15,
      difficulty: 'سهل',
      usesUrgentItems: ['خضروات'],
      pantryIngredients: ['كوبان خضار مقطعة', 'ملعقة زيت', 'ملح وبهارات خفيفة'],
      steps: [
        'سخّن الزيت في مقلاة على نار متوسطة.',
        'أضف الخضار وقلبها لمدة 5 دقائق حتى تلين.',
        'قدّمها دافئة مع الخبز أو الأرز.',
      ],
      wasteSavedNote: 'ينقذ الخضار قبل أن تذبل ويحفظ قيمتها الغذائية.',
    },
    {
      title: 'عصير سموذي في 5 دقائق',
      prepMinutes: 5,
      difficulty: 'سهل',
      usesUrgentItems: ['فواكه ناضجة'],
      pantryIngredients: ['كوب فراولة أو موز أو أفوكادو', 'كوب حليب أو زبادي', 'مكعبات ثلج'],
      steps: [
        'اغسل الفاكهة وأزل البذور والأوراق.',
        'اخلطها في الخلاط مع الحليب أو الزبادي لمدة 30 ثانية.',
        'اسكبها في كوب واشربها باردة فوراً.',
      ],
      wasteSavedNote: 'يستفيد من الفاكهة الناضجة فوراً بدون أي هدر.',
    },
  ],
};

function cleanIngredientSearchTerm(rawName: string): string {
  return rawName
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .pop() || 'avocado';
}

export async function fetchKeylessRescueRecipes(params: {
  safeItems: PantryItem[];
  dietaryFilter: DietaryFilter;
  language: SupportedLanguage;
}): Promise<RescueRecipe[]> {
  const { safeItems, dietaryFilter, language } = params;
  const offlineSet = OFFLINE_RECIPES[language].map((recipe, idx) => ({
    ...recipe,
    usesUrgentItems:
      safeItems[idx]?.diagnostic.itemName
        ? [safeItems[idx].diagnostic.itemName]
        : safeItems[0]?.diagnostic.itemName
          ? [safeItems[0].diagnostic.itemName]
          : recipe.usesUrgentItems,
  }));

  // For non-English locales, prioritize fully localized easy recipes while optionally enriching from TheMealDB for English
  if (language !== 'en') {
    const filtered =
      dietaryFilter === 'Quick < 20m'
        ? offlineSet.filter((r) => r.prepMinutes <= 15)
        : offlineSet;
    return filtered.length > 0 ? filtered : offlineSet;
  }

  const prioritized = [...safeItems].sort(
    (a, b) => a.diagnostic.freshnessScore - b.diagnostic.freshnessScore
  );
  const firstIngredient = prioritized[0]
    ? cleanIngredientSearchTerm(prioritized[0].diagnostic.itemName)
    : 'avocado';

  try {
    const filterResp = await fetch(
      `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(firstIngredient)}`
    );
    if (!filterResp.ok) {
      return offlineSet;
    }
    const filterData = (await filterResp.json()) as { meals?: MealDbFilterItem[] | null };
    const mealList = (filterData.meals || []).slice(0, 3);
    if (mealList.length === 0) {
      return offlineSet;
    }

    const detailed = await Promise.all(
      mealList.map(async (m) => {
        try {
          const detailResp = await fetch(
            `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(m.idMeal)}`
          );
          if (!detailResp.ok) return null;
          const detailJson = (await detailResp.json()) as { meals?: MealDbDetailItem[] };
          return detailJson.meals?.[0] || null;
        } catch {
          return null;
        }
      })
    );

    const mapped: RescueRecipe[] = detailed
      .filter((d): d is MealDbDetailItem => Boolean(d))
      .map((meal) => {
        const ingredients: string[] = [];
        for (let i = 1; i <= 8; i += 1) {
          const ing = meal[`strIngredient${i}`]?.trim();
          const meas = meal[`strMeasure${i}`]?.trim();
          if (ing) {
            ingredients.push(meas ? `${meas} ${ing}` : ing);
          }
        }
        const rawSteps = (meal.strInstructions || '')
          .split(/\r?\n|\.\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 10)
          .slice(0, 4);

        return {
          title: meal.strMeal,
          prepMinutes: dietaryFilter === 'Quick < 20m' ? 15 : 20,
          difficulty: DIFFICULTY_BY_LANG[language],
          usesUrgentItems: prioritized.slice(0, 2).map((p) => p.diagnostic.itemName),
          pantryIngredients:
            ingredients.length > 0 ? ingredients : offlineSet[0].pantryIngredients,
          steps: rawSteps.length > 0 ? rawSteps : offlineSet[0].steps,
          wasteSavedNote: `Uses ${prioritized[0]?.diagnostic.itemName || firstIngredient} before it spoils.`,
        };
      });

    return mapped.length > 0 ? mapped : offlineSet;
  } catch {
    return offlineSet;
  }
}
