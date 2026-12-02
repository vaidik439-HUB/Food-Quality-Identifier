package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.EmeraldPrimary
import com.foodquality.identifier.ui.viewmodel.AppUiState

@Composable
fun HomeDashboardScreen(
    uiState: AppUiState,
    onNavigateToScanner: () -> Unit,
    onNavigateToIngredients: () -> Unit,
    onNavigateToResearch: () -> Unit,
    onNavigateToPantry: () -> Unit,
    onOpenAuth: () -> Unit,
) {
    val activeItems = uiState.pantryItems.filter { it.status == "active" }
    val urgentItems = activeItems.filter { item ->
        val days = PantryRepository.computeDaysRemaining(item.expiryDate)
        days != null && days <= 3L
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = "FOOD INTELLIGENCE WORKSPACE",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = if (uiState.user != null && uiState.user.isEmailVerified) {
                        "Welcome back, ${uiState.user.displayName?.takeIf { it.isNotBlank() } ?: uiState.user.email ?: "Analyst"}"
                    } else {
                        "Scientific Food Screening"
                    },
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        if (uiState.user == null || !uiState.user.isEmailVerified) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Text(
                            text = "Guest / Offline Mode Active",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Text(
                            text = "Public barcode lookup, Ingredient Lab, and local Pantry storage work offline. Sign in with a verified email to unlock Cloud AI scanning and Firestore sync.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        OutlinedButton(onClick = onOpenAuth) {
                            Text("Sign In / Verify Account")
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                MetricTile(
                    label = "Active Pantry",
                    value = activeItems.size.toString(),
                    modifier = Modifier.weight(1f),
                )
                MetricTile(
                    label = "Expiring <=3d",
                    value = urgentItems.size.toString(),
                    accentWarning = urgentItems.isNotEmpty(),
                    modifier = Modifier.weight(1f),
                )
                MetricTile(
                    label = "Recent Scans",
                    value = uiState.scanHistory.size.toString(),
                    modifier = Modifier.weight(1f),
                )
            }
        }

        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(
                        text = "Quick Workflows",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Button(
                        onClick = onNavigateToScanner,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Inspect Food Photo or Lookup Barcode")
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        OutlinedButton(
                            onClick = onNavigateToIngredients,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Ingredient Lab")
                        }
                        OutlinedButton(
                            onClick = onNavigateToResearch,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Research Notes")
                        }
                    }
                }
            }
        }

        if (urgentItems.isNotEmpty()) {
            item {
                Text(
                    text = "Urgent Shelf-Life Alerts",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                )
            }
            items(urgentItems.take(5), key = { it.id }) { item ->
                val days = PantryRepository.computeDaysRemaining(item.expiryDate)
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onNavigateToPantry() },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.itemName, fontWeight = FontWeight.SemiBold)
                            Text(
                                text = "${item.category} • ${item.storageZone}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Text(
                            text = when {
                                days == null -> item.expiryDate
                                days < 0 -> "Expired ${-days}d ago"
                                days == 0L -> "Expires today"
                                else -> "In ${days}d"
                            },
                            color = if (days != null && days <= 0L) CrimsonDanger else AmberWarning,
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.labelLarge,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MetricTile(
    label: String,
    value: String,
    accentWarning: Boolean = false,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = value,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = if (accentWarning) AmberWarning else EmeraldPrimary,
            )
        }
    }
}
