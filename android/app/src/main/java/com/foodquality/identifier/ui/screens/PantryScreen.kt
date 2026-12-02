package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.data.model.PantryItemEntity
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel
import java.time.LocalDate

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PantryScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
    onNavigateToHistory: () -> Unit,
    onOpenAuth: () -> Unit,
) {
    var statusFilter by remember { mutableStateOf("active") }
    var searchQuery by remember { mutableStateOf("") }
    var zoneFilter by remember { mutableStateOf("all") }
    var showAddDialog by remember { mutableStateOf(false) }
    var editingItem by remember { mutableStateOf<PantryItemEntity?>(null) }

    val timezone = uiState.preferences.timezone

    val filtered = remember(uiState.pantryItems, statusFilter, searchQuery, zoneFilter) {
        val q = searchQuery.trim().lowercase()
        uiState.pantryItems.filter { item ->
            val statusOk = item.status == statusFilter
            val zoneOk = zoneFilter == "all" || item.storageZone.equals(zoneFilter, ignoreCase = true)
            val queryOk = q.isBlank() ||
                item.itemName.lowercase().contains(q) ||
                item.category.lowercase().contains(q)
            statusOk && zoneOk && queryOk
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                FqiSectionHeader(
                    eyebrow = "Timezone: $timezone",
                    title = "Smart Pantry",
                )
            }
            Button(
                onClick = { showAddDialog = true },
                shape = RoundedCornerShape(10.dp),
            ) {
                Text("+ Add Item")
            }
        }

        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            label = { Text("Search pantry items...") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("active", "consumed", "composted").forEach { status ->
                FilterChip(
                    selected = statusFilter == status,
                    onClick = { statusFilter = status },
                    label = { Text(status.replaceFirstChar { it.uppercase() }) },
                )
            }
            listOf("all", "fridge", "freezer", "pantry").forEach { z ->
                FilterChip(
                    selected = zoneFilter == z,
                    onClick = { zoneFilter = z },
                    label = { Text(if (z == "all") "All Zones" else z.replaceFirstChar { it.uppercase() }) },
                )
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (filtered.isEmpty()) {
                item {
                    FqiCard(subtle = true) {
                        Text(
                            text = "No $statusFilter pantry entries match your filters. Scan an item or tap + Add Item.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            } else {
                items(filtered, key = { it.id }) { item ->
                    val days = PantryRepository.computeDaysRemaining(item.expiryDate, timezone)
                    FqiCard(padding = 14.dp) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(item.itemName, style = MaterialTheme.typography.titleMedium)
                                Text(
                                    text = "${item.category} • ${item.storageZone} • ${item.dateType.replace('_', ' ')}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Text(
                                text = "${item.freshnessScore}%",
                                style = MaterialTheme.typography.titleMedium,
                                color = if (item.freshnessScore >= 75) MaterialTheme.colorScheme.primary else AmberWarning,
                                fontWeight = FontWeight.Bold,
                            )
                        }

                        if (item.expiryDate.isNotBlank()) {
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = when {
                                    days == null -> "Expiry: ${item.expiryDate}"
                                    days < 0 -> "Expired ${-days} day(s) ago (${item.expiryDate})"
                                    days == 0L -> "Expires today (${item.expiryDate})"
                                    else -> "Expires in $days day(s) (${item.expiryDate})"
                                },
                                color = if (days != null && days <= 1L) CrimsonDanger else MaterialTheme.colorScheme.primary,
                                style = MaterialTheme.typography.labelMedium,
                            )
                        }

                        Spacer(modifier = Modifier.height(8.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (item.status == "active") {
                                OutlinedButton(
                                    onClick = { viewModel.updateStatus(item.id, "consumed") },
                                    shape = RoundedCornerShape(8.dp),
                                ) {
                                    Text("Consumed")
                                }
                                OutlinedButton(
                                    onClick = { viewModel.updateStatus(item.id, "composted") },
                                    shape = RoundedCornerShape(8.dp),
                                ) {
                                    Text("Composted")
                                }
                            }
                            TextButton(onClick = { editingItem = item }) {
                                Text("Edit")
                            }
                            TextButton(onClick = { viewModel.deletePantryItem(item.id) }) {
                                Text("Delete", color = CrimsonDanger)
                            }
                        }
                    }
                }
            }

            item {
                FqiCard(subtle = true, padding = 14.dp) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column {
                            Text(
                                text = if (uiState.isVerifiedAccount) {
                                    "Cloud Synced (${uiState.user?.email})"
                                } else {
                                    "Local Device Storage"
                                },
                                style = MaterialTheme.typography.bodySmall,
                            )
                            Text(
                                text = "${uiState.scanHistory.size} scan records archived",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Row {
                            TextButton(onClick = onNavigateToHistory) {
                                Text("History")
                            }
                            if (!uiState.isVerifiedAccount) {
                                TextButton(onClick = onOpenAuth) {
                                    Text("Sign In")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        PantryItemEditorDialog(
            title = "Add Pantry Item",
            initialName = "",
            initialCategory = "Produce",
            initialExpiry = LocalDate.now().plusDays(4).toString(),
            initialZone = "fridge",
            onDismiss = { showAddDialog = false },
            onSave = { name, cat, expiry, zone ->
                viewModel.addManualPantryItem(name, cat, expiry, zone)
                showAddDialog = false
            },
        )
    }

    editingItem?.let { item ->
        PantryItemEditorDialog(
            title = "Edit Pantry Item",
            initialName = item.itemName,
            initialCategory = item.category,
            initialExpiry = item.expiryDate.ifBlank { LocalDate.now().plusDays(3).toString() },
            initialZone = item.storageZone,
            onDismiss = { editingItem = null },
            onSave = { name, cat, expiry, zone ->
                viewModel.editPantryItem(
                    item.copy(
                        itemName = name,
                        category = cat,
                        expiryDate = expiry,
                        storageZone = zone,
                    )
                )
                editingItem = null
            },
        )
    }
}

@Composable
private fun PantryItemEditorDialog(
    title: String,
    initialName: String,
    initialCategory: String,
    initialExpiry: String,
    initialZone: String,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String) -> Unit,
) {
    var name by remember { mutableStateOf(initialName) }
    var category by remember { mutableStateOf(initialCategory) }
    var expiryIso by remember { mutableStateOf(initialExpiry) }
    var zone by remember { mutableStateOf(initialZone) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Food Item Name") },
                    singleLine = true,
                )
                OutlinedTextField(
                    value = category,
                    onValueChange = { category = it },
                    label = { Text("Category") },
                    singleLine = true,
                )
                OutlinedTextField(
                    value = expiryIso,
                    onValueChange = { expiryIso = it },
                    label = { Text("Expiry YYYY-MM-DD") },
                    singleLine = true,
                )
                OutlinedTextField(
                    value = zone,
                    onValueChange = { zone = it },
                    label = { Text("Storage Zone (fridge / freezer / pantry)") },
                    singleLine = true,
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (name.isNotBlank()) {
                        onSave(name.trim(), category.trim(), expiryIso.trim(), zone.trim())
                    }
                },
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        },
    )
}
