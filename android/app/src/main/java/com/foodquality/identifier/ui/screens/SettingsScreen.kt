package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel

private val TIMEZONES = listOf(
    "Asia/Kolkata",
    "UTC",
    "America/New_York",
    "America/Los_Angeles",
    "Europe/London",
    "Asia/Tokyo",
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
    onNavigateToProfile: () -> Unit,
) {
    val prefs = uiState.preferences

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            FqiSectionHeader(
                eyebrow = "App Configuration",
                title = "Settings & Preferences",
                subtitle = "Configure appearance theme, regional expiry timezone, and local reminder scope.",
            )
        }

        item {
            FqiCard {
                Text(
                    text = "APPEARANCE",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Botanical Precision Theme",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("system" to "System", "light" to "Light", "dark" to "Dark").forEach { (key, label) ->
                        FilterChip(
                            selected = prefs.themeMode == key,
                            onClick = { viewModel.setThemeMode(key) },
                            label = { Text(label) },
                        )
                    }
                }
            }
        }

        item {
            FqiCard {
                Text(
                    text = "EXPIRY & TIMEZONE",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Active Countdown Timezone",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "All Pantry 'days remaining' indicators resolve midnight boundaries using ${prefs.timezone}.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(modifier = Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TIMEZONES.forEach { tz ->
                        FilterChip(
                            selected = prefs.timezone == tz,
                            onClick = { viewModel.setTimezone(tz) },
                            label = { Text(tz) },
                        )
                    }
                }
            }
        }

        item {
            FqiCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    androidx.compose.foundation.layout.Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "In-App Expiry Alerts",
                            style = MaterialTheme.typography.titleMedium,
                        )
                        Text(
                            text = "Surface <=3 day alerts inside Home & Pantry screens while the app is open.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Switch(
                        checked = prefs.remindersEnabled,
                        onCheckedChange = { viewModel.setRemindersEnabled(it) },
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Scope notice: Background push notifications and scheduled email digests are planned future features and are not dispatched when the app is closed.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item {
            FqiCard(subtle = true) {
                Text(
                    text = "Account & Cloud Sync",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Manage display name, verification state, and sign-out inside your Profile screen.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onNavigateToProfile,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Go to Profile")
                }
            }
        }
    }
}
