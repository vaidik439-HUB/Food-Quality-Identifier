import type {
  FssaiLicenseInfo,
  Gs1Metadata,
  OpenFoodFactsProduct,
} from '../types/bioveritas';
import { getCachedBarcodeProduct, setCachedBarcodeProduct } from './localDb';
import { apiFetch, isSafeHttpUrl, safeParseJsonResponse } from '../utils/security';
import { buildBarcodeVariants, extractBarcodeCandidate } from '../utils/barcodeDecoder';
import {
  analyzeGs1Barcode,
  extractFssaiFromTexts,
  parseFssaiLicense,
} from '../../shared/backendCore';

export const SAMPLE_BARCODES: Array<{ code: string; label: string }> = [
  { code: '8901491101837', label: "Lay's India (890)" },
  { code: '3017620422003', label: 'Nutella' },
  { code: '737628064502', label: 'Thai Kitchen Noodles' },
  { code: '5449000000996', label: 'Coca-Cola' },
];

export interface VisionBarcodeExtraction {
  barcodeNumber: string;
  fssaiLicenseNumber: string;
  productName: string;
  brand: string;
  manufacturer: string;
  quantity: string;
  categories: string;
  ingredientsText: string;
  allergens: string[];
  expiryDateText: string;
  extractedExpiryDateIso?: string;
  detectedDateType?: 'expiry' | 'best_before' | 'use_by';
  dateAmbiguous?: boolean;
  requiresUserConfirmation?: boolean;
}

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
    manufacturing_places?: string;
    origins?: string;
    brand_owner?: string;
    emb_codes?: string;
    labels?: string;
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
  const manufacturer = (p.manufacturing_places || p.origins || p.brand_owner || '').trim();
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

  const fssaiInfo = extractFssaiFromTexts(
    p.emb_codes,
    ingredientsText,
    p.labels,
    p.origins,
    p.manufacturing_places
  );

  const dataSource = host.includes('in.openfoodfacts')
    ? 'Open Food Facts India'
    : host.includes('us.openfoodfacts')
      ? 'Open Food Facts US'
      : host.includes('openfoodfacts')
        ? 'Open Food Facts Global'
        : host.includes('openbeautyfacts')
          ? 'Open Beauty Facts'
          : host.includes('openpetfoodfacts')
            ? 'Open Pet Food Facts'
            : 'Open Products Facts';

  return {
    barcode,
    productName,
    brand,
    ...(manufacturer ? { manufacturer } : {}),
    quantity: (p.quantity || '').trim(),
    categories: (p.categories || 'Packaged Food').split(',')[0]?.trim() || 'Packaged Food',
    imageUrl: (() => {
      const candidate = (p.image_front_small_url || p.image_url || '').trim();
      return isSafeHttpUrl(candidate) ? candidate : '';
    })(),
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
    dataSource,
    gs1Info: analyzeGs1Barcode(barcode),
    ...(fssaiInfo ? { fssaiInfo } : {}),
    fetchedAt: new Date().toISOString(),
  };
}

export async function lookupOpenFoodFactsBarcode(
  rawBarcode: string,
  options?: { forceFssai?: boolean }
): Promise<{
  product: OpenFoodFactsProduct | null;
  fromCache: boolean;
  searchedBarcode: string;
  gs1Info?: Gs1Metadata;
  fssaiInfo?: FssaiLicenseInfo | null;
  errorType?: 'invalid' | 'not_found' | 'network';
}> {
  const extracted =
    extractBarcodeCandidate(rawBarcode) || rawBarcode.replace(/[^0-9]/g, '').trim();
  if (!extracted || extracted.length < 6 || extracted.length > 18) {
    return {
      product: null,
      fromCache: false,
      searchedBarcode: extracted || rawBarcode,
      errorType: 'invalid',
    };
  }

  const gs1Info = analyzeGs1Barcode(extracted);
  const fssaiInfo = parseFssaiLicense(extracted);
  const forceFssai = Boolean(options?.forceFssai);
  const variants = buildBarcodeVariants(extracted);

  if (!forceFssai) {
    for (const variant of variants) {
      const cached = await getCachedBarcodeProduct(variant);
      if (cached) {
        return {
          product: {
            ...cached.product,
            gs1Info: cached.product.gs1Info || analyzeGs1Barcode(cached.product.barcode),
            fssaiInfo: cached.product.fssaiInfo || parseFssaiLicense(cached.product.barcode) || undefined,
          },
          fromCache: true,
          searchedBarcode: variant,
          gs1Info,
          fssaiInfo,
        };
      }
    }
  }

  // 1) Prefer our Worker / Node backend multi-source + India OFF + FSSAI + Live Web Grounding lookup
  try {
    const querySuffix = forceFssai ? '?type=fssai' : '';
    const backendResp = await apiFetch(
      `/api/barcode/${encodeURIComponent(extracted)}${querySuffix}`
    );
    const parsed = await safeParseJsonResponse<{
      found?: boolean;
      barcode?: string;
      gs1Info?: Gs1Metadata;
      fssaiInfo?: FssaiLicenseInfo | null;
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
          gs1Info: parsed.data.gs1Info || gs1Info,
          fssaiInfo: parsed.data.fssaiInfo || fssaiInfo,
        };
      }
      if (parsed.data.found === false) {
        return {
          product: null,
          fromCache: false,
          searchedBarcode: extracted,
          gs1Info: parsed.data.gs1Info || gs1Info,
          fssaiInfo: parsed.data.fssaiInfo || fssaiInfo,
          errorType: 'not_found',
        };
      }
    }
  } catch {
    // Fall through cleanly to direct browser Open Facts lookup
  }

  // 2) Direct CORS browser fallback across Open Food Facts Global + India + Open Products Facts
  if (forceFssai && fssaiInfo) {
    return {
      product: {
        barcode: extracted,
        productName: `FSSAI Format Check #${extracted}`,
        brand: '',
        manufacturer: undefined,
        quantity: `Reg. Year ${fssaiInfo.registrationYear}`,
        categories: 'Preliminary FSSAI 14-Digit Format Check (Not Official Verification)',
        imageUrl: '',
        ingredientsText: '',
        allergens: [],
        additives: [],
        labels: [fssaiInfo.licenseType, fssaiInfo.stateName],
        nutriScore: '',
        novaGroup: null,
        nutriments: {},
        missingFields: [
          'Official licence status, validity, and business ownership are NOT verified here — check the official FSSAI FoSCoS Portal',
        ],
        sourceUrl: fssaiInfo.foscosVerifyUrl,
        dataSource: 'Preliminary FSSAI 14-Digit Format Check (Offline Structure Only)',
        fssaiInfo,
        fetchedAt: new Date().toISOString(),
      },
      fromCache: false,
      searchedBarcode: extracted,
      gs1Info,
      fssaiInfo,
    };
  }

  let sawNetworkFailure = false;
  for (const host of [
    'https://world.openfoodfacts.org',
    'https://in.openfoodfacts.org',
    'https://us.openfoodfacts.org',
    'https://world.openproductsfacts.org',
    'https://world.openbeautyfacts.org',
    'https://world.openpetfoodfacts.org',
  ]) {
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
        return {
          product: mapped,
          fromCache: false,
          searchedBarcode: variant,
          gs1Info: mapped.gs1Info || gs1Info,
          fssaiInfo: mapped.fssaiInfo || fssaiInfo,
        };
      } catch {
        sawNetworkFailure = true;
      }
    }
  }

  return {
    product: null,
    fromCache: false,
    searchedBarcode: extracted,
    gs1Info,
    fssaiInfo,
    errorType: sawNetworkFailure ? 'network' : 'not_found',
  };
}

export async function readPackageWithVisionApi(
  imageBase64: string,
  mimeType: string,
  language: string
): Promise<VisionBarcodeExtraction | null> {
  const resp = await apiFetch('/api/barcode-vision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType, language }),
  });
  const parsed = await safeParseJsonResponse<{
    error?: string;
    fallbackToEdge?: boolean;
    extracted?: VisionBarcodeExtraction;
  }>(resp);

  if (resp.status === 401 || resp.status === 403 || resp.status === 429 || resp.status === 413 || resp.status === 400) {
    throw new Error(
      parsed.data?.error ||
        (resp.status === 401
          ? 'Please sign in with a verified account (Google or Email/Password) to scan package labels with AI.'
          : 'Request rejected by server.')
    );
  }
  if (!parsed.ok || parsed.isHtml || parsed.data?.fallbackToEdge || !parsed.data?.extracted) {
    return null;
  }
  return parsed.data.extracted;
}

export async function searchProductsByName(rawQuery: string): Promise<{
  query: string;
  results: OpenFoodFactsProduct[];
  sourceError?: string;
}> {
  const cleanQuery = rawQuery.trim().replace(/\s+/g, ' ').slice(0, 100);
  if (cleanQuery.length < 2) {
    return { query: cleanQuery, results: [] };
  }

  try {
    const resp = await apiFetch(`/api/food-search?q=${encodeURIComponent(cleanQuery)}`);
    const parsed = await safeParseJsonResponse<{
      query?: string;
      results?: OpenFoodFactsProduct[];
      error?: string;
    }>(resp);
    if (parsed.ok && !parsed.isHtml && Array.isArray(parsed.data?.results)) {
      return {
        query: parsed.data.query || cleanQuery,
        results: parsed.data.results,
      };
    }
  } catch {
    // Fall back to direct browser Open Food Facts query
  }

  const encoded = encodeURIComponent(cleanQuery);
  const offFields =
    'code,product_name,product_name_en,generic_name,brands,brand_owner,manufacturing_places,origins,emb_codes,labels,labels_tags,quantity,categories,image_front_small_url,image_url,ingredients_text,ingredients_text_en,allergens_tags,additives_tags,nutriscore_grade,nova_group,nutriments';

  const collected: OpenFoodFactsProduct[] = [];
  const seen = new Set<string>();

  for (const host of ['https://in.openfoodfacts.org', 'https://world.openfoodfacts.org']) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const resp = await fetch(
        `${host}/cgi/search.pl?search_terms=${encoded}&search_simple=1&action=process&json=1&page_size=8&fields=${offFields}`,
        { signal: controller.signal, headers: { Accept: 'application/json' } }
      );
      clearTimeout(timer);
      if (!resp.ok) continue;
      const json = (await resp.json()) as {
        products?: Array<Parameters<typeof mapOffJsonToProduct>[2] & { code?: string }>;
      };
      for (const p of json.products || []) {
        const code = String(p.code || '').replace(/[^0-9]/g, '').trim();
        const name = (p.product_name || p.generic_name || '').trim();
        if (!code || !name || seen.has(code)) continue;
        seen.add(code);
        collected.push(mapOffJsonToProduct(code, host, p));
      }
    } catch {
      // Ignore individual mirror error
    }
  }

  return {
    query: cleanQuery,
    results: collected.slice(0, 16),
    ...(collected.length === 0
      ? { sourceError: 'No matching food products found in open databases. Try another brand or food name.' }
      : {}),
  };
}

