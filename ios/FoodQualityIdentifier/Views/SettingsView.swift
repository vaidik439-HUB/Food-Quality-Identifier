import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var pantryStore: PantryStore
    let onOpenProfile: () -> Void

    private let timezones = [
        "Asia/Kolkata",
        "UTC",
        "America/New_York",
        "America/Los_Angeles",
        "Europe/London",
        "Asia/Tokyo"
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                FqiSectionHeader(
                    eyebrow: "App Configuration",
                    title: "Settings & Preferences",
                    subtitle: "Configure Botanical Precision appearance, countdown timezone, and reminder scope."
                )

                FqiCard {
                    Text("APPEARANCE")
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .foregroundStyle(BotanicalColor.primary)
                    Text("Botanical Precision Theme")
                        .font(.headline)

                    Picker(
                        "Theme",
                        selection: Binding(
                            get: { pantryStore.preferences.themeMode },
                            set: { pantryStore.setThemeMode($0) }
                        )
                    ) {
                        Text("System").tag("system")
                        Text("Light").tag("light")
                        Text("Dark").tag("dark")
                    }
                    .pickerStyle(.segmented)
                }

                FqiCard {
                    Text("EXPIRY & TIMEZONE")
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .foregroundStyle(BotanicalColor.primary)
                    Text("Active Countdown Timezone")
                        .font(.headline)
                    Text("Pantry days-remaining calculations resolve midnight boundaries in \(pantryStore.preferences.timezone).")
                        .font(.caption)
                        .foregroundStyle(BotanicalColor.muted)

                    Picker(
                        "Timezone",
                        selection: Binding(
                            get: { pantryStore.preferences.timezone },
                            set: { pantryStore.setTimezone($0) }
                        )
                    ) {
                        ForEach(timezones, id: \.self) { tz in
                            Text(tz).tag(tz)
                        }
                    }
                    .pickerStyle(.menu)
                }

                FqiCard {
                    Toggle(
                        isOn: Binding(
                            get: { pantryStore.preferences.remindersEnabled },
                            set: { pantryStore.setRemindersEnabled($0) }
                        )
                    ) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("In-App Expiry Alerts")
                                .font(.headline)
                            Text("Highlight items expiring within 3 days inside Home & Pantry views.")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)
                        }
                    }

                    Text("Scope notice: Closed-app background push notifications and scheduled email digests are planned future capabilities.")
                        .font(.caption)
                        .foregroundStyle(BotanicalColor.muted)
                }

                FqiCard(subtle: true) {
                    Text("Account & Sync")
                        .font(.headline)
                    Text("Manage your display name, email verification status, and session sign-out inside Profile.")
                        .font(.caption)
                        .foregroundStyle(BotanicalColor.muted)
                    Button("Go to Profile") {
                        onOpenProfile()
                    }
                    .buttonStyle(.bordered)
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
    }
}
