import SwiftUI

struct HistoryView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    @State private var searchQuery = ""
    @State private var typeFilter = "all"
    @State private var selectedEntry: ScanHistoryEntryModel?

    private var verifiedUid: String? {
        authService.isEmailVerified ? authService.uid : nil
    }

    private var filteredEntries: [ScanHistoryEntryModel] {
        let q = searchQuery.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        return pantryStore.scanHistory.filter { entry in
            let typeOk = typeFilter == "all" || entry.scanType.lowercased() == typeFilter
            let queryOk = q.isEmpty ||
                entry.itemName.lowercased().contains(q) ||
                entry.category.lowercased().contains(q) ||
                entry.verdict.lowercased().contains(q)
            return typeOk && queryOk
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                FqiSectionHeader(
                    eyebrow: "Inspection Archive",
                    title: "Scan History",
                    subtitle: "Review past visual food screenings and packaged barcode lookups."
                )

                TextField("Search scanned items or verdicts...", text: $searchQuery)
                    .padding(10)
                    .background(BotanicalColor.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(BotanicalColor.border, lineWidth: 1)
                    )

                Picker("Scan Type", selection: $typeFilter) {
                    Text("All").tag("all")
                    Text("Photo AI").tag("photo")
                    Text("Barcode").tag("barcode")
                }
                .pickerStyle(.segmented)

                if filteredEntries.isEmpty {
                    FqiCard(subtle: true) {
                        Text("No scan history records match your current filter.")
                            .font(.subheadline)
                            .foregroundStyle(BotanicalColor.muted)
                    }
                } else {
                    ForEach(filteredEntries) { entry in
                        FqiCard(padding: 14) {
                            HStack(alignment: .top) {
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(entry.scanType.uppercased())
                                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                        .foregroundStyle(BotanicalColor.primary)
                                    Text(entry.itemName)
                                        .font(.headline)
                                        .foregroundStyle(BotanicalColor.ink)
                                    Text("\(entry.category) • \(entry.verdict)")
                                        .font(.caption)
                                        .foregroundStyle(BotanicalColor.muted)
                                }
                                Spacer()
                                if let score = entry.freshnessScore {
                                    Text("\(score)%")
                                        .font(.system(size: 16, weight: .bold, design: .monospaced))
                                        .foregroundStyle(BotanicalColor.primary)
                                }
                            }

                            HStack {
                                Text(String(entry.scannedAt.prefix(10)))
                                    .font(.system(size: 11, design: .monospaced))
                                    .foregroundStyle(BotanicalColor.muted)
                                Spacer()
                                Button("Inspect") {
                                    selectedEntry = entry
                                }
                                .font(.caption)
                                Button("Remove", role: .destructive) {
                                    pantryStore.deleteHistoryEntry(id: entry.id, verifiedUid: verifiedUid)
                                }
                                .font(.caption)
                            }
                        }
                    }
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Scan History")
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item: $selectedEntry) { entry in
            NavigationStack {
                VStack(alignment: .leading, spacing: 12) {
                    Text(entry.itemName)
                        .font(.system(size: 22, weight: .semibold, design: .serif))
                    Text("Mode: \(entry.scanType.uppercased())")
                    Text("Category: \(entry.category)")
                    Text("Verdict: \(entry.verdict)")
                    if let score = entry.freshnessScore {
                        Text("Freshness Score: \(score) / 100")
                    }
                    Text("Recorded: \(entry.scannedAt)")
                        .font(.caption)
                        .foregroundStyle(BotanicalColor.muted)
                    Spacer()
                }
                .padding()
                .frame(maxWidth: .infinity, alignment: .leading)
                .navigationTitle("Scan Record")
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Done") { selectedEntry = nil }
                    }
                }
            }
        }
    }
}
