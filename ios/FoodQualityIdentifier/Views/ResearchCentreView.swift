import SwiftUI

struct ResearchCentreView: View {
    var body: some View {
        NavigationStack {
            List(IngredientCatalog.researchDossiers) { dossier in
                VStack(alignment: .leading, spacing: 8) {
                    Text(dossier.category.uppercased())
                        .font(.caption2.bold())
                        .foregroundStyle(Color.accentColor)
                    Text(dossier.title)
                        .font(.headline)
                    Text(dossier.summary)
                        .font(.subheadline)
                    Text("Visual AI Can Observe: \(dossier.visualCanObserve)")
                        .font(.caption)
                    Text("Requires Lab Testing: \(dossier.labRequired)")
                        .font(.caption)
                        .foregroundStyle(.secondary)

                    ForEach(dossier.keyTakeaways, id: \.self) { point in
                        Text("• \(point)")
                            .font(.caption)
                    }

                    if let url = URL(string: dossier.authorityUrl) {
                        Link("Open \(dossier.authorityName)", destination: url)
                            .font(.caption.bold())
                    }
                }
                .padding(.vertical, 6)
            }
            .navigationTitle("Research Centre")
        }
    }
}
