import SwiftUI

struct PantryView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var pantryStore: PantryStore

    let onOpenAuth: () -> Void

    @State private var statusFilter = "active"
    @State private var showAddSheet = false

    private var filteredItems: [PantryItemModel] {
        pantryStore.pantryItems.filter { $0.status == statusFilter }
    }

    private var verifiedUid: String? {
        authService.isEmailVerified ? authService.uid : nil
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Picker("Status", selection: $statusFilter) {
                        Text("Active").tag("active")
                        Text("Consumed").tag("consumed")
                        Text("Composted").tag("composted")
                    }
                    .pickerStyle(.segmented)
                }

                Section("Pantry Inventory (\(filteredItems.count))") {
                    if filteredItems.isEmpty {
                        Text("No \(statusFilter) pantry items yet.")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(filteredItems) { item in
                            let days = PantryStore.daysRemaining(expiryIso: item.expiryDate)
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text(item.itemName).font(.headline)
                                    Spacer()
                                    Text("\(item.freshnessScore)%")
                                        .font(.subheadline.bold())
                                        .foregroundStyle(item.freshnessScore >= 75 ? Color.accentColor : .orange)
                                }
                                Text("\(item.category) • \(item.storageZone)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                if let days {
                                    Text(days < 0 ? "Expired \(-days)d ago (\(item.expiryDate))" : (days == 0 ? "Expires today" : "Expires in \(days)d (\(item.expiryDate))"))
                                        .font(.caption.bold())
                                        .foregroundStyle(days <= 1 ? .red : Color.accentColor)
                                }
                                HStack {
                                    if item.status == "active" {
                                        Button("Consumed") {
                                            pantryStore.updateStatus(id: item.id, status: "consumed", verifiedUid: verifiedUid)
                                        }
                                        .buttonStyle(.bordered)
                                        Button("Composted") {
                                            pantryStore.updateStatus(id: item.id, status: "composted", verifiedUid: verifiedUid)
                                        }
                                        .buttonStyle(.bordered)
                                    }
                                    Spacer()
                                    Button("Delete", role: .destructive) {
                                        pantryStore.deleteItem(id: item.id, verifiedUid: verifiedUid)
                                    }
                                    .font(.caption)
                                }
                            }
                            .padding(.vertical, 4)
                        }
                    }
                }

                if !pantryStore.scanHistory.isEmpty {
                    Section("Recent Scan History") {
                        ForEach(pantryStore.scanHistory.prefix(10)) { hist in
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(hist.itemName).font(.subheadline.bold())
                                    Text("\(hist.scanType.uppercased()) • \(hist.category)")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text(hist.verdict).font(.caption)
                            }
                        }
                    }
                }

                Section("Account") {
                    HStack {
                        Text(authService.email ?? "Guest Session")
                            .font(.caption)
                        Spacer()
                        if authService.uid != nil {
                            Button("Sign Out", role: .destructive) {
                                authService.signOut()
                            }
                        } else {
                            Button("Sign In") {
                                onOpenAuth()
                            }
                        }
                    }
                }
            }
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
                AddPantryItemSheet { newItem in
                    pantryStore.addItem(newItem, verifiedUid: verifiedUid)
                }
            }
        }
    }
}

private struct AddPantryItemSheet: View {
    @Environment(\.dismiss) private var dismiss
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
            .navigationTitle("Add Pantry Item")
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
                        let item = PantryItemModel(
                            id: "item-\(Int(Date().timeIntervalSince1970 * 1000))",
                            itemName: name.trimmingCharacters(in: .whitespaces),
                            category: category.isEmpty ? "Produce" : category,
                            storageZone: storageZone,
                            expiryDate: fmt.string(from: expiryDate),
                            scannedAt: ISO8601DateFormatter().string(from: Date())
                        )
                        onSave(item)
                        dismiss()
                    }
                    .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
    }
}
