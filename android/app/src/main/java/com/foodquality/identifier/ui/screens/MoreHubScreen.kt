package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState

@Composable
fun MoreHubScreen(
    uiState: AppUiState,
    onNavigate: (String) -> Unit,
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            FqiSectionHeader(
                eyebrow = "Workspace Directory",
                title = "More Tools & Account",
                subtitle = "Access analytics, scan archives, research dossiers, profile, and preferences.",
            )
        }

        item {
            HubRowCard(
                eyebrow = "INTELLIGENCE",
                title = "Analytics & Insights",
                description = "Scan trends, category distribution, and shelf-life risk summary.",
                onClick = { onNavigate("analytics") },
            )
        }

        item {
            HubRowCard(
                eyebrow = "KNOWLEDGE BASE",
                title = "Food Safety Research Centre",
                description = "Artificial ripening, 4°C cold-chain boundaries, and FoSCoS verification.",
                onClick = { onNavigate("research") },
            )
        }

        item {
            HubRowCard(
                eyebrow = "ARCHIVE",
                title = "Scan History",
                description = "Inspect all past photo inspections and barcode lookups (${uiState.scanHistory.size}).",
                onClick = { onNavigate("history") },
            )
        }

        item {
            HubRowCard(
                eyebrow = "IDENTITY",
                title = "Profile",
                description = uiState.user?.email ?: "Manage account verification and display name.",
                onClick = { onNavigate("profile") },
            )
        }

        item {
            HubRowCard(
                eyebrow = "CONFIGURATION",
                title = "Settings & Timezone",
                description = "Theme (${uiState.preferences.themeMode}) and countdown zone (${uiState.preferences.timezone}).",
                onClick = { onNavigate("settings") },
            )
        }

        if (uiState.isAdminUser) {
            item {
                HubRowCard(
                    eyebrow = "ADMINISTRATION",
                    title = "Admin Telemetry Console",
                    description = "Server health, Gemini API counters, and security audit log.",
                    onClick = { onNavigate("admin") },
                )
            }
        }
    }
}

@Composable
private fun HubRowCard(
    eyebrow: String,
    title: String,
    description: String,
    onClick: () -> Unit,
) {
    FqiCard(padding = 16.dp, onClick = onClick) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = eyebrow,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(3.dp))
                Text(text = title, style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Text(
                text = "->",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary,
            )
        }
    }
}
