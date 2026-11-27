export type AppTab =
  | 'scanner'
  | 'diagnostics'
  | 'pantry'
  | 'insights'
  | 'assistant'
  | 'business'
  | 'admin';

export type FreshnessVerdict = 'Peak Freshness' | 'Consume Soon' | 'Spoiled / Unsafe';

export type MicrobialRisk = 'Low' | 'Moderate' | 'High';

export type StorageCondition = 'Refrigerated (4°C)' | 'Crisper Drawer (2°C)' | 'Countertop (21°C)';

export type StorageZone = 'fridge' | 'crisper' | 'freezer' | 'pantry' | 'counter';

export type ResolutionStatus = 'active' | 'consumed' | 'composted' | 'discarded';

export type DietaryFilter = 'All' | 'Vegetarian' | 'Quick < 20m' | 'High Protein';

export type ChatMode = 'general' | 'fast' | 'search';

export type AnalysisEngine = 'gemini-vision' | 'edge-offline';

export type EnginePreference = 'auto' | 'force-edge';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessageRecord {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed: string;
  sources: GroundingSource[];
  createdAt: string;
}

export interface AdminUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessageRecord {
  id: string;
  ownerId: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  senderEmail: string;
  text: string;
  readByUser: boolean;
  readByAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackRecord {
  id: string;
  ownerId: string;
  userName: string;
  userEmail: string;
  rating: 'helpful' | 'needs_work';
  itemName: string;
  comment: string;
  language: string;
  createdAt: string;
}

export interface NewsletterSignupRecord {
  id: string;
  ownerId: string;
  userName: string;
  email: string;
  language: string;
  createdAt: string;
}

export interface DegradationPoint {
  day: number;
  optimalScore: number;
  ambientScore: number;
}

export interface BatchCheckIn {
  timestamp: string;
  freshnessScore: number;
  note: string;
}

export interface RescueRecipe {
  title: string;
  prepMinutes: number;
  difficulty: string;
  usesUrgentItems: string[];
  pantryIngredients: string[];
  steps: string[];
  wasteSavedNote: string;
}

export interface DefectIndicator {
  type: 'bruising' | 'discoloration' | 'mold_like' | 'physical_damage';
  level: 'none' | 'mild' | 'moderate' | 'severe';
  note: string;
}

export interface ProduceDiagnostic {
  itemName: string;
  category: string;
  freshnessScore: number;
  verdict: FreshnessVerdict;
  verdictAction: string;
  confidence: number;
  isInconclusive?: boolean;
  inconclusiveReason?: string;
  visualDisclaimer?: string;
  defectIndicators?: DefectIndicator[];
  shelfLifeEstimate: string;
  nutritionalRetention: string;
  microbialRisk: MicrobialRisk;
  microbialSummary: string;
  surfaceTextureScore: number;
  surfaceTextureNote: string;
  browningIndexScore: number;
  browningIndexNote: string;
  moistureLevelScore: number;
  moistureLevelNote: string;
  spoilageFlags: string[];
  storageRecommendation: string;
  degradationCurve: DegradationPoint[];
}

export interface PantryItem {
  id: string;
  imageUrl: string;
  scannedAt: string;
  storageCondition: StorageCondition;
  status: ResolutionStatus;
  isLiveAiScan: boolean;
  analysisEngine?: AnalysisEngine;
  estimatedWeightKg: number;
  estimatedValueUsd: number;
  checkIns: BatchCheckIn[];
  diagnostic: ProduceDiagnostic;
  // Smart Pantry 2.0 extensions (optional, stored locally & synced cleanly)
  purchaseDate?: string;
  expiryDate?: string;
  quantity?: number;
  unit?: string;
  storageZone?: StorageZone;
  barcode?: string;
  brand?: string;
  nutriScore?: string;
  novaGroup?: number;
  allergens?: string[];
  notes?: string;
}

export interface OpenFoodFactsProduct {
  barcode: string;
  productName: string;
  brand: string;
  quantity: string;
  categories: string;
  imageUrl: string;
  ingredientsText: string;
  allergens: string[];
  additives: string[];
  labels: string[];
  nutriScore: string;
  novaGroup: number | null;
  nutriments: {
    energyKcal100g?: number;
    fat100g?: number;
    saturatedFat100g?: number;
    carbs100g?: number;
    sugars100g?: number;
    fiber100g?: number;
    proteins100g?: number;
    salt100g?: number;
  };
  missingFields: string[];
  sourceUrl: string;
  dataSource?: string;
  fetchedAt: string;
}

export type QcDecision = 'Pass' | 'Hold' | 'Reject';

export interface BusinessQcRecord {
  id: string;
  createdAt: string;
  itemName: string;
  category: string;
  supplier: string;
  batchCode: string;
  receivedTempC: number;
  quantityKg: number;
  checklist: {
    noVisibleMold: boolean;
    noSevereBruising: boolean;
    packagingIntact: boolean;
    temperatureInRange: boolean;
    noOffOdor: boolean;
  };
  decision: QcDecision;
  inspectorNote: string;
}
