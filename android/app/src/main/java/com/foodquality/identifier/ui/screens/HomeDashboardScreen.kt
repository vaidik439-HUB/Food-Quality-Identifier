package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiMetricTile
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState

@Composable
fun HomeDashboardScreen(
    uiState: AppUiState,
    onNavigateToScanner: () -> Unit,
    onNavigateToIngredients: () -> Unit,
    onNavigateToResearch: () -> Unit,
    onNavigateToPantry: () -> Unit,
    onNavigateToAnalytics: () -> Unit,
    onNavigateToHistory: () -> Unit,
    onOpenAuth: () -> Unit,
) {
    val activeItems = uiState.pantryItems.filter { it.status == "active" }
    val timezone = uiState.preferences.timezone
    val urgentItems = activeItems.filter { item ->
        val days = PantryRepository.computeDaysRemaining(item.expiryDate, timezone)
        days != null && days <= 3L
    }
    val avgFreshness = if (activeItems.isNotEmpty()) {
        (activeItems.sumOf { it.freshnessScore } / activeItems.size)
    } else {
        null
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            FqiCard(padding = 18.dp) {
                Text(
                    text = "BOTANICAL PRECISION INTELLIGENCE",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = if (uiState.isVerifiedAccount) {
                        "Welcome back, ${uiState.user?.displayName?.takeIf { it.isNotBlank() } ?: uiState.user?.email ?: "Analyst"}"
                    } else {
                        "Food Quality Identifier"
                    },
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Screen produce freshness visually, inspect packaged barcodes and INS additives, and manage household shelf life in one workspace.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Button(
                        onClick = onNavigateToScanner,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Inspect Food")
                    }
                    OutlinedButton(
                        onClick = onNavigateToIngredients,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Ingredient Lab")
                    }
                }
            }
        }

        if (!uiState.isVerifiedAccount) {
            item {
                FqiCard(subtle = true, padding = 14.dp) {
                    Text(
                        text = "Local Offline Session",
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Barcode lookups, Ingredient Lab, and local pantry caching work offline. Sign in with a verified email to unlock Cloud AI photo screening and cross-device Firestore sync.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedButton(onClick = onOpenAuth, shape = RoundedCornerShape(10.dp)) {
                        Text("Sign In / Verify Email")
                    }
                }
            }
        }

        item {
            FqiSectionHeader(
                eyebrow = "Kitchen Telemetry",
                title = "Live Inventory Summary",
            )
            Spacer(modifier = Modifier.height(10.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    FqiMetricTile(
                        label = "Active Pantry",
                        value = activeItems.size.toString(),
                        caption = "tracked items",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToPantry,
                    )
                    FqiMetricTile(
                        label = "Expiring <=3d",
                        value = urgentItems.size.toString(),
                        caption = "priority queue",
                        accentColor = if (urgentItems.isNotEmpty()) AmberWarning else MaterialTheme.colorScheme.primary,
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToPantry,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    FqiMetricTile(
                        label = "Mean Freshness",
                        value = avgFreshness?.let { "$it%" } ?: "--",
                        caption = "active stock",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToAnalytics,
                    )
                    FqiMetricTile(
                        label = "Logged Scans",
                        value = uiState.scanHistory.size.toString(),
                        caption = "photo & barcode",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToHistory,
                    )
                }
            }
        }

        item {
            FqiSectionHeader(
                eyebrow = "Workspace Modules",
                title = "Scientific & Kitchen Tools",
            )
            Spacer(modifier = Modifier.height(10.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    ModuleCard(
                        eyebrow = "ANALYTICS",
                        title = "Shelf-Life Insights",
                        description = "Category breakdown & trends.",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToAnalytics,
                    )
                    ModuleCard(
                        eyebrow = "RESEARCH",
                        title = "Safety Dossiers",
                        description = "Visual AI vs. lab limits.",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToResearch,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    ModuleCard(
                        eyebrow = "INVENTORY",
                        title = "Smart Pantry",
                        description = "Zones & timezone alerts.",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToPantry,
                    )
                    ModuleCard(
                        eyebrow = "ARCHIVE",
                        title = "Scan History",
                        description = "Inspect past analyses.",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToHistory,
                    )
                }
            }
        }

        if (urgentItems.isNotEmpty()) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    FqiSectionHeader(
                        eyebrow = "Priority Queue",
                        title = "Expiring Within 3 Days",
                    )
                    TextButton(onClick = onNavigateToPantry) {
                        Text("Open Pantry")
                    }
                }
            }
            items(urgentItems.take(5), key = { it.id }) { item ->
                val days = PantryRepository.computeDaysRemaining(item.expiryDate, timezone)
                FqiCard(padding = 14.dp, onClick = onNavigateToPantry) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = item.itemName,
                                style = MaterialTheme.typography.titleMedium,
                            )
                            Text(
                                text = "${item.category} • ${item.storageZone}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Box(
                            modifier = Modifier
                                .background(
                                    MaterialTheme.colorScheme.surfaceVariant,
                                    RoundedCornerShape(6.dp),
                                )
                                .padding(horizontal = 10.dp, vertical = 5.dp),
                        ) {
                            Text(
                                text = when {
                                    days == null -> item.expiryDate
                                    days < 0 -> "Expired ${-days}d ago"
                                    days == 0L -> "Today"
                                    else -> "In ${days}d"
                                },
                                style = MaterialTheme.typography.labelMedium,
                                color = if (days != null && days <= 0L) CrimsonDanger else AmberWarning,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }
        }

        item {
            FqiCard(subtle = true, padding = 14.dp) {
                Text(
                    text = "SCIENTIFIC BOUNDARY",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(6.dp))
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Camera screening evaluates visible surface quality only. Pathogen testing, pesticide MRL, calcium carbide residue, and official FSSAI licence verification require accredited laboratory testing and official portals.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun ModuleCard(
    eyebrow: String,
    title: String,
    description: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    FqiCard(modifier = modifier, padding = 14.dp, onClick = onClick) {
        Text(
            text = eyebrow,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = description,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
