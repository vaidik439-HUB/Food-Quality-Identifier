import SwiftUI

struct ResearchCentreView: View {
    @State private var searchQuery = ""
    @State private var selectedCategory = "All"

    private var categories: [String] {
        ["All"] + Array(Set(IngredientCatalog.researchDossiers.map { $0.category })).sorted()
    }

    private var filteredDossiers: [ResearchDossier] {
        IngredientCatalog.researchDossiers.filter { d in
            let catOk = selectedCategory == "All" || d.category == selectedCategory
            let q = searchQuery.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            let qOk = q.isEmpty ||
                d.title.lowercased().contains(q) ||
                d.summary.lowercased().contains(q) ||
                d.category.lowercased().contains(q)
            return catOk && qOk
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                FqiSectionHeader(
                    eyebrow: "Scientific Knowledge Base",
                    title: "Food Safety Research Centre",
                    subtitle: "Evidence-based food chemistry, cold-chain microbiology, and visual-versus-laboratory boundaries."
                )

                TextField("Search dossiers, ripening agents, pathogens...", text: $searchQuery)
                    .padding(10)
                    .background(BotanicalColor.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(BotanicalColor.border, lineWidth: 1)
                    )

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(categories, id: \.self) { cat in
                            Button(cat) {
                                selectedCategory = cat
                            }
                            .buttonStyle(.bordered)
                            .tint(selectedCategory == cat ? BotanicalColor.primary : BotanicalColor.muted)
                        }
                    }
                }

                ForEach(filteredDossiers) { dossier in
                    FqiCard {
                        Text(dossier.category.uppercased())
                            .font(.system(size: 10, weight: .semibold, design: .monospaced))
                            .foregroundStyle(BotanicalColor.primary)

                        Text(dossier.title)
                            .font(.system(size: 19, weight: .semibold, design: .serif))
                            .foregroundStyle(BotanicalColor.ink)

                        Text(dossier.summary)
                            .font(.subheadline)
                            .foregroundStyle(BotanicalColor.ink)

                        Divider()

                        Text("Visual AI Can Observe")
                            .font(.caption.bold())
                            .foregroundStyle(BotanicalColor.primary)
                        Text(dossier.visualCanObserve)
                            .font(.caption)

                        Text("Requires Laboratory Testing")
                            .font(.caption.bold())
                            .foregroundStyle(BotanicalColor.danger)
                        Text(dossier.labRequired)
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)

                        ForEach(dossier.keyTakeaways, id: \.self) { point in
                            Text("• \(point)")
                                .font(.caption)
                        }

                        if let url = URL(string: dossier.authorityUrl) {
                            Link("Open \(dossier.authorityName)", destination: url)
                                .font(.caption.bold())
                        }
                    }
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Research Centre")
        .navigationBarTitleDisplayMode(.inline)
    }
}
