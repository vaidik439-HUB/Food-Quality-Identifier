import SwiftUI

struct AdminView: View {
    @EnvironmentObject private var authService: AuthService

    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var health: AdminHealthDTO?
    @State private var telemetry: AdminTelemetrySnapshotDTO?
    @State private var securityEvents: [AdminSecurityEventDTO] = []

    private let apiClient = APIClient()

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                FqiSectionHeader(
                    eyebrow: "Protected Operations",
                    title: "Admin Telemetry Console",
                    subtitle: "Live backend health, Gemini quota counters, and recent security events."
                )

                if !authService.isAdminUser {
                    FqiCard(subtle: true) {
                        Text("Access Restricted")
                            .font(.headline)
                            .foregroundStyle(BotanicalColor.danger)
                        Text("This console requires an email-verified administrator account authorized on the server.")
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)
                    }
                } else {
                    Button {
                        Task { await loadMonitoring() }
                    } label: {
                        Text(isLoading ? "Refreshing Telemetry..." : "Refresh Server Diagnostics")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(isLoading)

                    if let errorMessage {
                        FqiCard(subtle: true) {
                            Text(errorMessage)
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.danger)
                        }
                    }

                    if let health {
                        FqiCard {
                            Text("SERVER HEALTH")
                                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                .foregroundStyle(BotanicalColor.primary)
                            Text("Runtime: \(health.runtime)")
                            Text("Gemini API Configured: \(health.aiConfigured ? "Yes" : "No")")
                            Text("Default Timezone: \(health.defaultTimezone) • Cron: \(health.cronSchedule)")
                                .font(.caption)
                                .foregroundStyle(BotanicalColor.muted)
                        }
                    }

                    if let tel = telemetry {
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                            FqiMetricTile(label: "AI Requests", value: "\(tel.aiRequests)", caption: "\(tel.successCount) succeeded")
                            FqiMetricTile(label: "Avg Latency", value: "\(Int(tel.avgLatencyMs)) ms", caption: "max \(Int(tel.maxLatencyMs)) ms")
                            FqiMetricTile(label: "Quota Blocked", value: "\(tel.quotaExhaustedCount)", caption: "rate blocked: \(tel.rateLimitBlockedCount)")
                            FqiMetricTile(label: "Auth Failures", value: "\(tel.authFailureCount)", caption: "rejected uploads: \(tel.uploadRejectedCount)")
                        }
                    }

                    if !securityEvents.isEmpty {
                        Text("RECENT SECURITY EVENTS (\(securityEvents.count))")
                            .font(.system(size: 11, weight: .semibold, design: .monospaced))
                            .foregroundStyle(BotanicalColor.primary)

                        ForEach(securityEvents.prefix(15)) { ev in
                            FqiCard(padding: 12) {
                                Text("\(ev.category.uppercased()) • \(ev.endpoint)")
                                    .font(.system(size: 10, weight: .semibold, design: .monospaced))
                                    .foregroundStyle(BotanicalColor.primary)
                                Text(ev.detail)
                                    .font(.caption)
                                Text(ev.ts)
                                    .font(.caption2)
                                    .foregroundStyle(BotanicalColor.muted)
                            }
                        }
                    }
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Admin Console")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            if authService.isAdminUser {
                await loadMonitoring()
            }
        }
    }

    private func loadMonitoring() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        let token = await authService.fetchIdToken()
        do {
            async let h = apiClient.fetchAdminHealth(idToken: token)
            async let t = apiClient.fetchAdminTelemetry(idToken: token)
            async let s = apiClient.fetchAdminSecurityEvents(idToken: token)
            let (healthRes, telRes, secRes) = try await (h, t, s)
            health = healthRes
            telemetry = telRes.telemetry
            securityEvents = secRes.events
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
