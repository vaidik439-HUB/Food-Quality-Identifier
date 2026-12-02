import Foundation

struct DefectIndicatorDTO: Codable {
    let type: String
    let level: String
    let note: String
}

struct DegradationPointDTO: Codable {
    let day: Int
    let optimalScore: Int
    let ambientScore: Int
}

struct ProduceDiagnosticDTO: Codable {
    let itemName: String
    let category: String
    let freshnessScore: Int
    let verdict: String
    let verdictAction: String
    let confidence: Double
    let isInconclusive: Bool?
    let inconclusiveReason: String?
    let visualDisclaimer: String?
    let defectIndicators: [DefectIndicatorDTO]?
    let shelfLifeEstimate: String
    let nutritionalRetention: String
    let microbialRisk: String
    let surfaceTextureScore: Int
    let surfaceTextureNote: String
    let browningIndexScore: Int
    let browningIndexNote: String
    let moistureLevelScore: Int
    let moistureLevelNote: String
    let spoilageFlags: [String]
    let storageRecommendation: String
    let microbialSummary: String
    let degradationCurve: [DegradationPointDTO]
}

struct AnalyzeImageRequest: Codable {
    let imageBase64: String
    let mimeType: String
    let storageCondition: String
    let itemHint: String?
    let categoryHint: String?
    let language: String
}

struct AnalyzeImageResponse: Codable {
    let diagnostic: ProduceDiagnosticDTO?
    let fallbackToEdge: Bool?
    let engineUsed: String?
    let error: String?
}

struct Gs1MetadataDTO: Codable {
    let rawCode: String
    let formatLabel: String
    let isValidCheckDigit: Bool?
    let countryRegistry: String
    let isIndianGs1: Bool
    let gs1Prefix: String
}

struct FssaiLicenseInfoDTO: Codable {
    let licenseNumber: String
    let isValidFormat: Bool
    let licenseType: String
    let stateName: String
    let foscosVerifyUrl: String
}

struct OpenFoodFactsProductDTO: Codable {
    let barcode: String
    let productName: String
    let brand: String
    let manufacturer: String?
    let quantity: String
    let categories: String
    let ingredientsText: String
    let allergens: [String]
    let additives: [String]
    let nutriScore: String
    let novaGroup: Int?
    let sourceUrl: String
    let dataSource: String?
    let gs1Info: Gs1MetadataDTO?
    let fssaiInfo: FssaiLicenseInfoDTO?
}

struct BarcodeLookupResponse: Codable {
    let found: Bool
    let product: OpenFoodFactsProductDTO?
    let error: String?
}

struct AdminHealthDTO: Codable {
    let ok: Bool
    let runtime: String
    let aiConfigured: Bool
    let kvBound: Bool
    let edgeFreshnessModelAvailable: Bool
    let firebaseProjectId: String?
    let defaultTimezone: String
    let cronSchedule: String
}

struct AdminTelemetrySnapshotDTO: Codable {
    let dateKey: String
    let aiRequests: Int
    let visionRequests: Int
    let textRequests: Int
    let successCount: Int
    let failureCount: Int
    let fallbackCount: Int
    let quotaExhaustedCount: Int
    let rateLimitBlockedCount: Int
    let authFailureCount: Int
    let uploadRejectedCount: Int
    let avgLatencyMs: Double
    let maxLatencyMs: Double
}

struct AdminTelemetryResponse: Codable {
    let ok: Bool
    let telemetry: AdminTelemetrySnapshotDTO?
    let error: String?
}

struct AdminSecurityEventDTO: Codable, Identifiable {
    let id: String
    let ts: String
    let category: String
    let endpoint: String
    let detail: String
}

struct AdminSecurityEventsResponse: Codable {
    let ok: Bool
    let events: [AdminSecurityEventDTO]
    let error: String?
}

struct PantryItemModel: Codable, Identifiable {
    let id: String
    var itemName: String
    var category: String
    var brand: String = ""
    var barcode: String = ""
    var freshnessScore: Int = 85
    var verdict: String = "Peak Freshness"
    var storageCondition: String = "Refrigerated (4°C)"
    var storageZone: String = "fridge"
    var expiryDate: String = ""
    var dateType: String = "best_before"
    var status: String = "active"
    var scannedAt: String = ""
    var notes: String = ""
}

struct ScanHistoryEntryModel: Codable, Identifiable {
    let id: String
    let itemName: String
    let category: String
    let scanType: String
    let freshnessScore: Int?
    let verdict: String
    let scannedAt: String
}

struct ResearchDossier: Identifiable {
    let id: String
    let title: String
    let category: String
    let summary: String
    let visualCanObserve: String
    let labRequired: String
    let keyTakeaways: [String]
    let authorityName: String
    let authorityUrl: String
}

struct AppPreferences: Codable {
    var themeMode: String = "system" // "system" | "light" | "dark"
    var timezone: String = TimeZone.current.identifier
    var remindersEnabled: Bool = true
}
