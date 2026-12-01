/**
 * Transparent multi-factor quality & reliability indicators for both:
 *  1) Packaged barcode/label lookups
 *  2) Produce visual screening checks
 *
 * Pure TypeScript so logic is portable across Web, Android, and iOS clients.
 */

import type { OpenFoodFactsProduct, PantryItem } from '../types/bioveritas';
import type { IngredientAnalysisResult } from '../data/ingredientKnowledge';

export interface TransparentIndicatorItem {
  id: string;
  label: string;
  valueLabel: string;
  score: number | null; // 0-100 where numeric, or null for qualitative status
  tone: 'emerald' | 'amber' | 'rose' | 'blue' | 'slate';
  formula: string;
  explanation: string;
}

export interface QualityIndicatorReport {
  heading: string;
  screeningNotice: string;
  indicators: TransparentIndicatorItem[];
}

export function computePackagedQualityIndicators(
  product: OpenFoodFactsProduct,
  ingredientAnalysis?: IngredientAnalysisResult
): QualityIndicatorReport {
  // 1. Label completeness (6 core package fields)
  const labelChecks = [
    Boolean(product.brand?.trim()),
    Boolean(product.quantity?.trim()),
    Boolean(product.ingredientsText?.trim()),
    product.allergens.length > 0,
    product.nutriments.energyKcal100g !== undefined,
    Boolean(product.nutriScore?.trim() || product.novaGroup),
  ];
  const labelFilled = labelChecks.filter(Boolean).length;
  const labelCompletenessPct = Math.round((labelFilled / labelChecks.length) * 100);

  // 2. Nutrition panel completeness (8 nutriment fields)
  const n = product.nutriments;
  const nutritionFields = [
    n.energyKcal100g,
    n.fat100g,
    n.saturatedFat100g,
    n.carbs100g,
    n.sugars100g,
    n.fiber100g,
    n.proteins100g,
    n.salt100g,
  ];
  const nutritionPopulated = nutritionFields.filter((v) => v !== undefined && Number.isFinite(v)).length;
  const nutritionPct = Math.round((nutritionPopulated / nutritionFields.length) * 100);

  // 3. Data source reliability
  const src = (product.dataSource || '').toLowerCase();
  let sourceScore = 50;
  let sourceLabel = 'Community / Mixed';
  let sourceFormula = 'Catalog tier scoring: Open Food Facts=85, UPCitemdb=70, Live Grounding=65, Label AI OCR=55, Format Check=35';
  let sourceTone: TransparentIndicatorItem['tone'] = 'blue';
  if (src.includes('open food facts') || src.includes('open products facts')) {
    sourceScore = 85;
    sourceLabel = `${product.dataSource} (Open DB)`;
    sourceTone = 'emerald';
  } else if (src.includes('upcitemdb')) {
    sourceScore = 70;
    sourceLabel = 'UPCitemdb (Open Catalog)';
    sourceTone = 'blue';
  } else if (src.includes('grounding')) {
    sourceScore = 65;
    sourceLabel = 'Live Web Grounding (Verify Label)';
    sourceTone = 'amber';
  } else if (src.includes('label ai') || src.includes('vision')) {
    sourceScore = 55;
    sourceLabel = 'Camera OCR (Verify Ink)';
    sourceTone = 'amber';
  } else if (src.includes('format check')) {
    sourceScore = 35;
    sourceLabel = 'Local Format Check Only';
    sourceTone = 'amber';
  }

  // 4. Regulatory & identifier format signal
  const gs1Ok = product.gs1Info?.isValidCheckDigit === true;
  const fssaiOk = Boolean(product.fssaiInfo?.isValidFormat);
  const regScore = gs1Ok && fssaiOk ? 95 : gs1Ok || fssaiOk ? 75 : 30;
  const regLabel =
    gs1Ok && fssaiOk
      ? 'GS1 Check Digit + FSSAI Format Valid'
      : gs1Ok
        ? 'GS1 Check Digit Valid'
        : fssaiOk
          ? '14-Digit FSSAI Format Valid'
          : 'Unverified / Partial Code';

  // 5. Ingredient reference match coverage
  const hasIngredients = Boolean(product.ingredientsText?.trim() || product.additives.length > 0);
  const coveragePct = hasIngredients && ingredientAnalysis ? ingredientAnalysis.coveragePercent : 0;

  return {
    heading: 'Transparent Data & Label Quality Indicators',
    screeningNotice:
      'Screening aid only — database completeness and valid GS1/FSSAI format numbers do not guarantee physical product safety, cold-chain integrity, or lab-tested purity.',
    indicators: [
      {
        id: 'label-completeness',
        label: 'Label Field Completeness',
        valueLabel: `${labelCompletenessPct}% (${labelFilled}/6 fields)`,
        score: labelCompletenessPct,
        tone: labelCompletenessPct >= 75 ? 'emerald' : labelCompletenessPct >= 45 ? 'amber' : 'rose',
        formula: 'Count(Brand, Quantity, Ingredients, Allergens, Energy, Nutri/NOVA) / 6 × 100',
        explanation:
          product.missingFields.length > 0
            ? `Missing from record: ${product.missingFields.join(', ')}. Check physical packaging.`
            : 'Core identity, ingredients, and nutrition metadata are populated in this record.',
      },
      {
        id: 'source-reliability',
        label: 'Data Source Basis',
        valueLabel: sourceLabel,
        score: sourceScore,
        tone: sourceTone,
        formula: sourceFormula,
        explanation:
          'Community & web sources can lag behind regional recipe reformulations; always check the package in your hand.',
      },
      {
        id: 'nutrition-completeness',
        label: 'Nutrition Panel Coverage',
        valueLabel: `${nutritionPct}% (${nutritionPopulated}/8 metrics)`,
        score: nutritionPct,
        tone: nutritionPct >= 75 ? 'emerald' : nutritionPct >= 38 ? 'amber' : 'slate',
        formula: 'Populated(kcal, fat, sat-fat, carbs, sugars, fiber, protein, salt) / 8 × 100',
        explanation: 'Shows how many per-100g nutrient values were available from this lookup.',
      },
      {
        id: 'ingredient-coverage',
        label: 'Ingredient Reference Match',
        valueLabel: hasIngredients
          ? `${coveragePct}% (${ingredientAnalysis?.matched.length ?? 0} matched)`
          : 'No ingredients listed',
        score: hasIngredients ? coveragePct : 0,
        tone: !hasIngredients ? 'slate' : coveragePct >= 50 ? 'emerald' : 'amber',
        formula: 'Matched reference entries / (Matched + Unrecognized tokens) × 100',
        explanation:
          'Unrecognized whole-food, spice, or proprietary terms are shown honestly as unmatched rather than guessed.',
      },
      {
        id: 'regulatory-format',
        label: 'Barcode & FSSAI Format',
        valueLabel: regLabel,
        score: regScore,
        tone: regScore >= 75 ? 'emerald' : 'amber',
        formula: 'GS1 Mod-10 check digit verification + 14-digit FSSAI prefix/state/year parser',
        explanation:
          'Format checks confirm numbering structure locally; official FSSAI business license status must be checked on FoSCoS.',
      },
    ],
  };
}

export function computeVisualScreeningIndicators(item: PantryItem): QualityIndicatorReport {
  const d = item.diagnostic;
  const modelConfidence = Math.max(0, Math.min(100, Math.round(d.confidence)));
  const visualBalance = Math.round(
    (d.surfaceTextureScore + d.browningIndexScore + d.moistureLevelScore) / 3
  );
  const isSpoiled = d.freshnessScore < 50;
  const isInconclusive = Boolean(d.isInconclusive);

  return {
    heading: 'Visual Screening Reliability Breakdown',
    screeningNotice:
      'Visual AI screening inspects visible surface cues only. It cannot detect invisible bacteria (e.g., Salmonella, Listeria), pesticides, adulterants, or internal rot.',
    indicators: [
      {
        id: 'visual-freshness',
        label: 'Visible Surface Condition Index',
        valueLabel: `${d.freshnessScore}/100 (${d.verdict})`,
        score: d.freshnessScore,
        tone: d.freshnessScore >= 85 ? 'emerald' : d.freshnessScore >= 50 ? 'amber' : 'rose',
        formula: 'AI visual assessment anchored to Surface Firmness, Color/Browning, and Moisture cues',
        explanation:
          'Measures external appearance only; >=85 Peak Freshness, 50-84 Consume Soon, <50 Spoiled / Unsafe.',
      },
      {
        id: 'surface-submetrics',
        label: '3-Axis Surface Mean',
        valueLabel: `${visualBalance}% (T:${d.surfaceTextureScore} · C:${d.browningIndexScore} · M:${d.moistureLevelScore})`,
        score: visualBalance,
        tone: visualBalance >= 80 ? 'emerald' : visualBalance >= 55 ? 'amber' : 'rose',
        formula: '(Surface Texture + Color Uniformity + Moisture Balance) / 3',
        explanation: 'Shows whether firmness, bruising/browning, and surface wetness align with the headline score.',
      },
      {
        id: 'model-certainty',
        label: 'Image Clarity & Model Certainty',
        valueLabel: isInconclusive ? `${modelConfidence}% (Inconclusive)` : `${modelConfidence}% (Uncalibrated)`,
        score: modelConfidence,
        tone: isInconclusive || modelConfidence < 65 ? 'amber' : 'blue',
        formula: 'Raw vision model self-reported certainty clamped [15..96] (not statistically calibrated)',
        explanation: isInconclusive
          ? d.inconclusiveReason || 'Photo clarity or framing limited visual confidence — retake under bright neutral light.'
          : 'Treat as an optical confidence signal rather than a laboratory probability.',
      },
      {
        id: 'storage-basis',
        label: 'Storage Curve Basis',
        valueLabel: isSpoiled ? '0-day discard advisory' : item.storageCondition,
        score: isSpoiled ? 0 : 75,
        tone: isSpoiled ? 'rose' : 'slate',
        formula: 'Gemini storage recalibration when invoked, or deterministic storage decay model',
        explanation: '7-day curve compares selected cold storage against ambient 21°C degradation rates.',
      },
    ],
  };
}
