import SwiftUI
import PhotosUI

struct ScannerView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onSavedToPantry: () -> Void

    @State private var selectedCategory = "Auto-Detect"
    @State private var selectedStorage = "Refrigerated (4°C)"
    @State private var barcodeInput = ""
    @State private var selectedPhotoItem: PhotosPickerItem?
    @State private var selectedUIImage: UIImage?
    @State private var isScanning = false
    @State private var errorMessage: String?
    @State private var diagnostic: ProduceDiagnosticDTO?
    @State private var barcodeProduct: OpenFoodFactsProductDTO?

    private let apiClient = APIClient()
    private let categories = ["Auto-Detect", "Produce", "Dairy & Eggs", "Bakery", "Packaged Food"]
    private let storages = ["Refrigerated (4°C)", "Ambient (22°C)", "Frozen (-18°C)"]

    var body: some View {
        NavigationStack {
            Form {
                Section("Food Photo Inspection") {
                    Picker("Category", selection: $selectedCategory) {
                        ForEach(categories, id: \.self) { Text($0) }
                    }

                    Picker("Storage", selection: $selectedStorage) {
                        ForEach(storages, id: \.self) { Text($0) }
                    }

                    PhotosPicker(selection: $selectedPhotoItem, matching: .images) {
                        Label("Select Food Photo from Library", systemImage: "photo.on.rectangle")
                    }

                    if let image = selectedUIImage {
                        Image(uiImage: image)
                            .resizable()
                            .scaledToFit()
                            .frame(maxHeight: 180)
                            .clipShape(RoundedRectangle(cornerRadius: 8))

                        Button {
                            Task { await analyzeImage(image) }
                        } label: {
                            if isScanning {
                                ProgressView()
                            } else {
                                Text("Run Quality Screening")
                            }
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(isScanning)
                    }
                }

                Section("Packaged Food Barcode Lookup") {
                    TextField("Enter EAN-13 / UPC-A / GS1 Barcode", text: $barcodeInput)
                        .keyboardType(.numberPad)

                    Button("Lookup Product & Nutrition") {
                        Task { await lookupBarcode() }
                    }
                    .disabled(isScanning || barcodeInput.trimmingCharacters(in: .whitespaces).count < 8)
                }

                if let errorMessage {
                    Section("Notice") {
                        Text(errorMessage)
                            .foregroundStyle(.red)
                            .font(.footnote)
                    }
                }

                if let diag = diagnostic {
                    Section("Inspection Result — \(diag.itemName)") {
                        HStack {
                            VStack(alignment: .leading) {
                                Text(diag.category).font(.caption).foregroundStyle(.secondary)
                                Text(diag.verdict).font(.headline)
                            }
                            Spacer()
                            Text("\(diag.freshnessScore)/100")
                                .font(.title2.bold())
                                .foregroundStyle(diag.freshnessScore >= 75 ? Color.accentColor : (diag.freshnessScore >= 45 ? .orange : .red))
                        }

                        Text("Storage Guidance: \(diag.storageRecommendation)")
                            .font(.subheadline)
                        Text("Estimated Shelf Life: \(diag.shelfLifeEstimate)")
                            .font(.caption)

                        VStack(alignment: .leading, spacing: 6) {
                            Text("Observable Surface Cues vs. Requires Lab Testing")
                                .font(.caption.bold())
                            Text("Observed visually: Texture \(diag.surfaceTextureScore)/100, browning \(diag.browningIndexScore)/100, moisture \(diag.moistureLevelScore)/100. \(diag.surfaceTextureNote)")
                                .font(.caption)
                            Text("Requires laboratory testing: \(diag.visualDisclaimer ?? "Chemical residues, artificial ripening agents (CaC2), and microbial pathogens cannot be confirmed from an image alone.")")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Button("Save Inspection to Pantry") {
                            saveDiagnosticToPantry(diag)
                        }
                        .buttonStyle(.borderedProminent)
                    }
                }

                if let prod = barcodeProduct {
                    Section("Barcode Result — \(prod.productName)") {
                        if !prod.brand.isEmpty {
                            Text("Brand: \(prod.brand)")
                        }
                        Text("Barcode: \(prod.barcode)").font(.caption)
                        if !prod.ingredientsText.isEmpty {
                            Text("Ingredients: \(prod.ingredientsText)")
                                .font(.caption)
                        }
                        if let fssai = prod.fssaiInfo, !fssai.licenseNumber.isEmpty {
                            Text("FSSAI Preliminary Format: \(fssai.licenseNumber) — Verify official licence at foscos.fssai.gov.in")
                                .font(.caption)
                                .foregroundStyle(Color.accentColor)
                        }
                    }
                }
            }
            .navigationTitle("Food Scanner")
            .onChange(of: selectedPhotoItem) { _, newItem in
                Task {
                    if let data = try? await newItem?.loadTransferable(type: Data.self),
                       let uiImg = UIImage(data: data) {
                        selectedUIImage = uiImg
                    }
                }
            }
        }
    }

    private func analyzeImage(_ image: UIImage) async {
        isScanning = true
        errorMessage = nil
        defer { isScanning = false }

        guard let jpegData = image.jpegData(compressionQuality: 0.8) else {
            errorMessage = "Could not encode image."
            return
        }
        let token = await authService.fetchIdToken()
        let req = AnalyzeImageRequest(
            imageBase64: jpegData.base64EncodedString(),
            mimeType: "image/jpeg",
            storageCondition: selectedStorage,
            itemHint: nil,
            categoryHint: selectedCategory == "Auto-Detect" ? nil : selectedCategory,
            language: "en"
        )
        do {
            let res = try await apiClient.analyzeFood(requestBody: req, idToken: token)
            if let diag = res.diagnostic {
                diagnostic = diag
                let verifiedUid = authService.isEmailVerified ? authService.uid : nil
                pantryStore.recordHistory(
                    ScanHistoryEntryModel(
                        id: "hist-\(Int(Date().timeIntervalSince1970 * 1000))",
                        itemName: diag.itemName,
                        category: diag.category,
                        scanType: "photo",
                        freshnessScore: diag.freshnessScore,
                        verdict: diag.verdict,
                        scannedAt: ISO8601DateFormatter().string(from: Date())
                    ),
                    verifiedUid: verifiedUid
                )
            } else {
                errorMessage = res.error ?? "No diagnostic returned."
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func lookupBarcode() async {
        let code = barcodeInput.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !code.isEmpty else { return }
        isScanning = true
        errorMessage = nil
        defer { isScanning = false }

        let token = await authService.fetchIdToken()
        do {
            let res = try await apiClient.lookupBarcode(code, idToken: token)
            if res.found, let product = res.product {
                barcodeProduct = product
                let verifiedUid = authService.isEmailVerified ? authService.uid : nil
                pantryStore.recordHistory(
                    ScanHistoryEntryModel(
                        id: "hist-\(Int(Date().timeIntervalSince1970 * 1000))",
                        itemName: product.productName,
                        category: product.categories.isEmpty ? "Packaged Food" : product.categories,
                        scanType: "barcode",
                        freshnessScore: nil,
                        verdict: "Barcode #\(product.barcode)",
                        scannedAt: ISO8601DateFormatter().string(from: Date())
                    ),
                    verifiedUid: verifiedUid
                )
            } else {
                errorMessage = res.error ?? "Barcode \(code) not found in public catalogs."
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func saveDiagnosticToPantry(_ diag: ProduceDiagnosticDTO) {
        let item = PantryItemModel(
            id: "scan-\(Int(Date().timeIntervalSince1970 * 1000))",
            itemName: diag.itemName,
            category: diag.category,
            freshnessScore: diag.freshnessScore,
            verdict: diag.verdict,
            storageCondition: selectedStorage,
            storageZone: selectedStorage.contains("Frozen") ? "freezer" : (selectedStorage.contains("Ambient") ? "pantry" : "fridge"),
            scannedAt: ISO8601DateFormatter().string(from: Date())
        )
        let verifiedUid = authService.isEmailVerified ? authService.uid : nil
        pantryStore.addItem(item, verifiedUid: verifiedUid)
        onSavedToPantry()
    }
}
