import SwiftUI

struct IngredientLabView: View {
    @State private var statementInput = ""
    @State private var searchQuery = ""
    @State private var selectedCategory = "All"

    private let samples: [(String, String)] = [
        ("Beverage", "Carbonated Water, Sugar, Citric Acid (INS 330), Sodium Benzoate (INS 211), Aspartame (INS 951)"),
        ("Bakery", "Wheat Flour, Water, Ascorbic Acid (INS 300), Soy Lecithin (INS 322), Potassium Sorbate (INS 202)"),
        ("Sauce", "Tomato Paste, Vinegar, Sugar, Xanthan Gum (INS 415), Monosodium Glutamate (INS 621)")
    ]

    private var categories: [String] {
        ["All"] + Array(Set(IngredientCatalog.entries.map { $0.category })).sorted()
    }

    private var detectedEntries: [IngredientEntry] {
        IngredientCatalog.analyzeText(statementInput)
    }

    private var filteredCatalog: [IngredientEntry] {
        IngredientCatalog.entries.filter { entry in
            let catOk = selectedCategory == "All" || entry.category == selectedCategory
            let q = searchQuery.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            let qOk = q.isEmpty ||
                entry.canonicalName.lowercased().contains(q) ||
                entry.insOrENumber.lowercased().contains(q) ||
                entry.purpose.lowercased().contains(q)
            return catOk && qOk
        }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    FqiSectionHeader(
                        eyebrow: "Additive & Codex Intelligence",
                        title: "Ingredient & INS Lab",
                        subtitle: "Decode INS/E-numbers, Acceptable Daily Intakes, and hazard-versus-risk context."
                    )

                    FqiCard(subtle: true, padding: 14) {
                        Text("SCIENTIFIC CONTEXT")
                            .font(.system(size: 10, weight: .semibold, design: .monospaced))
                            .foregroundStyle(BotanicalColor.primary)
                        Text(IngredientCatalog.educationalNotice)
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)
                    }

                    FqiCard {
                        Text("Analyze Ingredient Statement")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(BotanicalColor.ink)

                        TextField("Paste ingredients (e.g., Water, INS 330, E211, Soy Lecithin)", text: $statementInput, axis: .vertical)
                            .lineLimit(2...4)
                            .padding(10)
                            .background(BotanicalColor.subtle)
                            .clipShape(RoundedRectangle(cornerRadius: 10))

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(samples, id: \.0) { label, value in
                                    Button("Sample: \(label)") {
                                        statementInput = value
                                    }
                                    .buttonStyle(.bordered)
                                    .font(.caption)
                                }
                            }
                        }
                    }

                    if !detectedEntries.isEmpty {
                        Text("DETECTED ADDITIVES (\(detectedEntries.count))")
                            .font(.system(size: 11, weight: .semibold, design: .monospaced))
                            .foregroundStyle(BotanicalColor.primary)

                        ForEach(detectedEntries) { entry in
                            IngredientRowCard(entry: entry)
                        }
                    }

                    FqiSectionHeader(
                        eyebrow: "Reference Index",
                        title: "INS & E-Number Catalog"
                    )

                    TextField("Search INS / E-number / name", text: $searchQuery)
                        .padding(10)
                        .background(BotanicalColor.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(BotanicalColor.border, lineWidth: 1)
                        )

                    Picker("Filter Category", selection: $selectedCategory) {
                        ForEach(categories, id: \.self) { Text($0) }
                    }
                    .pickerStyle(.menu)

                    ForEach(filteredCatalog) { entry in
                        IngredientRowCard(entry: entry)
                    }
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
            .navigationTitle("Ingredient Lab")
        }
    }
}

private struct IngredientRowCard: View {
    let entry: IngredientEntry

    var body: some View {
        FqiCard(padding: 14) {
            Text("\(entry.category.uppercased()) • \(entry.insOrENumber)")
                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                .foregroundStyle(BotanicalColor.primary)
            Text(entry.canonicalName)
                .font(.headline)
                .foregroundStyle(BotanicalColor.ink)
            Text(entry.purpose)
                .font(.subheadline)
            Text(entry.evidenceSummary)
                .font(.caption)
                .foregroundStyle(BotanicalColor.ink)
            Text("Hazard vs. Risk: \(entry.hazardVsRiskNote)")
                .font(.caption)
                .foregroundStyle(BotanicalColor.muted)
            Text(entry.regulatoryStatus)
                .font(.caption2)
                .foregroundStyle(BotanicalColor.muted)
        }
    }
}
