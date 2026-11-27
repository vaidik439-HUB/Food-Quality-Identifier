import type { OpenFoodFactsProduct } from '../types/bioveritas';
import { getCachedBarcodeProduct, setCachedBarcodeProduct } from './localDb';
import { safeParseJsonResponse } from '../utils/security';
import { buildBarcodeVariants, extractBarcodeCandidate } from '../utils/barcodeDecoder';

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

function numOrUndefined(val: unknown): number | undefined {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : undefined;
}

function mapOffJsonToProduct(
  barcode: string,
  host: string,
  p: {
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
  }
): OpenFoodFactsProduct {
  const productName = (p.product_name || p.generic_name || '').trim() || `Barcode ${barcode}`;
  const brand = (p.brands || '').trim();
  const ingredientsText = (p.ingredients_text_en || p.ingredients_text || '').trim();
  const allergens = cleanTagList(p.allergens_tags);
  const additives = cleanTagList(p.additives_tags).map((a) => a.toUpperCase());
  const labels = cleanTagList(p.labels_tags);
  const nutr = p.nutriments || {};

  const missingFields: string[] = [];
  if (!brand) missingFields.push('Brand');
  if (!ingredientsText) missingFields.push('Ingredients');
  if (numOrUndefined(nutr['energy-kcal_100g']) === undefined) missingFields.push('Nutrition');
  if (!p.nutriscore_grade) missingFields.push('Nutri-Score');

  return {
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
    sourceUrl: `${host}/product/${encodeURIComponent(barcode)}`,
    dataSource: host.includes('openfoodfacts') ? 'Open Food Facts' : 'Open Products Facts',
    fetchedAt: new Date().toISOString(),
  };
}

export async function lookupOpenFoodFactsBarcode(rawBarcode: string): Promise<{
  product: OpenFoodFactsProduct | null;
  fromCache: boolean;
  searchedBarcode: string;
  errorType?: 'invalid' | 'not_found' | 'network';
}> {
  const extracted =
    extractBarcodeCandidate(rawBarcode) || rawBarcode.replace(/[^0-9]/g, '').trim();
  if (!extracted || extracted.length < 6 || extracted.length > 18) {
    return { product: null, fromCache: false, searchedBarcode: extracted || rawBarcode, errorType: 'invalid' };
  }

  const variants = buildBarcodeVariants(extracted);

  for (const variant of variants) {
    const cached = await getCachedBarcodeProduct(variant);
    if (cached) {
      return { product: cached.product, fromCache: true, searchedBarcode: variant };
    }
  }

  // 1) Prefer our Worker / Node backend multi-source lookup (Open Food Facts + Open Products Facts + UPCitemdb Free Trial)
  try {
    const backendResp = await fetch(`/api/barcode/${encodeURIComponent(extracted)}`);
    const parsed = await safeParseJsonResponse<{
      found?: boolean;
      barcode?: string;
      product?: OpenFoodFactsProduct | null;
    }>(backendResp);

    if (parsed.ok && !parsed.isHtml && parsed.data) {
      if (parsed.data.product) {
        await setCachedBarcodeProduct(parsed.data.product);
        if (parsed.data.product.barcode !== extracted) {
          await setCachedBarcodeProduct({ ...parsed.data.product, barcode: extracted });
        }
        return {
          product: parsed.data.product,
          fromCache: false,
          searchedBarcode: parsed.data.product.barcode,
        };
      }
      // Backend checked all sources cleanly and none matched
      if (parsed.data.found === false) {
        return {
          product: null,
          fromCache: false,
          searchedBarcode: extracted,
          errorType: 'not_found',
        };
      }
    }
  } catch {
    // Fall through cleanly to direct browser Open Facts lookup
  }

  // 2) Direct CORS browser fallback across Open Food Facts & Open Products Facts & UPC/EAN variants
  let sawNetworkFailure = false;
  for (const host of ['https://world.openfoodfacts.org', 'https://world.openproductsfacts.org']) {
    for (const variant of variants) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7500);
        const resp = await fetch(
          `${host}/api/v2/product/${encodeURIComponent(variant)}.json`,
          {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          }
        );
        clearTimeout(timer);

        if (resp.status === 404) {
          continue;
        }
        if (!resp.ok) {
          sawNetworkFailure = true;
          continue;
        }

        const json = (await resp.json()) as {
          status?: number;
          product?: Parameters<typeof mapOffJsonToProduct>[2];
        };

        if (json.status === 0 || !json.product) {
          continue;
        }

        const mapped = mapOffJsonToProduct(variant, host, json.product);
        await setCachedBarcodeProduct(mapped);
        if (variant !== extracted) {
          await setCachedBarcodeProduct({ ...mapped, barcode: extracted });
        }
        return { product: mapped, fromCache: false, searchedBarcode: variant };
      } catch {
        sawNetworkFailure = true;
      }
    }
  }

  return {
    product: null,
    fromCache: false,
    searchedBarcode: extracted,
    errorType: sawNetworkFailure ? 'network' : 'not_found',
  };
}
