import SwiftUI

private enum AnalyticsRange: String, CaseIterable, Identifiable {
    case sevenDays = "7d"
    case thirtyDays = "30d"
    case all = "All Time"

    var id: String { rawValue }

    var dayCount: Int? {
        switch self {
        case .sevenDays: return 7
        case .thirtyDays: return 30
        case .all: return nil
        }
    }
}

struct AnalyticsView: View {
    @EnvironmentObject private var pantryStore: PantryStore
    @State private var range: AnalyticsRange = .thirtyDays

    private var cutoffDate: Date? {
        guard let days = range.dayCount else { return nil }
        return Calendar.current.date(byAdding: .day, value: -days, to: Date())
    }

    private func isWithinCutoff(_ iso: String) -> Bool {
        guard let cutoff = cutoffDate else { return true }
        guard !iso.isEmpty else { return true }
        let fmt = ISO8601DateFormatter()
        if let d = fmt.date(from: iso) { return d >= cutoff }
        return true
    }

    private var filteredHistory: [ScanHistoryEntryModel] {
        pantryStore.scanHistory.filter { isWithinCutoff($0.scannedAt) }
    }

    private var filteredPantry: [PantryItemModel] {
        pantryStore.pantryItems.filter { isWithinCutoff($0.scannedAt) }
    }

    private var avgFreshness: String {
        guard !filteredPantry.isEmpty else { return "--" }
        let sum = filteredPantry.reduce(0) { $0 + $1.freshnessScore }
        return "\(sum / filteredPantry.count)%"
    }

    private var consumedCount: Int {
        filteredPantry.filter { $0.status == "consumed" }.count
    }

    private var compostedCount: Int {
        filteredPantry.filter { $0.status == "composted" }.count
    }

    private var categoryCounts: [(String, Int)] {
        let grouped = Dictionary(grouping: filteredPantry) { $0.category.isEmpty ? "Uncategorized" : $0.category }
        return grouped.map { ($0.key, $0.value.count) }.sorted { $0.1 > $1.1 }.prefix(6).map { $0 }
    }

    private var dailyCounts: [(String, Int)] {
        let days = min(range.dayCount ?? 14, 14)
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
        let fmt = DateFormatter()
        fmt.calendar = cal
        fmt.timeZone = cal.timeZone
        fmt.dateFormat = "yyyy-MM-dd"

        let today = Date()
        return (0..<days).compactMap { idx -> (String, Int)? in
            guard let d = cal.date(byAdding: .day, value: -(days - 1 - idx), to: today) else { return nil }
            let prefix = fmt.string(from: d)
            let count = filteredHistory.filter { $0.scannedAt.hasPrefix(prefix) }.count
            return (String(prefix.dropFirst(5)), count)
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                FqiSectionHeader(
                    eyebrow: "Telemetry & Kitchen Insights",
                    title: "Food Intelligence Analytics",
                    subtitle: "Real-time metrics computed strictly from your logged pantry items and scan archive."
                )

                Picker("Date Range", selection: $range) {
                    ForEach(AnalyticsRange.allCases) { r in
                        Text(r.rawValue).tag(r)
                    }
                }
                .pickerStyle(.segmented)

                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                    FqiMetricTile(label: "Scans Logged", value: "\(filteredHistory.count)", caption: range.rawValue)
                    FqiMetricTile(label: "Mean Freshness", value: avgFreshness, caption: "\(filteredPantry.count) items")
                    FqiMetricTile(label: "Consumed", value: "\(consumedCount)", caption: "rescued items")
                    FqiMetricTile(
                        label: "Composted",
                        value: "\(compostedCount)",
                        caption: "discarded",
                        accent: compostedCount > 0 ? BotanicalColor.warning : BotanicalColor.primary
                    )
                }

                FqiCard {
                    Text("SCAN ACTIVITY OVER TIME")
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .foregroundStyle(BotanicalColor.primary)
                    Text("Daily Photo & Barcode Screenings")
                        .font(.headline)

                    if filteredHistory.isEmpty {
                        Text("No scan events recorded in this date window yet. Scan produce or packaged barcodes to populate trend activity.")
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)
                    } else {
                        let points = dailyCounts
                        let maxVal = max(points.map(\.1).max() ?? 1, 1)
                        GeometryReader { geo in
                            ZStack {
                                Path { path in
                                    let baselineY = geo.size.height - 10
                                    path.move(to: CGPoint(x: 0, y: baselineY))
                                    path.addLine(to: CGPoint(x: geo.size.width, y: baselineY))
                                }
                                .stroke(BotanicalColor.border, lineWidth: 1)

                                Path { path in
                                    let count = points.count
                                    let stepX = count > 1 ? geo.size.width / CGFloat(count - 1) : geo.size.width
                                    let usableH = max(geo.size.height - 24, 20)
                                    let baselineY = geo.size.height - 10

                                    for (idx, item) in points.enumerated() {
                                        let x = CGFloat(idx) * stepX
                                        let y = baselineY - (CGFloat(item.1) / CGFloat(maxVal)) * usableH
                                        if idx == 0 {
                                            path.move(to: CGPoint(x: x, y: y))
                                        } else {
                                            path.addLine(to: CGPoint(x: x, y: y))
                                        }
                                    }
                                }
                                .stroke(BotanicalColor.primary, style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
                            }
                        }
                        .frame(height: 130)

                        HStack {
                            Text(points.first?.0 ?? "")
                            Spacer()
                            Text("Peak: \(maxVal) / day")
                            Spacer()
                            Text(points.last?.0 ?? "")
                        }
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(BotanicalColor.muted)
                    }
                }

                FqiCard {
                    Text("CATEGORY DISTRIBUTION")
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .foregroundStyle(BotanicalColor.primary)
                    Text("Pantry Composition")
                        .font(.headline)

                    if categoryCounts.isEmpty {
                        Text("No pantry items recorded in this range.")
                            .font(.caption)
                            .foregroundStyle(BotanicalColor.muted)
                    } else {
                        let maxCat = max(categoryCounts.map(\.1).max() ?? 1, 1)
                        VStack(spacing: 10) {
                            ForEach(categoryCounts, id: \.0) { cat, count in
                                VStack(alignment: .leading, spacing: 4) {
                                    HStack {
                                        Text(cat).font(.caption)
                                        Spacer()
                                        Text("\(count)")
                                            .font(.system(size: 11, weight: .semibold, design: .monospaced))
                                            .foregroundStyle(BotanicalColor.primary)
                                    }
                                    GeometryReader { geo in
                                        ZStack(alignment: .leading) {
                                            RoundedRectangle(cornerRadius: 4)
                                                .fill(BotanicalColor.subtle)
                                            RoundedRectangle(cornerRadius: 4)
                                                .fill(BotanicalColor.primary)
                                                .frame(width: geo.size.width * CGFloat(count) / CGFloat(maxCat))
                                        }
                                    }
                                    .frame(height: 8)
                                }
                            }
                        }
                    }
                }
            }
            .padding()
        }
        .background(BotanicalColor.canvas.ignoresSafeArea())
        .navigationTitle("Analytics")
        .navigationBarTitleDisplayMode(.inline)
    }
}
