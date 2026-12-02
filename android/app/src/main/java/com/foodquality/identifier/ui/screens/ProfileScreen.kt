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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiMetricTile
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel

@Composable
fun ProfileScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
    onNavigateToSettings: () -> Unit,
    onNavigateToAdmin: () -> Unit,
    onNavigateToPantry: () -> Unit,
    onNavigateToHistory: () -> Unit,
    onOpenAuth: () -> Unit,
) {
    val user = uiState.user
    val displayNameInit = user?.displayName?.takeIf { it.isNotBlank() } ?: ""
    var editingName by remember(displayNameInit) { mutableStateOf(displayNameInit) }

    val initials = remember(user?.displayName, user?.email) {
        val raw = user?.displayName?.takeIf { it.isNotBlank() } ?: user?.email ?: "G"
        raw.trim().take(2).uppercase()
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
                eyebrow = "Account Identity",
                title = "Profile",
                subtitle = "Manage your verified Firebase identity, pantry sync status, and workspace stats.",
            )
        }

        item {
            FqiCard(padding = 18.dp) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .background(MaterialTheme.colorScheme.primary, RoundedCornerShape(12.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = initials,
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onPrimary,
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = user?.displayName?.takeIf { it.isNotBlank() }
                                ?: user?.email
                                ?: "Guest Workspace",
                            style = MaterialTheme.typography.titleLarge,
                        )
                        Text(
                            text = user?.email ?: "Offline local session",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = when {
                                uiState.isAdminUser -> "VERIFIED ADMIN ACCOUNT"
                                uiState.isVerifiedAccount -> "VERIFIED EMAIL ACCOUNT"
                                user != null -> "EMAIL VERIFICATION PENDING"
                                else -> "LOCAL GUEST SESSION"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                }

                if (user != null) {
                    Spacer(modifier = Modifier.height(14.dp))
                    OutlinedTextField(
                        value = editingName,
                        onValueChange = { editingName = it },
                        label = { Text("Display Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    if (!uiState.profileNotice.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = uiState.profileNotice,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Button(
                        onClick = { viewModel.updateDisplayName(editingName) },
                        enabled = !uiState.authLoading && editingName.isNotBlank(),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Update Display Name")
                    }
                } else {
                    Spacer(modifier = Modifier.height(12.dp))
                    Button(
                        onClick = onOpenAuth,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Sign In or Create Account")
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                FqiMetricTile(
                    label = "Pantry Records",
                    value = uiState.pantryItems.size.toString(),
                    modifier = Modifier.weight(1f),
                    onClick = onNavigateToPantry,
                )
                FqiMetricTile(
                    label = "Scan Archive",
                    value = uiState.scanHistory.size.toString(),
                    modifier = Modifier.weight(1f),
                    onClick = onNavigateToHistory,
                )
            }
        }

        item {
            FqiCard {
                Text(
                    text = "Workspace Controls",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onNavigateToSettings,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Open Preferences & Settings")
                }
                if (uiState.isAdminUser) {
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = onNavigateToAdmin,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Open Admin Telemetry Console")
                    }
                }
                if (user != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = { viewModel.signOut() },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Sign Out", color = CrimsonDanger)
                    }
                }
            }
        }
    }
}
