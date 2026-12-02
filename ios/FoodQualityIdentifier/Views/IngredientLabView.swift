import SwiftUI

struct IngredientLabView: View {
    @State private var statementInput = ""
    @State private var searchQuery = ""
    @State private var selectedCategory = "All"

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
            List {
                Section {
                    Text(IngredientCatalog.educationalNotice)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                Section("Analyze Ingredient Statement") {
                    TextField("Paste ingredients (e.g., Water, Sugar, INS 330, E211, Soy Lecithin)", text: $statementInput, axis: .vertical)
                        .lineLimit(2...4)
                }

                if !detectedEntries.isEmpty {
                    Section("Detected Additives (\(detectedEntries.count))") {
                        ForEach(detectedEntries) { entry in
                            IngredientRow(entry: entry)
                        }
                    }
                }

                Section("INS & E-Number Reference Library") {
                    TextField("Search INS / E-number / name", text: $searchQuery)
                    Picker("Filter Category", selection: $selectedCategory) {
                        ForEach(categories, id: \.self) { Text($0) }
                    }
                    ForEach(filteredCatalog) { entry in
                        IngredientRow(entry: entry)
                    }
                }
            }
            .navigationTitle("Ingredient Lab")
        }
    }
}

private struct IngredientRow: View {
    let entry: IngredientEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text("\(entry.canonicalName) (\(entry.insOrENumber))")
                .font(.subheadline.bold())
            Text("\(entry.category) • \(entry.purpose)")
                .font(.caption)
                .foregroundStyle(Color.accentColor)
            Text(entry.evidenceSummary)
                .font(.caption)
            Text("Hazard vs. Risk: \(entry.hazardVsRiskNote)")
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
        .padding(.vertical, 3)
    }
}
