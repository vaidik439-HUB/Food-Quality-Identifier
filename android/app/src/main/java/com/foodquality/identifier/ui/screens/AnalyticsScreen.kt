package com.foodquality.identifier.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.foodquality.identifier.data.local.PantryRepository
import com.foodquality.identifier.ui.theme.AmberWarning
import com.foodquality.identifier.ui.theme.CrimsonDanger
import com.foodquality.identifier.ui.theme.FqiCard
import com.foodquality.identifier.ui.theme.FqiMetricTile
import com.foodquality.identifier.ui.theme.FqiSectionHeader
import com.foodquality.identifier.ui.viewmodel.AppUiState
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

private enum class RangeFilter(val label: String, val days: Long?) {
    SEVEN_DAYS("7d", 7L),
    THIRTY_DAYS("30d", 30L),
    ALL("All Time", null),
}

@Composable
fun AnalyticsScreen(uiState: AppUiState) {
    var range by remember { mutableStateOf(RangeFilter.THIRTY_DAYS) }
    val cutoff = remember(range) {
        range.days?.let { Instant.now().minusSeconds(it * 86_400L) }
    }

    val filteredHistory = remember(uiState.scanHistory, cutoff) {
        if (cutoff == null) {
            uiState.scanHistory
        } else {
            uiState.scanHistory.filter { entry ->
                runCatching { Instant.parse(entry.scannedAt) >= cutoff }.getOrDefault(true)
            }
        }
    }

    val filteredPantry = remember(uiState.pantryItems, cutoff) {
        if (cutoff == null) {
            uiState.pantryItems
        } else {
            uiState.pantryItems.filter { item ->
                if (item.scannedAt.isBlank()) true
                else runCatching { Instant.parse(item.scannedAt) >= cutoff }.getOrDefault(true)
            }
        }
    }

    val activeCount = filteredPantry.count { it.status == "active" }
    val consumedCount = filteredPantry.count { it.status == "consumed" }
    val compostedCount = filteredPantry.count { it.status == "composted" }
    val avgFreshness = if (filteredPantry.isNotEmpty()) {
        filteredPantry.sumOf { it.freshnessScore } / filteredPantry.size
    } else {
        null
    }

    val categoryCounts = remember(filteredPantry) {
        filteredPantry
            .groupBy { it.category.ifBlank { "Uncategorized" } }
            .mapValues { it.value.size }
            .entries
            .sortedByDescending { it.value }
            .take(6)
    }

    val timelineCounts = remember(filteredHistory, range) {
        val daysToPlot = (range.days ?: 14L).coerceAtMost(14L).toInt()
        val today = LocalDate.now(ZoneOffset.UTC)
        val dates = (0 until daysToPlot).map { offset ->
            today.minusDays((daysToPlot - 1 - offset).toLong())
        }
        dates.map { day ->
            val dayPrefix = day.toString()
            val count = filteredHistory.count { it.scannedAt.startsWith(dayPrefix) }
            dayPrefix.substring(5) to count
        }
    }

    val primaryColor = MaterialTheme.colorScheme.primary
    val subtleColor = MaterialTheme.colorScheme.surfaceVariant
    val borderColor = MaterialTheme.colorScheme.outline

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            FqiSectionHeader(
                eyebrow = "Telemetry & Kitchen Insights",
                title = "Food Intelligence Analytics",
                subtitle = "Real-time metrics computed strictly from your logged pantry items and scan archive.",
            )
            Spacer(modifier = Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RangeFilter.entries.forEach { option ->
                    FilterChip(
                        selected = range == option,
                        onClick = { range = option },
                        label = { Text(option.label) },
                    )
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    FqiMetricTile(
                        label = "Scans Logged",
                        value = filteredHistory.size.toString(),
                        caption = range.label,
                        modifier = Modifier.weight(1f),
                    )
                    FqiMetricTile(
                        label = "Mean Freshness",
                        value = avgFreshness?.let { "$it%" } ?: "--",
                        caption = "${filteredPantry.size} pantry items",
                        modifier = Modifier.weight(1f),
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    FqiMetricTile(
                        label = "Consumed",
                        value = consumedCount.toString(),
                        caption = "rescued items",
                        modifier = Modifier.weight(1f),
                    )
                    FqiMetricTile(
                        label = "Composted",
                        value = compostedCount.toString(),
                        caption = "$activeCount active",
                        accentColor = if (compostedCount > 0) AmberWarning else primaryColor,
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }

        item {
            FqiCard {
                Text(
                    text = "SCAN ACTIVITY OVER TIME",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Daily Photo & Barcode Screenings",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(12.dp))
                if (filteredHistory.isEmpty()) {
                    Text(
                        text = "No scan events recorded in this date window yet. Scan produce or packaged barcodes to populate trend activity.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    val maxCount = (timelineCounts.maxOfOrNull { it.second } ?: 1).coerceAtLeast(1)
                    Canvas(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(140.dp),
                    ) {
                        val stepX = if (timelineCounts.size > 1) size.width / (timelineCounts.size - 1) else size.width
                        val bottomY = size.height - 12f
                        val usableH = (bottomY - 12f).coerceAtLeast(20f)

                        drawLine(
                            color = borderColor,
                            start = Offset(0f, bottomY),
                            end = Offset(size.width, bottomY),
                            strokeWidth = 2f,
                        )

                        val path = Path()
                        timelineCounts.forEachIndexed { idx, (_, value) ->
                            val x = idx * stepX
                            val y = bottomY - (value.toFloat() / maxCount) * usableH
                            if (idx == 0) path.moveTo(x, y) else path.lineTo(x, y)
                        }
                        drawPath(
                            path = path,
                            color = primaryColor,
                            style = Stroke(width = 5f, cap = StrokeCap.Round),
                        )
                        timelineCounts.forEachIndexed { idx, (_, value) ->
                            val x = idx * stepX
                            val y = bottomY - (value.toFloat() / maxCount) * usableH
                            drawCircle(color = primaryColor, radius = 6f, center = Offset(x, y))
                        }
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = timelineCounts.firstOrNull()?.first ?: "",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = "Peak: $maxCount / day",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = timelineCounts.lastOrNull()?.first ?: "",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }

        item {
            FqiCard {
                Text(
                    text = "CATEGORY DISTRIBUTION",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Pantry Composition",
                    style = MaterialTheme.typography.titleMedium,
                )
                Spacer(modifier = Modifier.height(12.dp))
                if (categoryCounts.isEmpty()) {
                    Text(
                        text = "No pantry items available in this range.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    val maxCat = categoryCounts.maxOf { it.second }.coerceAtLeast(1)
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        categoryCounts.forEach { (cat, count) ->
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(cat, style = MaterialTheme.typography.bodySmall)
                                    Text(
                                        text = count.toString(),
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.primary,
                                    )
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(8.dp)
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(subtleColor),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth(count.toFloat() / maxCat)
                                            .background(primaryColor),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            val urgent = uiState.pantryItems.filter { item ->
                item.status == "active" && (PantryRepository.computeDaysRemaining(item.expiryDate, uiState.preferences.timezone) ?: 99L) <= 3L
            }
            FqiCard(subtle = true) {
                Text(
                    text = "EXPIRY RISK SUMMARY",
                    style = MaterialTheme.typography.labelMedium,
                    color = if (urgent.isNotEmpty()) CrimsonDanger else primaryColor,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = if (urgent.isEmpty()) {
                        "No active items expiring within the next 3 days."
                    } else {
                        "${urgent.size} active item(s) require consumption or freezing within 3 days."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
    }
}
