package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.EmeraldPrimary
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel
import java.time.LocalDate

@Composable
fun PantryScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
    onOpenAuth: () -> Unit,
) {
    var statusFilter by remember { mutableStateOf("active") }
    var showAddDialog by remember { mutableStateOf(false) }

    val filtered = remember(uiState.pantryItems, statusFilter) {
        uiState.pantryItems.filter { it.status == statusFilter }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = "Smart Pantry & History",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
            )
            Button(onClick = { showAddDialog = true }) {
                Text("+ Add")
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("active", "consumed", "composted").forEach { status ->
                FilterChip(
                    selected = statusFilter == status,
                    onClick = { statusFilter = status },
                    label = { Text(status.replaceFirstChar { it.uppercase() }) },
                )
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (filtered.isEmpty()) {
                item {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    ) {
                        Text(
                            text = "No $statusFilter pantry entries yet. Scan an item or tap + Add.",
                            style = MaterialTheme.typography.bodyMedium,
                            modifier = Modifier.padding(16.dp),
                        )
                    }
                }
            } else {
                items(filtered, key = { it.id }) { item ->
                    val days = PantryRepository.computeDaysRemaining(item.expiryDate)
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(item.itemName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                                Text(
                                    text = "${item.freshnessScore}%",
                                    color = if (item.freshnessScore >= 75) EmeraldPrimary else AmberWarning,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            Text(
                                text = "${item.category} • ${item.storageZone}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            if (item.expiryDate.isNotBlank()) {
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
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                if (item.status == "active") {
                                    OutlinedButton(onClick = { viewModel.updateStatus(item.id, "consumed") }) {
                                        Text("Consumed")
                                    }
                                    OutlinedButton(onClick = { viewModel.updateStatus(item.id, "composted") }) {
                                        Text("Composted")
                                    }
                                }
                                TextButton(onClick = { viewModel.deletePantryItem(item.id) }) {
                                    Text("Delete", color = CrimsonDanger)
                                }
                            }
                        }
                    }
                }
            }

            if (uiState.scanHistory.isNotEmpty()) {
                item {
                    Text(
                        text = "Recent Scan History",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(top = 8.dp),
                    )
                }
                items(uiState.scanHistory.take(10), key = { it.id }) { hist ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Column {
                                Text(hist.itemName, fontWeight = FontWeight.SemiBold)
                                Text("${hist.scanType.uppercase()} • ${hist.category}", style = MaterialTheme.typography.bodySmall)
                            }
                            Text(hist.verdict, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
            }

            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = uiState.user?.email ?: "Guest Session",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        if (uiState.user != null) {
                            TextButton(onClick = { viewModel.signOut() }) {
                                Text("Sign Out")
                            }
                        } else {
                            TextButton(onClick = onOpenAuth) {
                                Text("Sign In")
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        var name by remember { mutableStateOf("") }
        var category by remember { mutableStateOf("Produce") }
        var expiryIso by remember { mutableStateOf(LocalDate.now().plusDays(4).toString()) }
        var zone by remember { mutableStateOf("fridge") }

        AlertDialog(
            onDismissRequest = { showAddDialog = false },
            title = { Text("Add Pantry Item") },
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
                            viewModel.addManualPantryItem(name, category, expiryIso, zone)
                            showAddDialog = false
                        }
                    },
                ) {
                    Text("Save")
                }
            },
            dismissButton = {
                TextButton(onClick = { showAddDialog = false }) {
                    Text("Cancel")
                }
            },
        )
    }
}
