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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiMetricTile
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel

@Composable
fun AdminScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
) {
    LaunchedEffect(uiState.isAdminUser) {
        if (uiState.isAdminUser) {
            viewModel.loadAdminMonitoring()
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
                eyebrow = "Protected Operations",
                title = "Admin Telemetry Console",
                subtitle = "Live server health, Gemini quota counters, and recent security events.",
            )
        }

        if (!uiState.isAdminUser) {
            item {
                FqiCard(subtle = true) {
                    Text(
                        text = "Access Restricted",
                        style = MaterialTheme.typography.titleMedium,
                        color = CrimsonDanger,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "This console requires an email-verified administrator session authorized on the backend.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            return@LazyColumn
        }

        item {
            Button(
                onClick = { viewModel.loadAdminMonitoring() },
                enabled = !uiState.adminLoading,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(10.dp),
            ) {
                Text(if (uiState.adminLoading) "Refreshing Telemetry..." else "Refresh Server Diagnostics")
            }
        }

        if (uiState.adminLoading) {
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                    CircularProgressIndicator()
                }
            }
        }

        if (!uiState.adminError.isNullOrBlank()) {
            item {
                FqiCard(subtle = true) {
                    Text(
                        text = uiState.adminError,
                        color = CrimsonDanger,
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }

        uiState.adminHealth?.let { health ->
            item {
                FqiCard {
                    Text(
                        text = "SERVER HEALTH",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("Runtime: ${health.runtime}", style = MaterialTheme.typography.bodyMedium)
                    Text(
                        text = "Gemini API Configured: ${if (health.aiConfigured) "Yes" else "No"}",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                    Text(
                        text = "Default Timezone: ${health.defaultTimezone} • Cron: ${health.cronSchedule}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        uiState.adminTelemetry?.let { tel ->
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        FqiMetricTile(
                            label = "AI Requests",
                            value = tel.aiRequests.toString(),
                            caption = "${tel.successCount} succeeded",
                            modifier = Modifier.weight(1f),
                        )
                        FqiMetricTile(
                            label = "Avg Latency",
                            value = "${tel.avgLatencyMs.toInt()} ms",
                            caption = "max ${tel.maxLatencyMs.toInt()} ms",
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        FqiMetricTile(
                            label = "Quota Blocked",
                            value = tel.quotaExhaustedCount.toString(),
                            caption = "rate blocked: ${tel.rateLimitBlockedCount}",
                            modifier = Modifier.weight(1f),
                        )
                        FqiMetricTile(
                            label = "Auth Failures",
                            value = tel.authFailureCount.toString(),
                            caption = "uploads rejected: ${tel.uploadRejectedCount}",
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }
        }

        if (uiState.adminSecurityEvents.isNotEmpty()) {
            item {
                Text(
                    text = "RECENT SECURITY EVENTS (${uiState.adminSecurityEvents.size})",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            items(uiState.adminSecurityEvents.take(15), key = { it.id }) { ev ->
                FqiCard(padding = 12.dp) {
                    Text(
                        text = "${ev.category.uppercase()} • ${ev.endpoint}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(ev.detail, style = MaterialTheme.typography.bodySmall)
                    Text(
                        text = ev.ts,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}
