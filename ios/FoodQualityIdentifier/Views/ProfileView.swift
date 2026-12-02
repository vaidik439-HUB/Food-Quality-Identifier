import SwiftUI

struct ProfileView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onNavigateMore: (MoreDestination) -> Void
    let onOpenAuth: () -> Void

    @State private var editingName = ""

    private var initials: String {
        let raw = authService.displayName?.isEmpty == false
            ? authService.displayName!
            : (authService.email ?? "G")
        return String(raw.trimmingCharacters(in: .whitespacesAndNewlines).prefix(2)).uppercased()
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                FqiSectionHeader(
                    eyebrow: "Account Identity",
                    title: "Profile",
                    subtitle: "Manage your verified Firebase identity, cloud sync state, and workspace records."
                )

                FqiCard(padding: 18) {
                    HStack(spacing: 14) {
                        Text(initials)
                            .font(.system(size: 18, weight: .semibold, design: .serif))
                            .foregroundStyle(BotanicalColor.onPrimary)
                            .frame(width: 52, height: 52)
                            .background(BotanicalColor.primary)
                            .clipShape(RoundedRectangle(cornerRadius: 12))

                        VStack(alignment: .leading, spacing: 2) {
                            Text(authService.displayName?.isEmpty == false
                                 ? authService.displayName!
                                 : (authService.email ?? "Guest Workspace"))
                                .font(.headline)
                                .foregroundStyle(BotanicalColor.ink)
                            Text(authService.email ?? "Offline local session")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)
                            Text(authService.isAdminUser
                                 ? "VERIFIED ADMIN ACCOUNT"
                                 : (authService.isEmailVerified
                                    ? "VERIFIED EMAIL ACCOUNT"
                                    : (authService.uid != nil ? "EMAIL VERIFICATION PENDING" : "LOCAL GUEST SESSION")))
                                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                .foregroundStyle(BotanicalColor.primary)
                        }
                    }

                    if authService.uid != nil {
                        TextField("Display Name", text: $editingName)
                            .padding(10)
                            .background(BotanicalColor.subtle)
                            .clipShape(RoundedRectangle(cornerRadius: 10))

                        if let notice = authService.profileNotice, !notice.isEmpty {
                            Text(notice)
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.primary)
                        }

                        Button {
                            Task { await authService.updateDisplayName(editingName) }
                        } label: {
                            Text("Update Display Name")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(authService.isLoading || editingName.trimmingCharacters(in: .whitespaces).isEmpty)
                    } else {
                        Button {
                            onOpenAuth()
                        } label: {
                            Text("Sign In or Create Account")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                    }
                }

                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                    FqiMetricTile(label: "Pantry Records", value: "\(pantryStore.pantryItems.count)", caption: "saved entries")
                    FqiMetricTile(label: "Scan Archive", value: "\(pantryStore.scanHistory.count)", caption: "logged scans")
                }

                FqiCard {
                    Text("Workspace Controls")
                        .font(.subheadline.weight(.semibold))
                    Button {
                        onNavigateMore(.settings)
                    } label: {
                        Text("Open Preferences & Settings")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)

                    if authService.isAdminUser {
                        Button {
                            onNavigateMore(.admin)
                        } label: {
                            Text("Open Admin Telemetry Console")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.bordered)
                    }

                    if authService.uid != nil {
                        Button(role: .destructive) {
                            authService.signOut()
                        } label: {
                            Text("Sign Out")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.bordered)
                    }
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Profile")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear {
            editingName = authService.displayName ?? ""
        }
    }
}
