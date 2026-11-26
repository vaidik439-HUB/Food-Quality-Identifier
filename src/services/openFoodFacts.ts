import type { OpenFoodFactsProduct } from '../types/bioveritas';
import { getCachedBarcodeProduct, setCachedBarcodeProduct } from './localDb';

export const SAMPLE_BARCODES: Array<{ code: string; label: string }> = [
  { code: '3017620422003', label: 'Nutella' },
  { code: '737628064502', label: 'Thai Kitchen Noodles' },
  { code: '5449000000996', label: 'Coca-Cola' },
];

function cleanTagList(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) =>
      String(t || '')
        .replace(/^[a-z]{2}:/i, '')
        .replace(/-/g, ' ')
        .trim()
    )
    .filter(Boolean);
}

export async function lookupOpenFoodFactsBarcode(rawBarcode: string): Promise<{
  product: OpenFoodFactsProduct | null;
  fromCache: boolean;
  errorType?: 'invalid' | 'not_found' | 'network';
}> {
  const barcode = rawBarcode.replace(/[^0-9]/g, '').trim();
  if (barcode.length < 6 || barcode.length > 18) {
    return { product: null, fromCache: false, errorType: 'invalid' };
  }

  const cached = await getCachedBarcodeProduct(barcode);
  if (cached) {
    return { product: cached.product, fromCache: true };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const resp = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      }
    );
    clearTimeout(timer);

    if (resp.status === 404) {
      return { product: null, fromCache: false, errorType: 'not_found' };
    }
    if (!resp.ok) {
      return { product: null, fromCache: false, errorType: 'network' };
    }

    const json = (await resp.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        generic_name?: string;
        brands?: string;
        quantity?: string;
        categories?: string;
        image_front_small_url?: string;
        image_url?: string;
        ingredients_text?: string;
        ingredients_text_en?: string;
        allergens_tags?: string[];
        additives_tags?: string[];
        labels_tags?: string[];
        nutriscore_grade?: string;
        nova_group?: number;
        nutriments?: Record<string, unknown>;
      };
    };

    if (json.status === 0 || !json.product) {
      return { product: null, fromCache: false, errorType: 'not_found' };
    }

    const p = json.product;
    const productName = (p.product_name || p.generic_name || '').trim() || `Barcode ${barcode}`;
    const brand = (p.brands || '').trim();
    const ingredientsText = (p.ingredients_text_en || p.ingredients_text || '').trim();
    const allergens = cleanTagList(p.allergens_tags);
    const additives = cleanTagList(p.additives_tags).map((a) => a.toUpperCase());
    const labels = cleanTagList(p.labels_tags);
    const nutr = p.nutriments || {};

    const numOrUndefined = (val: unknown): number | undefined => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.round(n * 10) / 10 : undefined;
    };

    const missingFields: string[] = [];
    if (!brand) missingFields.push('Brand');
    if (!ingredientsText) missingFields.push('Ingredients');
    if (numOrUndefined(nutr['energy-kcal_100g']) === undefined) missingFields.push('Nutrition');
    if (!p.nutriscore_grade) missingFields.push('Nutri-Score');

    const mapped: OpenFoodFactsProduct = {
      barcode,
      productName,
      brand,
      quantity: (p.quantity || '').trim(),
      categories: (p.categories || 'Packaged Food').split(',')[0]?.trim() || 'Packaged Food',
      imageUrl: (p.image_front_small_url || p.image_url || '').trim(),
      ingredientsText,
      allergens,
      additives: additives.slice(0, 12),
      labels: labels.slice(0, 8),
      nutriScore: (p.nutriscore_grade || '').toUpperCase(),
      novaGroup: typeof p.nova_group === 'number' ? p.nova_group : null,
      nutriments: {
        energyKcal100g: numOrUndefined(nutr['energy-kcal_100g']),
        fat100g: numOrUndefined(nutr['fat_100g']),
        saturatedFat100g: numOrUndefined(nutr['saturated-fat_100g']),
        carbs100g: numOrUndefined(nutr['carbohydrates_100g']),
        sugars100g: numOrUndefined(nutr['sugars_100g']),
        fiber100g: numOrUndefined(nutr['fiber_100g']),
        proteins100g: numOrUndefined(nutr['proteins_100g']),
        salt100g: numOrUndefined(nutr['salt_100g']),
      },
      missingFields,
      sourceUrl: `https://world.openfoodfacts.org/product/${encodeURIComponent(barcode)}`,
      fetchedAt: new Date().toISOString(),
    };

    await setCachedBarcodeProduct(mapped);
    return { product: mapped, fromCache: false };
  } catch {
    return { product: null, fromCache: false, errorType: 'network' };
  }
}
