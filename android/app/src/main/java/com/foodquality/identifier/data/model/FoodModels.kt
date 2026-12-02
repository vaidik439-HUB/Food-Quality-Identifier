package com.foodquality.identifier.data.model

import com.google.gson.annotations.SerializedName

data class DefectIndicatorDto(
    val type: String = "",
    val level: String = "none",
    val note: String = "",
)

data class DegradationPointDto(
    val day: Int = 0,
    val optimalScore: Int = 0,
    val ambientScore: Int = 0,
)

data class ProduceDiagnosticDto(
    val itemName: String = "",
    val category: String = "",
    val freshnessScore: Int = 0,
    val verdict: String = "Consume Soon",
    val verdictAction: String = "",
    val confidence: Double = 0.0,
    val isInconclusive: Boolean? = null,
    val inconclusiveReason: String? = null,
    val visualDisclaimer: String? = null,
    val defectIndicators: List<DefectIndicatorDto>? = null,
    val shelfLifeEstimate: String = "",
    val nutritionalRetention: String = "",
    val microbialRisk: String = "Low",
    val surfaceTextureScore: Int = 0,
    val surfaceTextureNote: String = "",
    val browningIndexScore: Int = 0,
    val browningIndexNote: String = "",
    val moistureLevelScore: Int = 0,
    val moistureLevelNote: String = "",
    val spoilageFlags: List<String> = emptyList(),
    val storageRecommendation: String = "",
    val microbialSummary: String = "",
    val degradationCurve: List<DegradationPointDto> = emptyList(),
)

data class AnalyzeImageRequest(
    val imageBase64: String,
    val mimeType: String = "image/jpeg",
    val storageCondition: String = "Refrigerated (4°C)",
    val itemHint: String? = null,
    val categoryHint: String? = null,
    val language: String = "en",
)

data class AnalyzeImageResponse(
    val diagnostic: ProduceDiagnosticDto? = null,
    val fallbackToEdge: Boolean? = null,
    val engineUsed: String? = null,
    val error: String? = null,
)

data class Gs1MetadataDto(
    val rawCode: String = "",
    val formatLabel: String = "",
    val isValidCheckDigit: Boolean? = null,
    val countryRegistry: String = "",
    val isIndianGs1: Boolean = false,
    val gs1Prefix: String = "",
)

data class FssaiLicenseInfoDto(
    val licenseNumber: String = "",
    val isValidFormat: Boolean = false,
    val licenseType: String = "",
    val stateName: String = "",
    val foscosVerifyUrl: String = "https://foscos.fssai.gov.in/",
)

data class NutrimentsDto(
    @SerializedName("energyKcal100g") val energyKcal100g: Double? = null,
    val fat100g: Double? = null,
    val sugars100g: Double? = null,
    val proteins100g: Double? = null,
    val salt100g: Double? = null,
)

data class OpenFoodFactsProductDto(
    val barcode: String = "",
    val productName: String = "",
    val brand: String = "",
    val manufacturer: String? = null,
    val quantity: String = "",
    val categories: String = "",
    val ingredientsText: String = "",
    val allergens: List<String> = emptyList(),
    val additives: List<String> = emptyList(),
    val nutriScore: String = "",
    val novaGroup: Int? = null,
    val nutriments: NutrimentsDto? = null,
    val sourceUrl: String = "",
    val dataSource: String? = null,
    val gs1Info: Gs1MetadataDto? = null,
    val fssaiInfo: FssaiLicenseInfoDto? = null,
)

data class BarcodeLookupResponse(
    val found: Boolean = false,
    val product: OpenFoodFactsProductDto? = null,
    val error: String? = null,
)

data class BarcodeVisionRequest(
    val imageBase64: String,
    val mimeType: String = "image/jpeg",
    val language: String = "en",
)

data class BarcodeVisionExtractionDto(
    val barcodeNumber: String = "",
    val fssaiLicenseNumber: String = "",
    val productName: String = "",
    val brand: String = "",
    val ingredientsText: String = "",
    val allergens: List<String> = emptyList(),
    val expiryDateText: String = "",
    val extractedExpiryDateIso: String? = null,
    val detectedDateType: String? = null,
)

data class AssistantMessageDto(
    val role: String,
    val text: String,
)

data class AssistantRequest(
    val messages: List<AssistantMessageDto>,
    val mode: String = "general",
    val pantryContext: String = "",
    val language: String = "en",
)

data class GroundingSourceDto(
    val title: String = "",
    val uri: String = "",
)

data class AssistantResponse(
    val reply: String? = null,
    val modelUsed: String? = null,
    val sources: List<GroundingSourceDto>? = null,
    val error: String? = null,
)

data class SafetySearchRequest(
    val itemName: String,
    val category: String,
    val language: String = "en",
)

data class SafetySearchResponse(
    val summary: String? = null,
    val sources: List<GroundingSourceDto>? = null,
    val error: String? = null,
)

data class AdminHealthDto(
    val ok: Boolean = false,
    val runtime: String = "",
    val aiConfigured: Boolean = false,
    val kvBound: Boolean = false,
    val edgeFreshnessModelAvailable: Boolean = false,
    val firebaseProjectId: String? = null,
    val defaultTimezone: String = "Asia/Kolkata",
    val cronSchedule: String = "0 2 * * *",
)

data class AdminTelemetrySnapshotDto(
    val dateKey: String = "",
    val aiRequests: Int = 0,
    val visionRequests: Int = 0,
    val textRequests: Int = 0,
    val successCount: Int = 0,
    val failureCount: Int = 0,
    val fallbackCount: Int = 0,
    val quotaExhaustedCount: Int = 0,
    val rateLimitBlockedCount: Int = 0,
    val authFailureCount: Int = 0,
    val uploadRejectedCount: Int = 0,
    val avgLatencyMs: Double = 0.0,
    val maxLatencyMs: Double = 0.0,
)

data class AdminTelemetryResponse(
    val ok: Boolean = false,
    val telemetry: AdminTelemetrySnapshotDto? = null,
    val error: String? = null,
)

data class AdminSecurityEventDto(
    val id: String = "",
    val ts: String = "",
    val category: String = "",
    val endpoint: String = "",
    val detail: String = "",
)

data class AdminSecurityEventsResponse(
    val ok: Boolean = false,
    val events: List<AdminSecurityEventDto> = emptyList(),
    val error: String? = null,
)

data class PantryItemEntity(
    val id: String,
    val itemName: String,
    val category: String,
    val brand: String = "",
    val barcode: String = "",
    val freshnessScore: Int = 85,
    val verdict: String = "Peak Freshness",
    val storageCondition: String = "Refrigerated (4°C)",
    val storageZone: String = "fridge",
    val expiryDate: String = "",
    val dateType: String = "best_before",
    val status: String = "active",
    val scannedAt: String = "",
    val notes: String = "",
)

data class ScanHistoryItemEntity(
    val id: String,
    val itemName: String,
    val category: String,
    val scanType: String,
    val freshnessScore: Int? = null,
    val verdict: String = "",
    val scannedAt: String = "",
)

data class ResearchDossier(
    val id: String,
    val title: String,
    val category: String,
    val summary: String,
    val visualCanObserve: String,
    val labRequired: String,
    val keyTakeaways: List<String>,
    val authorityName: String,
    val authorityUrl: String,
)

data class AppPreferences(
    val themeMode: String = "system", // "system" | "light" | "dark"
    val timezone: String = "Asia/Kolkata",
    val remindersEnabled: Boolean = true,
)
