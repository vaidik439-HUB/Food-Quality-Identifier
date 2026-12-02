import SwiftUI

struct HomeDashboardView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onSelectTab: (AppTab) -> Void
    let onNavigateMore: (MoreDestination) -> Void
    let onOpenAuth: () -> Void

    private var activeItems: [PantryItemModel] {
        pantryStore.pantryItems.filter { $0.status == "active" }
    }

    private var urgentItems: [PantryItemModel] {
        activeItems.filter { item in
            guard let days = PantryStore.daysRemaining(
                expiryIso: item.expiryDate,
                timezoneIdentifier: pantryStore.preferences.timezone
            ) else { return false }
            return days <= 3
        }
    }

    private var averageFreshness: String {
        guard !activeItems.isEmpty else { return "--" }
        let total = activeItems.reduce(0) { $0 + $1.freshnessScore }
        return "\(total / activeItems.count)%"
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    FqiCard(padding: 18) {
                        Text("BOTANICAL PRECISION INTELLIGENCE")
                            .font(.system(size: 11, weight: .semibold, design: .monospaced))
                            .tracking(0.7)
                            .foregroundStyle(BotanicalColor.primary)

                        Text(authService.isEmailVerified
                             ? "Welcome back, \(authService.displayName?.isEmpty == false ? authService.displayName! : (authService.email ?? "Analyst"))"
                             : "Food Quality Identifier")
                            .font(.system(size: 26, weight: .semibold, design: .serif))
                            .foregroundStyle(BotanicalColor.ink)

                        Text("Screen produce surface freshness, inspect packaged barcodes and INS additives, and track household shelf life in one workspace.")
                            .font(.subheadline)
                            .foregroundStyle(BotanicalColor.muted)

                        HStack(spacing: 10) {
                            Button("Inspect Food") {
                                onSelectTab(.scanner)
                            }
                            .buttonStyle(.borderedProminent)
                            .frame(maxWidth: .infinity)

                            Button("Ingredient Lab") {
                                onSelectTab(.ingredients)
                            }
                            .buttonStyle(.bordered)
                            .frame(maxWidth: .infinity)
                        }
                        .padding(.top, 4)
                    }

                    if !authService.isEmailVerified {
                        FqiCard(subtle: true, padding: 14) {
                            Text("Local Offline Session")
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(BotanicalColor.ink)
                            Text("Barcode lookup, Ingredient Lab, and local Pantry storage work offline. Sign in with a verified email to unlock Cloud AI scanning and Firestore sync.")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)
                            Button("Sign In / Verify Email") {
                                onOpenAuth()
                            }
                            .buttonStyle(.bordered)
                        }
                    }

                    FqiSectionHeader(
                        eyebrow: "Kitchen Telemetry",
                        title: "Live Inventory Summary"
                    )

                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                        Button { onSelectTab(.pantry) } label: {
                            FqiMetricTile(label: "Active Pantry", value: "\(activeItems.count)", caption: "tracked items")
                        }
                        .buttonStyle(.plain)

                        Button { onSelectTab(.pantry) } label: {
                            FqiMetricTile(
                                label: "Expiring <=3d",
                                value: "\(urgentItems.count)",
                                caption: "priority queue",
                                accent: urgentItems.isEmpty ? BotanicalColor.primary : BotanicalColor.warning
                            )
                        }
                        .buttonStyle(.plain)

                        Button { onNavigateMore(.analytics) } label: {
                            FqiMetricTile(label: "Mean Freshness", value: averageFreshness, caption: "active stock")
                        }
                        .buttonStyle(.plain)

                        Button { onNavigateMore(.history) } label: {
                            FqiMetricTile(label: "Logged Scans", value: "\(pantryStore.scanHistory.count)", caption: "photo & barcode")
                        }
                        .buttonStyle(.plain)
                    }

                    FqiSectionHeader(
                        eyebrow: "Workspace Modules",
                        title: "Scientific & Kitchen Tools"
                    )

                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                        Button { onNavigateMore(.analytics) } label: {
                            HomeModuleCard(eyebrow: "ANALYTICS", title: "Insights", detail: "Category mix & trends.")
                        }
                        .buttonStyle(.plain)

                        Button { onNavigateMore(.research) } label: {
                            HomeModuleCard(eyebrow: "RESEARCH", title: "Safety Dossiers", detail: "Visual vs. lab limits.")
                        }
                        .buttonStyle(.plain)

                        Button { onSelectTab(.pantry) } label: {
                            HomeModuleCard(eyebrow: "INVENTORY", title: "Smart Pantry", detail: "Zones & timezone alerts.")
                        }
                        .buttonStyle(.plain)

                        Button { onNavigateMore(.history) } label: {
                            HomeModuleCard(eyebrow: "ARCHIVE", title: "Scan History", detail: "Inspect past scans.")
                        }
                        .buttonStyle(.plain)
                    }

                    if !urgentItems.isEmpty {
                        HStack {
                            FqiSectionHeader(
                                eyebrow: "Priority Queue",
                                title: "Expiring Within 3 Days"
                            )
                            Spacer()
                            Button("Open Pantry") { onSelectTab(.pantry) }
                                .font(.caption.weight(.semibold))
                        }

                        ForEach(urgentItems.prefix(5)) { item in
                            let days = PantryStore.daysRemaining(
                                expiryIso: item.expiryDate,
                                timezoneIdentifier: pantryStore.preferences.timezone
                            )
                            FqiCard(padding: 14) {
                                HStack {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(item.itemName)
                                            .font(.subheadline.weight(.semibold))
                                            .foregroundStyle(BotanicalColor.ink)
                                        Text("\(item.category) • \(item.storageZone)")
                                            .font(.caption)
                                            .foregroundStyle(BotanicalColor.muted)
                                    }
                                    Spacer()
                                    if let days {
                                        Text(days < 0 ? "Expired \(-days)d ago" : (days == 0 ? "Today" : "In \(days)d"))
                                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                                            .foregroundStyle(days <= 0 ? BotanicalColor.danger : BotanicalColor.warning)
                                            .padding(.horizontal, 8)
                                            .padding(.vertical, 4)
                                            .background(BotanicalColor.subtle)
                                            .clipShape(RoundedRectangle(cornerRadius: 6))
                                    }
                                }
                            }
                        }
                    }

                    FqiCard(subtle: true, padding: 14) {
                        Text("SCIENTIFIC BOUNDARY")
                            .font(.system(size: 10, weight: .semibold, design: .monospaced))
                            .foregroundStyle(BotanicalColor.primary)
                        Text("Camera screening evaluates visible surface quality only. Pathogens, pesticide residues, calcium carbide, and official FSSAI licence status require laboratory tests and official registries.")
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)
                    }
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
            .navigationTitle("Food Quality")
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    Button { onNavigateMore(.profile) } label: {
                        Image(systemName: "person.circle")
                    }
                    Button { onNavigateMore(.settings) } label: {
                        Image(systemName: "gearshape")
                    }
                }
            }
        }
    }
}

private struct HomeModuleCard: View {
    let eyebrow: String
    let title: String
    let detail: String

    var body: some View {
        FqiCard(padding: 14) {
            Text(eyebrow)
                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                .foregroundStyle(BotanicalColor.primary)
            Text(title)
                .font(.system(size: 17, weight: .semibold, design: .serif))
                .foregroundStyle(BotanicalColor.ink)
            Text(detail)
                .font(.caption)
                .foregroundStyle(BotanicalColor.muted)
        }
    }
}
