package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.IngredientCatalog

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IngredientLabScreen() {
    var statementInput by remember { mutableStateOf("") }
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }

    val categories = remember {
        listOf("All") + IngredientCatalog.entries.map { it.category }.distinct()
    }
    val matchedFromText = remember(statementInput) {
        IngredientCatalog.analyzeText(statementInput)
    }
    val filteredCatalog = remember(searchQuery, selectedCategory) {
        IngredientCatalog.entries.filter { entry ->
            val catOk = selectedCategory == "All" || entry.category == selectedCategory
            val q = searchQuery.trim().lowercase()
            val qOk = q.isBlank() ||
                entry.canonicalName.lowercase().contains(q) ||
                entry.insOrENumber.lowercase().contains(q) ||
                entry.purpose.lowercase().contains(q)
            catOk && qOk
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text(
                text = "Ingredient & Additive Intelligence Lab",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
            )
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = IngredientCatalog.EDUCATIONAL_NOTICE,
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.padding(12.dp),
                )
            }
        }

        item {
            OutlinedTextField(
                value = statementInput,
                onValueChange = { statementInput = it },
                label = { Text("Paste Ingredient List (e.g., Water, Sugar, INS 330, E211, Soy Lecithin)") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
        }

        if (matchedFromText.isNotEmpty()) {
            item {
                Text(
                    text = "Detected Additives (${matchedFromText.size})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            items(matchedFromText, key = { "match-${it.id}" }) { entry ->
                IngredientCard(entry)
            }
        }

        item {
            Text(
                text = "INS & E-Number Reference Library",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
            )
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                label = { Text("Search INS / E-number / additive name") },
                singleLine = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp),
            )
            FlowRow(
                modifier = Modifier.padding(top = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                categories.forEach { cat ->
                    FilterChip(
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = cat },
                        label = { Text(cat) },
                    )
                }
            }
        }

        items(filteredCatalog, key = { it.id }) { entry ->
            IngredientCard(entry)
        }
    }
}

@Composable
private fun IngredientCard(entry: com.foodquality.identifier.data.IngredientEntry) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = "${entry.canonicalName} (${entry.insOrENumber})",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = "${entry.category} • ${entry.purpose}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.primary,
            )
            Text(entry.evidenceSummary, style = MaterialTheme.typography.bodySmall)
            Text(
                text = "Hazard vs. Risk: ${entry.hazardVsRiskNote}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = entry.regulatoryStatus,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
