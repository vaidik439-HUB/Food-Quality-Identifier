export type AppTab = 'scanner' | 'diagnostics' | 'pantry' | 'insights' | 'assistant' | 'admin';

export type FreshnessVerdict = 'Peak Freshness' | 'Consume Soon' | 'Spoiled / Unsafe';

export type MicrobialRisk = 'Low' | 'Moderate' | 'High';

export type StorageCondition = 'Refrigerated (4°C)' | 'Crisper Drawer (2°C)' | 'Countertop (21°C)';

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

export interface ProduceDiagnostic {
  itemName: string;
  category: string;
  freshnessScore: number;
  verdict: FreshnessVerdict;
  verdictAction: string;
  confidence: number;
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
}
