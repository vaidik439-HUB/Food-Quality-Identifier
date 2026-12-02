import SwiftUI
import PhotosUI

struct ScannerView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onSavedToPantry: () -> Void

    @State private var scanMode = 0 // 0 = Photo AI, 1 = Barcode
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
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    FqiSectionHeader(
                        eyebrow: "Visual & Label Inspection",
                        title: "Food Quality Scanner",
                        subtitle: "Assess produce surface quality or query packaged GS1/EAN barcodes."
                    )

                    Picker("Scan Mode", selection: $scanMode) {
                        Text("Photo AI Screening").tag(0)
                        Text("Barcode Lookup").tag(1)
                    }
                    .pickerStyle(.segmented)

                    if scanMode == 0 {
                        FqiCard {
                            Text("Inspection Context")
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(BotanicalColor.ink)

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Category Hint")
                                    .font(.caption)
                                    .foregroundStyle(BotanicalColor.muted)
                                Picker("Category", selection: $selectedCategory) {
                                    ForEach(categories, id: \.self) { Text($0) }
                                }
                                .pickerStyle(.menu)
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                Text("Storage Condition")
                                    .font(.caption)
                                    .foregroundStyle(BotanicalColor.muted)
                                Picker("Storage", selection: $selectedStorage) {
                                    ForEach(storages, id: \.self) { Text($0) }
                                }
                                .pickerStyle(.menu)
                            }

                            PhotosPicker(selection: $selectedPhotoItem, matching: .images) {
                                Label("Select Food Photo from Library", systemImage: "photo.on.rectangle")
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 6)
                            }
                            .buttonStyle(.bordered)

                            if let image = selectedUIImage {
                                Image(uiImage: image)
                                    .resizable()
                                    .scaledToFit()
                                    .frame(maxHeight: 200)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 10)
                                            .stroke(BotanicalColor.border, lineWidth: 1)
                                    )

                                Button {
                                    Task { await analyzeImage(image) }
                                } label: {
                                    if isScanning {
                                        ProgressView()
                                            .tint(BotanicalColor.onPrimary)
                                            .frame(maxWidth: .infinity)
                                    } else {
                                        Text("Run Quality Screening")
                                            .frame(maxWidth: .infinity)
                                    }
                                }
                                .buttonStyle(.borderedProminent)
                                .disabled(isScanning)
                            }
                        }
                    } else {
                        FqiCard {
                            Text("Packaged Food Barcode Lookup")
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(BotanicalColor.ink)
                            Text("Queries public product registries and runs preliminary 14-digit FSSAI syntax validation.")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)

                            TextField("Enter EAN-13 / UPC-A / GS1 Barcode", text: $barcodeInput)
                                .keyboardType(.numberPad)
                                .padding(12)
                                .background(BotanicalColor.subtle)
                                .clipShape(RoundedRectangle(cornerRadius: 10))

                            Button {
                                Task { await lookupBarcode() }
                            } label: {
                                Text("Lookup Product & Nutrition")
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(isScanning || barcodeInput.trimmingCharacters(in: .whitespaces).count < 8)
                        }
                    }

                    if isScanning {
                        FqiCard(subtle: true) {
                            HStack(spacing: 12) {
                                ProgressView()
                                Text(scanMode == 0 ? "Analyzing visual cues..." : "Looking up barcode registry...")
                                    .font(.subheadline)
                                    .foregroundStyle(BotanicalColor.ink)
                            }
                        }
                    }

                    if let errorMessage {
                        FqiCard(subtle: true) {
                            Text(errorMessage)
                                .foregroundStyle(BotanicalColor.danger)
                                .font(.footnote)
                        }
                    }

                    if let diag = diagnostic {
                        let scoreColor = diag.freshnessScore >= 75
                            ? BotanicalColor.primary
                            : (diag.freshnessScore >= 45 ? BotanicalColor.warning : BotanicalColor.danger)

                        FqiCard {
                            HStack(alignment: .top) {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(diag.category.uppercased())
                                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                        .foregroundStyle(BotanicalColor.primary)
                                    Text(diag.itemName)
                                        .font(.system(size: 20, weight: .semibold, design: .serif))
                                        .foregroundStyle(BotanicalColor.ink)
                                    Text(diag.verdict)
                                        .font(.subheadline.weight(.semibold))
                                        .foregroundStyle(scoreColor)
                                }
                                Spacer()
                                Text("\(diag.freshnessScore)/100")
                                    .font(.system(size: 24, weight: .bold, design: .serif))
                                    .foregroundStyle(scoreColor)
                            }

                            GeometryReader { geo in
                                ZStack(alignment: .leading) {
                                    RoundedRectangle(cornerRadius: 4)
                                        .fill(BotanicalColor.subtle)
                                    RoundedRectangle(cornerRadius: 4)
                                        .fill(scoreColor)
                                        .frame(width: geo.size.width * CGFloat(max(0, min(100, diag.freshnessScore))) / 100.0)
                                }
                            }
                            .frame(height: 8)

                            Text("Storage Guidance: \(diag.storageRecommendation)")
                                .font(.subheadline)
                            Text("Estimated Shelf Life: \(diag.shelfLifeEstimate)")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)

                            Divider()

                            Text("Observable Surface Cues vs. Requires Lab Testing")
                                .font(.caption.bold())
                                .foregroundStyle(BotanicalColor.ink)
                            Text("Observed visually: Texture \(diag.surfaceTextureScore)/100, browning \(diag.browningIndexScore)/100, moisture \(diag.moistureLevelScore)/100. \(diag.surfaceTextureNote)")
                                .font(.caption)
                            Text("Requires laboratory testing: \(diag.visualDisclaimer ?? "Chemical residues, artificial ripening agents (CaC2), and microbial pathogens cannot be confirmed from an image alone.")")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)

                            Button("Save Inspection to Pantry") {
                                saveDiagnosticToPantry(diag)
                            }
                            .buttonStyle(.borderedProminent)
                            .frame(maxWidth: .infinity)
                        }
                    }

                    if let prod = barcodeProduct {
                        FqiCard {
                            Text("BARCODE #\(prod.barcode)")
                                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                .foregroundStyle(BotanicalColor.primary)
                            Text(prod.productName)
                                .font(.system(size: 20, weight: .semibold, design: .serif))
                            if !prod.brand.isEmpty {
                                Text("Brand: \(prod.brand)")
                                    .font(.subheadline)
                                    .foregroundStyle(BotanicalColor.muted)
                            }
                            if !prod.ingredientsText.isEmpty {
                                Text("Ingredients: \(prod.ingredientsText)")
                                    .font(.caption)
                            }
                            if let fssai = prod.fssaiInfo, !fssai.licenseNumber.isEmpty {
                                FqiCard(subtle: true, padding: 12) {
                                    Text("FSSAI Preliminary Format: \(fssai.licenseNumber) (\(fssai.isValidFormat ? "14-digit format valid" : "check format"))")
                                        .font(.caption.bold())
                                        .foregroundStyle(BotanicalColor.primary)
                                    Text("Format validation is preliminary syntax checking only. Confirm active registration on FoSCoS.")
                                        .font(.caption2)
                                        .foregroundStyle(BotanicalColor.muted)
                                    if let url = URL(string: fssai.foscosVerifyUrl) {
                                        Link("Verify on FoSCoS Portal", destination: url)
                                            .font(.caption.bold())
                                    }
                                }
                            }
                        }
                    }
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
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
