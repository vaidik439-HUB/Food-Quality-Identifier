import SwiftUI

struct PantryView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onOpenHistory: () -> Void
    let onOpenAuth: () -> Void

    @State private var statusFilter = "active"
    @State private var zoneFilter = "all"
    @State private var searchQuery = ""
    @State private var showAddSheet = false
    @State private var editingItem: PantryItemModel?

    private var filteredItems: [PantryItemModel] {
        let q = searchQuery.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        return pantryStore.pantryItems.filter { item in
            let statusOk = item.status == statusFilter
            let zoneOk = zoneFilter == "all" || item.storageZone.lowercased() == zoneFilter
            let queryOk = q.isEmpty ||
                item.itemName.lowercased().contains(q) ||
                item.category.lowercased().contains(q)
            return statusOk && zoneOk && queryOk
        }
    }

    private var verifiedUid: String? {
        authService.isEmailVerified ? authService.uid : nil
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    FqiSectionHeader(
                        eyebrow: "Timezone: \(pantryStore.preferences.timezone)",
                        title: "Smart Pantry",
                        subtitle: "Monitor shelf-life countdowns, storage zones, and household stock status."
                    )

                    TextField("Search pantry items...", text: $searchQuery)
                        .padding(10)
                        .background(BotanicalColor.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(BotanicalColor.border, lineWidth: 1)
                        )

                    Picker("Status", selection: $statusFilter) {
                        Text("Active").tag("active")
                        Text("Consumed").tag("consumed")
                        Text("Composted").tag("composted")
                    }
                    .pickerStyle(.segmented)

                    Picker("Zone", selection: $zoneFilter) {
                        Text("All Zones").tag("all")
                        Text("Fridge").tag("fridge")
                        Text("Freezer").tag("freezer")
                        Text("Pantry").tag("pantry")
                    }
                    .pickerStyle(.segmented)

                    if filteredItems.isEmpty {
                        FqiCard(subtle: true) {
                            Text("No \(statusFilter) pantry items match your filters. Scan food or tap + to add an entry.")
                                .font(.subheadline)
                                .foregroundStyle(BotanicalColor.muted)
                        }
                    } else {
                        ForEach(filteredItems) { item in
                            let days = PantryStore.daysRemaining(
                                expiryIso: item.expiryDate,
                                timezoneIdentifier: pantryStore.preferences.timezone
                            )
                            FqiCard(padding: 14) {
                                HStack {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(item.itemName)
                                            .font(.headline)
                                            .foregroundStyle(BotanicalColor.ink)
                                        Text("\(item.category) • \(item.storageZone)")
                                            .font(.caption)
                                            .foregroundStyle(BotanicalColor.muted)
                                    }
                                    Spacer()
                                    Text("\(item.freshnessScore)%")
                                        .font(.system(size: 16, weight: .bold, design: .monospaced))
                                        .foregroundStyle(item.freshnessScore >= 75 ? BotanicalColor.primary : BotanicalColor.warning)
                                }

                                if let days {
                                    Text(days < 0 ? "Expired \(-days)d ago (\(item.expiryDate))" : (days == 0 ? "Expires today (\(item.expiryDate))" : "Expires in \(days)d (\(item.expiryDate))"))
                                        .font(.caption.bold())
                                        .foregroundStyle(days <= 1 ? BotanicalColor.danger : BotanicalColor.primary)
                                }

                                HStack(spacing: 8) {
                                    if item.status == "active" {
                                        Button("Consumed") {
                                            pantryStore.updateStatus(id: item.id, status: "consumed", verifiedUid: verifiedUid)
                                        }
                                        .buttonStyle(.bordered)
                                        .font(.caption)

                                        Button("Composted") {
                                            pantryStore.updateStatus(id: item.id, status: "composted", verifiedUid: verifiedUid)
                                        }
                                        .buttonStyle(.bordered)
                                        .font(.caption)
                                    }
                                    Spacer()
                                    Button("Edit") {
                                        editingItem = item
                                    }
                                    .font(.caption)
                                    Button("Delete", role: .destructive) {
                                        pantryStore.deleteItem(id: item.id, verifiedUid: verifiedUid)
                                    }
                                    .font(.caption)
                                }
                            }
                        }
                    }

                    FqiCard(subtle: true, padding: 14) {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(authService.isEmailVerified ? "Cloud Synced (\(authService.email ?? ""))" : "Local Device Storage")
                                    .font(.caption.bold())
                                Text("\(pantryStore.scanHistory.count) scan records archived")
                                    .font(.caption2)
                                    .foregroundStyle(BotanicalColor.muted)
                            }
                            Spacer()
                            Button("History") { onOpenHistory() }
                                .font(.caption.weight(.semibold))
                            if !authService.isEmailVerified {
                                Button("Sign In") { onOpenAuth() }
                                    .font(.caption.weight(.semibold))
                            }
                        }
                    }
                }
                .padding()
            }
            .background(BotanicalColor.canvas.ignoresSafeArea())
            .navigationTitle("Smart Pantry")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showAddSheet = true
                    } label: {
                        Image(systemName: "plus")
                    }
                }
            }
            .sheet(isPresented: $showAddSheet) {
                PantryItemEditorSheet(title: "Add Pantry Item", existing: nil) { newItem in
                    pantryStore.addItem(newItem, verifiedUid: verifiedUid)
                }
            }
            .sheet(item: $editingItem) { item in
                PantryItemEditorSheet(title: "Edit Pantry Item", existing: item) { updated in
                    pantryStore.updateItem(updated, verifiedUid: verifiedUid)
                }
            }
        }
    }
}

private struct PantryItemEditorSheet: View {
    @Environment(\.dismiss) private var dismiss
    let title: String
    let existing: PantryItemModel?
    let onSave: (PantryItemModel) -> Void

    @State private var name = ""
    @State private var category = "Produce"
    @State private var storageZone = "fridge"
    @State private var expiryDate = Calendar.current.date(byAdding: .day, value: 4, to: Date()) ?? Date()

    var body: some View {
        NavigationStack {
            Form {
                TextField("Food Item Name", text: $name)
                TextField("Category", text: $category)
                Picker("Storage Zone", selection: $storageZone) {
                    Text("Fridge").tag("fridge")
                    Text("Freezer").tag("freezer")
                    Text("Pantry").tag("pantry")
                }
                DatePicker("Expiry Date", selection: $expiryDate, displayedComponents: .date)
            }
            .navigationTitle(title)
            .onAppear {
                if let existing {
                    name = existing.itemName
                    category = existing.category
                    storageZone = existing.storageZone
                    let fmt = DateFormatter()
                    fmt.dateFormat = "yyyy-MM-dd"
                    if let parsed = fmt.date(from: String(existing.expiryDate.prefix(10))) {
                        expiryDate = parsed
                    }
                }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        let fmt = DateFormatter()
                        fmt.calendar = Calendar.current
                        fmt.timeZone = TimeZone.current
                        fmt.dateFormat = "yyyy-MM-dd"
                        let isoExpiry = fmt.string(from: expiryDate)
                        if var copy = existing {
                            copy.itemName = name.trimmingCharacters(in: .whitespaces)
                            copy.category = category.isEmpty ? "Produce" : category
                            copy.storageZone = storageZone
                            copy.expiryDate = isoExpiry
                            onSave(copy)
                        } else {
                            let item = PantryItemModel(
                                id: "item-\(Int(Date().timeIntervalSince1970 * 1000))",
                                itemName: name.trimmingCharacters(in: .whitespaces),
                                category: category.isEmpty ? "Produce" : category,
                                storageZone: storageZone,
                                expiryDate: isoExpiry,
                                scannedAt: ISO8601DateFormatter().string(from: Date())
                            )
                            onSave(item)
                        }
                        dismiss()
                    }
                    .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
    }
}
