package com.foodquality.identifier.ui.screens

import android.graphics.ImageDecoder
import android.os.Build
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.EmeraldPrimary
import com.foodquality.identifier.ui.viewmodel.AppUiState
import com.foodquality.identifier.ui.viewmodel.MainViewModel

private val CATEGORIES = listOf("Auto-Detect", "Produce", "Dairy & Eggs", "Bakery", "Packaged Food")
private val STORAGES = listOf("Refrigerated (4°C)", "Ambient (22°C)", "Frozen (-18°C)")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ScannerScreen(
    uiState: AppUiState,
    viewModel: MainViewModel,
    onSavedToPantry: () -> Unit,
) {
    val context = LocalContext.current
    var barcodeInput by remember { mutableStateOf("") }

    val cameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview(),
    ) { bitmap ->
        if (bitmap != null) {
            viewModel.analyzeBitmap(bitmap)
        }
    }

    val galleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent(),
    ) { uri ->
        if (uri != null) {
            runCatching {
                @Suppress("DEPRECATION")
                val bitmap = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri))
                } else {
                    MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
                }
                viewModel.analyzeBitmap(bitmap)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(
            text = "Food Photo & Barcode Scanner",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("1. Food Category Context", fontWeight = FontWeight.SemiBold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CATEGORIES.forEach { cat ->
                        FilterChip(
                            selected = uiState.selectedCategoryHint == cat,
                            onClick = { viewModel.setCategoryHint(cat) },
                            label = { Text(cat) },
                        )
                    }
                }

                Text("2. Storage Temperature", fontWeight = FontWeight.SemiBold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    STORAGES.forEach { st ->
                        FilterChip(
                            selected = uiState.selectedStorage == st,
                            onClick = { viewModel.setStorageCondition(st) },
                            label = { Text(st) },
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Button(
                        onClick = { cameraLauncher.launch(null) },
                        enabled = !uiState.scanning,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Camera Photo")
                    }
                    OutlinedButton(
                        onClick = { galleryLauncher.launch("image/*") },
                        enabled = !uiState.scanning,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Pick Image")
                    }
                }
            }
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("Packaged Food Barcode Lookup", fontWeight = FontWeight.SemiBold)
                OutlinedTextField(
                    value = barcodeInput,
                    onValueChange = { barcodeInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Enter EAN-13 / UPC-A / GS1 Barcode") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Button(
                    onClick = { viewModel.lookupBarcode(barcodeInput) },
                    enabled = !uiState.scanning && barcodeInput.length >= 8,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Lookup Product & Nutrition")
                }
            }
        }

        if (uiState.scanning) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
            ) {
                CircularProgressIndicator()
            }
        }

        if (!uiState.scanError.isNullOrBlank()) {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = uiState.scanError,
                    color = CrimsonDanger,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(14.dp),
                )
            }
        }

        uiState.lastDiagnostic?.let { diag ->
            val verdictColor = when {
                diag.freshnessScore >= 75 -> EmeraldPrimary
                diag.freshnessScore >= 45 -> AmberWarning
                else -> CrimsonDanger
            }
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(diag.itemName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text("${diag.category} • ${diag.verdict}", color = verdictColor, fontWeight = FontWeight.SemiBold)
                        }
                        Text(
                            text = "${diag.freshnessScore}/100",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                            color = verdictColor,
                        )
                    }

                    Text("Storage Guidance: ${diag.storageRecommendation}", style = MaterialTheme.typography.bodyMedium)
                    Text("Estimated Shelf Life: ${diag.shelfLifeEstimate}", style = MaterialTheme.typography.bodySmall)

                    HorizontalDivider()

                    Text(
                        text = "Observable Surface Cues vs. Requires Lab Testing",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Observed visually: Surface texture ${diag.surfaceTextureScore}/100, browning ${diag.browningIndexScore}/100, moisture ${diag.moistureLevelScore}/100. ${diag.surfaceTextureNote}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Text(
                        text = "Requires laboratory testing: ${diag.visualDisclaimer ?: "Chemical residues, artificial ripening agents (CaC2), and microbial pathogens cannot be confirmed from an image alone."}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )

                    Button(
                        onClick = {
                            viewModel.saveLastDiagnosticToPantry()
                            onSavedToPantry()
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Save Inspection to Pantry")
                    }
                }
            }
        }

        uiState.lastBarcodeProduct?.let { prod ->
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(prod.productName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    if (prod.brand.isNotBlank()) {
                        Text("Brand: ${prod.brand}", style = MaterialTheme.typography.bodyMedium)
                    }
                    Text("Barcode: ${prod.barcode}", style = MaterialTheme.typography.labelLarge)
                    if (prod.ingredientsText.isNotBlank()) {
                        Text("Ingredients: ${prod.ingredientsText}", style = MaterialTheme.typography.bodySmall)
                    }
                    prod.fssaiInfo?.takeIf { it.licenseNumber.isNotBlank() }?.let { fssai ->
                        Text(
                            text = "FSSAI Preliminary Format: ${fssai.licenseNumber} (${if (fssai.isValidFormat) "14-digit format valid" else "check format"}) — Verify official licence at foscos.fssai.gov.in",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                }
            }
        }
    }
}
