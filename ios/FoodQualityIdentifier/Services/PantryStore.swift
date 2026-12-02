import Foundation
import SwiftUI
#if canImport(FirebaseFirestore)
import FirebaseFirestore
#endif

@MainActor
final class PantryStore: ObservableObject {
    @Published var pantryItems: [PantryItemModel] = []
    @Published var scanHistory: [ScanHistoryEntryModel] = []
    @Published var preferences: AppPreferences = AppPreferences()

    private let pantryKey = "fqi_ios_pantry_items"
    private let historyKey = "fqi_ios_scan_history"
    private let prefsKey = "fqi_ios_app_preferences"

    #if canImport(FirebaseFirestore)
    private var pantryListener: ListenerRegistration?
    private var historyListener: ListenerRegistration?
    #endif

    var resolvedColorScheme: ColorScheme? {
        switch preferences.themeMode {
        case "light": return .light
        case "dark": return .dark
        default: return nil
        }
    }

    init() {
        loadCached()
    }

    func loadCached() {
        if let data = UserDefaults.standard.data(forKey: pantryKey),
           let decoded = try? JSONDecoder().decode([PantryItemModel].self, from: data) {
            pantryItems = decoded
        }
        if let data = UserDefaults.standard.data(forKey: historyKey),
           let decoded = try? JSONDecoder().decode([ScanHistoryEntryModel].self, from: data) {
            scanHistory = decoded
        }
        if let data = UserDefaults.standard.data(forKey: prefsKey),
           let decoded = try? JSONDecoder().decode(AppPreferences.self, from: data) {
            preferences = decoded
        }
    }

    private func persistLocal() {
        if let data = try? JSONEncoder().encode(pantryItems) {
            UserDefaults.standard.set(data, forKey: pantryKey)
        }
        if let data = try? JSONEncoder().encode(scanHistory) {
            UserDefaults.standard.set(data, forKey: historyKey)
        }
        if let data = try? JSONEncoder().encode(preferences) {
            UserDefaults.standard.set(data, forKey: prefsKey)
        }
    }

    func setThemeMode(_ mode: String) {
        preferences.themeMode = mode
        persistLocal()
    }

    func setTimezone(_ tz: String) {
        preferences.timezone = tz
        persistLocal()
    }

    func setRemindersEnabled(_ enabled: Bool) {
        preferences.remindersEnabled = enabled
        persistLocal()
    }

    func startSync(uid: String?) {
        #if canImport(FirebaseFirestore)
        pantryListener?.remove()
        pantryListener = nil
        historyListener?.remove()
        historyListener = nil
        guard let uid, !uid.isEmpty else { return }

        pantryListener = Firestore.firestore()
            .collection("users").document(uid)
            .collection("pantry")
            .addSnapshotListener { [weak self] snapshot, _ in
                guard let docs = snapshot?.documents else { return }
                let mapped: [PantryItemModel] = docs.map { doc in
                    let data = doc.data()
                    let diag = data["diagnostic"] as? [String: Any]
                    return PantryItemModel(
                        id: doc.documentID,
                        itemName: (diag?["itemName"] as? String) ?? (data["itemName"] as? String) ?? doc.documentID,
                        category: (diag?["category"] as? String) ?? "Produce",
                        brand: (data["brand"] as? String) ?? "",
                        barcode: (data["barcode"] as? String) ?? "",
                        freshnessScore: (diag?["freshnessScore"] as? Int) ?? 85,
                        verdict: (diag?["verdict"] as? String) ?? "Peak Freshness",
                        storageCondition: (data["storageCondition"] as? String) ?? "Refrigerated (4°C)",
                        storageZone: (data["storageZone"] as? String) ?? "fridge",
                        expiryDate: (data["expiryDate"] as? String) ?? "",
                        dateType: (data["dateType"] as? String) ?? "best_before",
                        status: (data["status"] as? String) ?? "active",
                        scannedAt: (data["scannedAt"] as? String) ?? ISO8601DateFormatter().string(from: Date()),
                        notes: (data["notes"] as? String) ?? ""
                    )
                }
                Task { @MainActor in
                    self?.pantryItems = mapped
                    self?.persistLocal()
                }
            }

        historyListener = Firestore.firestore()
            .collection("users").document(uid)
            .collection("scanHistory")
            .addSnapshotListener { [weak self] snapshot, _ in
                guard let docs = snapshot?.documents else { return }
                let mapped: [ScanHistoryEntryModel] = docs.map { doc in
                    let data = doc.data()
                    return ScanHistoryEntryModel(
                        id: doc.documentID,
                        itemName: (data["itemName"] as? String) ?? doc.documentID,
                        category: (data["category"] as? String) ?? "Produce",
                        scanType: (data["scanType"] as? String) ?? "photo",
                        freshnessScore: data["freshnessScore"] as? Int,
                        verdict: (data["verdict"] as? String) ?? "",
                        scannedAt: (data["scannedAt"] as? String) ?? ""
                    )
                }.sorted { $0.scannedAt > $1.scannedAt }
                Task { @MainActor in
                    self?.scanHistory = mapped
                    self?.persistLocal()
                }
            }
        #endif
    }

    func addItem(_ item: PantryItemModel, verifiedUid: String?) {
        pantryItems.removeAll { $0.id == item.id }
        pantryItems.insert(item, at: 0)
        persistLocal()
        syncItemToFirestore(item, verifiedUid: verifiedUid)
    }

    func updateItem(_ item: PantryItemModel, verifiedUid: String?) {
        pantryItems = pantryItems.map { $0.id == item.id ? item : $0 }
        persistLocal()
        syncItemToFirestore(item, verifiedUid: verifiedUid)
    }

    private func syncItemToFirestore(_ item: PantryItemModel, verifiedUid: String?) {
        #if canImport(FirebaseFirestore)
        guard let uid = verifiedUid, !uid.isEmpty else { return }
        let payload: [String: Any] = [
            "id": item.id,
            "imageUrl": "",
            "scannedAt": item.scannedAt.isEmpty ? ISO8601DateFormatter().string(from: Date()) : item.scannedAt,
            "storageCondition": item.storageCondition,
            "storageZone": item.storageZone,
            "expiryDate": item.expiryDate,
            "dateType": item.dateType,
            "status": item.status,
            "brand": item.brand,
            "barcode": item.barcode,
            "notes": item.notes,
            "isLiveAiScan": true,
            "diagnostic": [
                "itemName": item.itemName,
                "category": item.category,
                "freshnessScore": item.freshnessScore,
                "verdict": item.verdict,
                "verdictAction": item.verdict,
                "confidence": 75,
                "shelfLifeEstimate": item.expiryDate.isEmpty ? "3-5 days" : "Expires \(item.expiryDate)",
                "nutritionalRetention": "Logged via iOS companion",
                "microbialRisk": item.freshnessScore < 50 ? "High" : "Low",
                "storageRecommendation": item.storageCondition
            ]
        ]
        Firestore.firestore().collection("users").document(uid)
            .collection("pantry").document(item.id)
            .setData(payload)
        #endif
    }

    func updateStatus(id: String, status: String, verifiedUid: String?) {
        pantryItems = pantryItems.map { item in
            guard item.id == id else { return item }
            var copy = item
            copy.status = status
            return copy
        }
        persistLocal()
        #if canImport(FirebaseFirestore)
        guard let uid = verifiedUid, !uid.isEmpty else { return }
        Firestore.firestore().collection("users").document(uid)
            .collection("pantry").document(id)
            .updateData(["status": status])
        #endif
    }

    func deleteItem(id: String, verifiedUid: String?) {
        pantryItems.removeAll { $0.id == id }
        persistLocal()
        #if canImport(FirebaseFirestore)
        guard let uid = verifiedUid, !uid.isEmpty else { return }
        Firestore.firestore().collection("users").document(uid)
            .collection("pantry").document(id)
            .delete()
        #endif
    }

    func recordHistory(_ entry: ScanHistoryEntryModel, verifiedUid: String?) {
        let deduped = scanHistory.filter { $0.id != entry.id }
        scanHistory = Array(([entry] + deduped).prefix(60))
        persistLocal()
        #if canImport(FirebaseFirestore)
        guard let uid = verifiedUid, !uid.isEmpty else { return }
        var payload: [String: Any] = [
            "id": entry.id,
            "itemName": entry.itemName,
            "category": entry.category,
            "scanType": entry.scanType,
            "verdict": entry.verdict,
            "scannedAt": entry.scannedAt
        ]
        if let score = entry.freshnessScore {
            payload["freshnessScore"] = score
        }
        Firestore.firestore().collection("users").document(uid)
            .collection("scanHistory").document(entry.id)
            .setData(payload)
        #endif
    }

    func deleteHistoryEntry(id: String, verifiedUid: String?) {
        scanHistory.removeAll { $0.id == id }
        persistLocal()
        #if canImport(FirebaseFirestore)
        guard let uid = verifiedUid, !uid.isEmpty else { return }
        Firestore.firestore().collection("users").document(uid)
            .collection("scanHistory").document(id)
            .delete()
        #endif
    }

    static func daysRemaining(expiryIso: String, timezoneIdentifier: String? = nil) -> Int? {
        let prefix = String(expiryIso.prefix(10))
        guard prefix.count == 10 else { return nil }
        let tz = timezoneIdentifier.flatMap { TimeZone(identifier: $0) } ?? TimeZone.current
        var calendar = Calendar.current
        calendar.timeZone = tz

        let fmt = DateFormatter()
        fmt.calendar = calendar
        fmt.timeZone = tz
        fmt.dateFormat = "yyyy-MM-dd"
        guard let target = fmt.date(from: prefix) else { return nil }
        let startToday = calendar.startOfDay(for: Date())
        let startTarget = calendar.startOfDay(for: target)
        return calendar.dateComponents([.day], from: startToday, to: startTarget).day
    }
}
