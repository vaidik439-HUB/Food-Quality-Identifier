package com.foodquality.identifier.ui.screens

import android.content.Intent
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiSectionHeader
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
    var scanModeIndex by remember { mutableIntStateOf(0) } // 0 = Photo AI, 1 = Barcode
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
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        FqiSectionHeader(
            eyebrow = "Visual & Label Inspection",
            title = "Food Quality Scanner",
            subtitle = "Capture food surface freshness or look up packaged GS1/EAN barcodes.",
        )

        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            SegmentedButton(
                selected = scanModeIndex == 0,
                onClick = { scanModeIndex = 0 },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                label = { Text("Photo AI Screening") },
            )
            SegmentedButton(
                selected = scanModeIndex == 1,
                onClick = { scanModeIndex = 1 },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                label = { Text("Barcode Lookup") },
            )
        }

        if (scanModeIndex == 0) {
            FqiCard {
                Text(
                    text = "1. Food Category Context",
                    style = MaterialTheme.typography.titleSmall,
                )
                Spacer(modifier = Modifier.height(6.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CATEGORIES.forEach { cat ->
                        FilterChip(
                            selected = uiState.selectedCategoryHint == cat,
                            onClick = { viewModel.setCategoryHint(cat) },
                            label = { Text(cat) },
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "2. Storage Temperature",
                    style = MaterialTheme.typography.titleSmall,
                )
                Spacer(modifier = Modifier.height(6.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    STORAGES.forEach { st ->
                        FilterChip(
                            selected = uiState.selectedStorage == st,
                            onClick = { viewModel.setStorageCondition(st) },
                            label = { Text(st) },
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Button(
                        onClick = { cameraLauncher.launch(null) },
                        enabled = !uiState.scanning,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Camera Photo")
                    }
                    OutlinedButton(
                        onClick = { galleryLauncher.launch("image/*") },
                        enabled = !uiState.scanning,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Pick Image")
                    }
                }
            }
        } else {
            FqiCard {
                Text(
                    text = "Packaged Food Barcode Lookup",
                    style = MaterialTheme.typography.titleSmall,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Queries public product catalogs plus preliminary 14-digit FSSAI syntax validation.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedTextField(
                    value = barcodeInput,
                    onValueChange = { barcodeInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Enter EAN-13 / UPC-A / GS1 Barcode") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = { viewModel.lookupBarcode(barcodeInput) },
                    enabled = !uiState.scanning && barcodeInput.length >= 8,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Lookup Product & Nutrition")
                }
            }
        }

        if (uiState.scanning) {
            FqiCard(subtle = true) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CircularProgressIndicator(strokeWidth = 2.5.dp)
                    Text(
                        text = if (scanModeIndex == 0) {
                            "Running Cloud AI surface inspection..."
                        } else {
                            "Querying public barcode registry..."
                        },
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }

        if (!uiState.scanError.isNullOrBlank()) {
            FqiCard(subtle = true) {
                Text(
                    text = uiState.scanError,
                    color = CrimsonDanger,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }

        uiState.lastDiagnostic?.let { diag ->
            val verdictColor = when {
                diag.freshnessScore >= 75 -> MaterialTheme.colorScheme.primary
                diag.freshnessScore >= 45 -> AmberWarning
                else -> CrimsonDanger
            }
            FqiCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = diag.category.uppercase(),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Text(
                            text = diag.itemName,
                            style = MaterialTheme.typography.titleLarge,
                        )
                        Text(
                            text = diag.verdict,
                            color = verdictColor,
                            style = MaterialTheme.typography.titleSmall,
                        )
                    }
                    Text(
                        text = "${diag.freshnessScore}/100",
                        style = MaterialTheme.typography.headlineMedium,
                        color = verdictColor,
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxHeight()
                            .fillMaxWidth((diag.freshnessScore.coerceIn(0, 100) / 100f))
                            .background(verdictColor),
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text("Storage Guidance: ${diag.storageRecommendation}", style = MaterialTheme.typography.bodyMedium)
                Text(
                    text = "Estimated Shelf Life: ${diag.shelfLifeEstimate}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Spacer(modifier = Modifier.height(12.dp))
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                Spacer(modifier = Modifier.height(12.dp))

                Text(
                    text = "Observable Surface Cues vs. Requires Lab Testing",
                    style = MaterialTheme.typography.titleSmall,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Observed visually: Surface texture ${diag.surfaceTextureScore}/100, browning ${diag.browningIndexScore}/100, moisture ${diag.moistureLevelScore}/100. ${diag.surfaceTextureNote}",
                    style = MaterialTheme.typography.bodySmall,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Requires laboratory testing: ${diag.visualDisclaimer ?: "Chemical residues, artificial ripening agents (CaC2), and microbial pathogens cannot be confirmed from an image alone."}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Spacer(modifier = Modifier.height(14.dp))
                Button(
                    onClick = {
                        viewModel.saveLastDiagnosticToPantry()
                        onSavedToPantry()
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Save Inspection to Pantry")
                }
            }
        }

        uiState.lastBarcodeProduct?.let { prod ->
            FqiCard {
                Text(
                    text = "BARCODE #${prod.barcode}",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(prod.productName, style = MaterialTheme.typography.titleLarge)
                if (prod.brand.isNotBlank()) {
                    Text(
                        text = "Brand: ${prod.brand}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (prod.ingredientsText.isNotBlank()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("Ingredients", style = MaterialTheme.typography.titleSmall)
                    Text(prod.ingredientsText, style = MaterialTheme.typography.bodySmall)
                }
                prod.fssaiInfo?.takeIf { it.licenseNumber.isNotBlank() }?.let { fssai ->
                    Spacer(modifier = Modifier.height(10.dp))
                    FqiCard(subtle = true, padding = 12.dp) {
                        Text(
                            text = "FSSAI Preliminary Format: ${fssai.licenseNumber} (${if (fssai.isValidFormat) "14-digit format valid" else "check format"})",
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Format syntax check only — confirm live registration on the official FoSCoS portal.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedButton(
                            onClick = {
                                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(fssai.foscosVerifyUrl))
                                context.startActivity(intent)
                            },
                            shape = RoundedCornerShape(8.dp),
                        ) {
                            Text("Verify on FoSCoS Portal")
                        }
                    }
                }
            }
        }
    }
}
