package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AssistChip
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
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.IngredientCatalog
import com.foodquality.identifier.data.IngredientEntry
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader

private val SAMPLE_LABELS = listOf(
    "Carbonated Drink" to "Carbonated Water, Sugar, Citric Acid (INS 330), Sodium Benzoate (INS 211), Aspartame (INS 951)",
    "Artisan Bakery" to "Wheat Flour, Water, Ascorbic Acid (INS 300), Soy Lecithin (INS 322), Potassium Sorbate (INS 202)",
    "Savory Sauce" to "Tomato Paste, Vinegar, Sugar, Xanthan Gum (INS 415), Monosodium Glutamate (INS 621)",
)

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
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            FqiSectionHeader(
                eyebrow = "Additive & Codex Intelligence",
                title = "Ingredient & INS Lab",
                subtitle = "Decode INS/E-numbers, Acceptable Daily Intakes, and hazard-versus-risk context.",
            )
        }

        item {
            FqiCard(subtle = true, padding = 14.dp) {
                Text(
                    text = "SCIENTIFIC CONTEXT",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = IngredientCatalog.EDUCATIONAL_NOTICE,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item {
            FqiCard {
                Text(
                    text = "Ingredient Label Analyzer",
                    style = MaterialTheme.typography.titleSmall,
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = statementInput,
                    onValueChange = { statementInput = it },
                    label = { Text("Paste ingredients (e.g., Water, INS 330, E211, Soy Lecithin)") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SAMPLE_LABELS.forEach { (label, text) ->
                        AssistChip(
                            onClick = { statementInput = text },
                            label = { Text("Sample: $label") },
                        )
                    }
                }
            }
        }

        if (matchedFromText.isNotEmpty()) {
            item {
                Text(
                    text = "DETECTED ADDITIVES (${matchedFromText.size})",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            items(matchedFromText, key = { "match-${it.id}" }) { entry ->
                IngredientCard(entry)
            }
        }

        item {
            FqiSectionHeader(
                eyebrow = "Reference Index",
                title = "INS & E-Number Catalog",
            )
            Spacer(modifier = Modifier.height(8.dp))
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                label = { Text("Search INS / E-number / additive name") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(modifier = Modifier.height(8.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
private fun IngredientCard(entry: IngredientEntry) {
    FqiCard(padding = 14.dp) {
        Text(
            text = "${entry.category.uppercase()} • ${entry.insOrENumber}",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = entry.canonicalName,
            style = MaterialTheme.typography.titleMedium,
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = entry.purpose,
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(entry.evidenceSummary, style = MaterialTheme.typography.bodySmall)
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Hazard vs. Risk: ${entry.hazardVsRiskNote}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = entry.regulatoryStatus,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
