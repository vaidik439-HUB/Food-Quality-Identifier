import SwiftUI

struct HomeDashboardView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onSelectTab: (AppTab) -> Void
    let onOpenAuth: () -> Void

    private var activeItems: [PantryItemModel] {
        pantryStore.pantryItems.filter { $0.status == "active" }
    }

    private var urgentItems: [PantryItemModel] {
        activeItems.filter { item in
            guard let days = PantryStore.daysRemaining(expiryIso: item.expiryDate) else { return false }
            return days <= 3
        }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("FOOD INTELLIGENCE WORKSPACE")
                            .font(.caption.bold())
                            .foregroundStyle(Color.accentColor)
                        Text(authService.isEmailVerified
                             ? "Welcome, \(authService.displayName ?? authService.email ?? "Analyst")"
                             : "Scientific Food Screening")
                            .font(.title3.bold())
                    }
                    .padding(.vertical, 4)

                    if !authService.isEmailVerified {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Guest / Offline Mode Active")
                                .font(.subheadline.bold())
                            Text("Barcode lookup, Ingredient Lab, and local Pantry tracking work offline. Sign in with a verified email for Cloud AI scanning and Firestore sync.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            Button("Sign In / Verify Account") {
                                onOpenAuth()
                            }
                            .buttonStyle(.bordered)
                        }
                        .padding(.vertical, 4)
                    }
                }

                Section("Workspace Overview") {
                    HStack(spacing: 12) {
                        MetricBox(title: "Active Pantry", value: "\(activeItems.count)", color: Color.accentColor)
                        MetricBox(title: "Expiring <=3d", value: "\(urgentItems.count)", color: urgentItems.isEmpty ? Color.accentColor : .orange)
                        MetricBox(title: "Recent Scans", value: "\(pantryStore.scanHistory.count)", color: .blue)
                    }
                }

                Section("Quick Workflows") {
                    Button {
                        onSelectTab(.scanner)
                    } label: {
                        Label("Inspect Food Photo or Lookup Barcode", systemImage: "camera.viewfinder")
                    }
                    Button {
                        onSelectTab(.ingredients)
                    } label: {
                        Label("Open Ingredient & Additive Lab", systemImage: "flask")
                    }
                    Button {
                        onSelectTab(.research)
                    } label: {
                        Label("Read Food Safety Research Notes", systemImage: "book.closed")
                    }
                }

                if !urgentItems.isEmpty {
                    Section("Urgent Shelf-Life Alerts") {
                        ForEach(urgentItems.prefix(5)) { item in
                            let days = PantryStore.daysRemaining(expiryIso: item.expiryDate)
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(item.itemName).fontWeight(.semibold)
                                    Text("\(item.category) • \(item.storageZone)")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                if let days {
                                    Text(days < 0 ? "Expired \(-days)d ago" : (days == 0 ? "Today" : "In \(days)d"))
                                        .font(.caption.bold())
                                        .foregroundStyle(days <= 0 ? .red : .orange)
                                }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Food Quality")
        }
    }
}

private struct MetricBox: View {
    let title: String
    let value: String
    let color: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.caption2)
                .foregroundStyle(.secondary)
            Text(value)
                .font(.title2.bold())
                .foregroundStyle(color)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(Color(.secondarySystemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }
}
