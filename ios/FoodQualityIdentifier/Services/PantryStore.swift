import Foundation
#if canImport(FirebaseFirestore)
import FirebaseFirestore
#endif

@MainActor
final class PantryStore: ObservableObject {
    @Published var pantryItems: [PantryItemModel] = []
    @Published var scanHistory: [ScanHistoryEntryModel] = []

    private let pantryKey = "fqi_ios_pantry_items"
    private let historyKey = "fqi_ios_scan_history"

    #if canImport(FirebaseFirestore)
    private var listener: ListenerRegistration?
    #endif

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
    }

    private func persistLocal() {
        if let data = try? JSONEncoder().encode(pantryItems) {
            UserDefaults.standard.set(data, forKey: pantryKey)
        }
        if let data = try? JSONEncoder().encode(scanHistory) {
            UserDefaults.standard.set(data, forKey: historyKey)
        }
    }

    func startSync(uid: String?) {
        #if canImport(FirebaseFirestore)
        listener?.remove()
        listener = nil
        guard let uid, !uid.isEmpty else { return }

        listener = Firestore.firestore()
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
        #endif
    }

    func addItem(_ item: PantryItemModel, verifiedUid: String?) {
        pantryItems.insert(item, at: 0)
        persistLocal()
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
        scanHistory = Array(([entry] + scanHistory).prefix(60))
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

    static func daysRemaining(expiryIso: String) -> Int? {
        let prefix = String(expiryIso.prefix(10))
        guard prefix.count == 10 else { return nil }
        let fmt = DateFormatter()
        fmt.calendar = Calendar.current
        fmt.timeZone = TimeZone.current
        fmt.dateFormat = "yyyy-MM-dd"
        guard let target = fmt.date(from: prefix) else { return nil }
        let startToday = Calendar.current.startOfDay(for: Date())
        let startTarget = Calendar.current.startOfDay(for: target)
        return Calendar.current.dateComponents([.day], from: startToday, to: startTarget).day
    }
}
