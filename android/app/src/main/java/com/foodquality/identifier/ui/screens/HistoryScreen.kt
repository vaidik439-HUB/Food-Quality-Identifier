package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.model.ScanHistoryItemEntity
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HistoryScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
) {
    var searchQuery by remember { mutableStateOf("") }
    var typeFilter by remember { mutableStateOf("all") }
    var selectedEntry by remember { mutableStateOf<ScanHistoryItemEntity?>(null) }

    val filtered = remember(uiState.scanHistory, searchQuery, typeFilter) {
        val q = searchQuery.trim().lowercase()
        uiState.scanHistory.filter { entry ->
            val typeOk = typeFilter == "all" || entry.scanType.equals(typeFilter, ignoreCase = true)
            val queryOk = q.isBlank() ||
                entry.itemName.lowercase().contains(q) ||
                entry.category.lowercase().contains(q) ||
                entry.verdict.lowercase().contains(q)
            typeOk && queryOk
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            FqiSectionHeader(
                eyebrow = "Inspection Archive",
                title = "Scan History",
                subtitle = "Review past photo screenings and packaged barcode lookups.",
            )
        }

        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                label = { Text("Search scanned items or verdicts...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(modifier = Modifier.height(8.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("all" to "All", "photo" to "Photo AI", "barcode" to "Barcode").forEach { (key, label) ->
                    FilterChip(
                        selected = typeFilter == key,
                        onClick = { typeFilter = key },
                        label = { Text(label) },
                    )
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                FqiCard(subtle = true) {
                    Text(
                        text = "No scan history records match your current filter.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        } else {
            items(filtered, key = { it.id }) { entry ->
                FqiCard(padding = 14.dp, onClick = { selectedEntry = entry }) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = entry.scanType.uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text(entry.itemName, style = MaterialTheme.typography.titleMedium)
                            Text(
                                text = "${entry.category} • ${entry.verdict}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        if (entry.freshnessScore != null) {
                            Text(
                                text = "${entry.freshnessScore}%",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = entry.scannedAt.take(10),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        TextButton(onClick = { viewModel.deleteHistoryEntry(entry.id) }) {
                            Text("Remove", color = CrimsonDanger)
                        }
                    }
                }
            }
        }
    }

    selectedEntry?.let { entry ->
        AlertDialog(
            onDismissRequest = { selectedEntry = null },
            title = { Text(entry.itemName, style = MaterialTheme.typography.titleLarge) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Scan Mode: ${entry.scanType.uppercase()}")
                    Text("Category: ${entry.category}")
                    Text("Verdict: ${entry.verdict}")
                    entry.freshnessScore?.let { Text("Freshness Score: $it / 100") }
                    Text("Timestamp: ${entry.scannedAt}")
                }
            },
            confirmButton = {
                TextButton(onClick = { selectedEntry = null }) {
                    Text("Close")
                }
            },
        )
    }
}
