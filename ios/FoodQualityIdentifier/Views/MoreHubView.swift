import SwiftUI

struct MoreHubView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    @Binding var navigationPath: [MoreDestination]
    let onOpenAuth: () -> Void

    var body: some View {
        NavigationStack(path: $navigationPath) {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    FqiSectionHeader(
                        eyebrow: "Workspace Directory",
                        title: "More Tools & Account",
                        subtitle: "Open analytics, scan history, research dossiers, profile, and preferences."
                    )

                    NavigationLink(value: MoreDestination.analytics) {
                        HubRowView(
                            eyebrow: "INTELLIGENCE",
                            title: "Analytics & Insights",
                            subtitle: "Daily scan activity, category composition, and freshness trends."
                        )
                    }
                    .buttonStyle(.plain)

                    NavigationLink(value: MoreDestination.research) {
                        HubRowView(
                            eyebrow: "KNOWLEDGE BASE",
                            title: "Food Safety Research Centre",
                            subtitle: "Ripening agents, 4°C cold chain, and laboratory boundaries."
                        )
                    }
                    .buttonStyle(.plain)

                    NavigationLink(value: MoreDestination.history) {
                        HubRowView(
                            eyebrow: "ARCHIVE",
                            title: "Scan History",
                            subtitle: "Inspect \(pantryStore.scanHistory.count) logged photo & barcode screenings."
                        )
                    }
                    .buttonStyle(.plain)

                    NavigationLink(value: MoreDestination.profile) {
                        HubRowView(
                            eyebrow: "IDENTITY",
                            title: "Profile",
                            subtitle: authService.email ?? "Manage account verification and display name."
                        )
                    }
                    .buttonStyle(.plain)

                    NavigationLink(value: MoreDestination.settings) {
                        HubRowView(
                            eyebrow: "CONFIGURATION",
                            title: "Settings & Timezone",
                            subtitle: "Theme (\(pantryStore.preferences.themeMode)) • \(pantryStore.preferences.timezone)"
                        )
                    }
                    .buttonStyle(.plain)

                    if authService.isAdminUser {
                        NavigationLink(value: MoreDestination.admin) {
                            HubRowView(
                                eyebrow: "ADMINISTRATION",
                                title: "Admin Telemetry Console",
                                subtitle: "Server health, Gemini API counters, and security audit log."
                            )
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
            .navigationTitle("More")
            .navigationDestination(for: MoreDestination.self) { destination in
                switch destination {
                case .analytics:
                    AnalyticsView()
                case .research:
                    ResearchCentreView()
                case .history:
                    HistoryView()
                case .profile:
                    ProfileView(
                        onNavigateMore: { next in navigationPath.append(next) },
                        onOpenAuth: onOpenAuth
                    )
                case .settings:
                    SettingsView(onOpenProfile: { navigationPath.append(.profile) })
                case .admin:
                    AdminView()
                }
            }
        }
    }
}

private struct HubRowView: View {
    let eyebrow: String
    let title: String
    let subtitle: String

    var body: some View {
        FqiCard(padding: 16) {
            HStack {
                VStack(alignment: .leading, spacing: 3) {
                    Text(eyebrow)
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .foregroundStyle(BotanicalColor.primary)
                    Text(title)
                        .font(.headline)
                        .foregroundStyle(BotanicalColor.ink)
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(BotanicalColor.muted)
                }
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.caption.bold())
                    .foregroundStyle(BotanicalColor.primary)
            }
        }
    }
}
