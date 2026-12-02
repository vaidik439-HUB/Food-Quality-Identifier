package com.foodquality.identifier.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Botanical Precision Color System (Cross-Platform Parity: Web, Android, iOS)
val BotanicalCanvasLight = Color(0xFFFAF8F4)
val BotanicalSurfaceLight = Color(0xFFFFFFFF)
val BotanicalSubtleLight = Color(0xFFEEF3EE)
val ForestPrimaryLight = Color(0xFF12382A)
val SageSecondaryLight = Color(0xFF15803D)
val BotanicalInkLight = Color(0xFF1B1E1C)
val BotanicalMutedLight = Color(0xFF565E59)
val BotanicalBorderLight = Color(0xFFE3E6DF)

val BotanicalCanvasDark = Color(0xFF0B110E)
val BotanicalSurfaceDark = Color(0xFF121B16)
val BotanicalSubtleDark = Color(0xFF1A2620)
val EmeraldPrimaryDark = Color(0xFF34D399)
val SageSecondaryDark = Color(0xFF6EE7B7)
val BotanicalInkDark = Color(0xFFF2F5F2)
val BotanicalMutedDark = Color(0xFF9CAE9E)
val BotanicalBorderDark = Color(0xFF26352D)

// Semantic Status Tokens
val EmeraldPrimary = Color(0xFF12382A)
val AmberWarning = Color(0xFFB45309)
val AmberWarningDark = Color(0xFFFBBF24)
val CrimsonDanger = Color(0xFFB91C1C)
val CrimsonDangerDark = Color(0xFFF87171)

private val LightColors = lightColorScheme(
    primary = ForestPrimaryLight,
    onPrimary = Color.White,
    primaryContainer = BotanicalSubtleLight,
    onPrimaryContainer = ForestPrimaryLight,
    secondary = SageSecondaryLight,
    onSecondary = Color.White,
    background = BotanicalCanvasLight,
    onBackground = BotanicalInkLight,
    surface = BotanicalSurfaceLight,
    onSurface = BotanicalInkLight,
    surfaceVariant = BotanicalSubtleLight,
    onSurfaceVariant = BotanicalMutedLight,
    outline = BotanicalBorderLight,
    outlineVariant = BotanicalBorderLight,
    error = CrimsonDanger,
    onError = Color.White,
)

private val DarkColors = darkColorScheme(
    primary = EmeraldPrimaryDark,
    onPrimary = BotanicalCanvasDark,
    primaryContainer = BotanicalSubtleDark,
    onPrimaryContainer = EmeraldPrimaryDark,
    secondary = SageSecondaryDark,
    onSecondary = BotanicalCanvasDark,
    background = BotanicalCanvasDark,
    onBackground = BotanicalInkDark,
    surface = BotanicalSurfaceDark,
    onSurface = BotanicalInkDark,
    surfaceVariant = BotanicalSubtleDark,
    onSurfaceVariant = BotanicalMutedDark,
    outline = BotanicalBorderDark,
    outlineVariant = BotanicalBorderDark,
    error = CrimsonDangerDark,
    onError = BotanicalCanvasDark,
)

val FoodQualityTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.3).sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 24.sp,
        lineHeight = 30.sp,
        letterSpacing = (-0.2).sp,
    ),
    headlineSmall = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 21.sp,
        lineHeight = 27.sp,
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
    ),
    titleSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 17.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 13.sp,
        lineHeight = 18.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 15.sp,
        letterSpacing = 0.6.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 10.sp,
        lineHeight = 14.sp,
        letterSpacing = 0.7.sp,
    ),
)

@Composable
fun FoodQualityTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = FoodQualityTypography,
        content = content,
    )
}

@Composable
fun FqiCard(
    modifier: Modifier = Modifier,
    subtle: Boolean = false,
    padding: Dp = 16.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val containerColor = if (subtle) MaterialTheme.colorScheme.surfaceVariant else MaterialTheme.colorScheme.surface
    val shape = RoundedCornerShape(16.dp)
    val border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)

    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = modifier.fillMaxWidth(),
            shape = shape,
            color = containerColor,
            border = border,
            tonalElevation = 0.dp,
            shadowElevation = if (subtle) 0.dp else 1.dp,
        ) {
            Column(modifier = Modifier.padding(padding), content = content)
        }
    } else {
        Surface(
            modifier = modifier.fillMaxWidth(),
            shape = shape,
            color = containerColor,
            border = border,
            tonalElevation = 0.dp,
            shadowElevation = if (subtle) 0.dp else 1.dp,
        ) {
            Column(modifier = Modifier.padding(padding), content = content)
        }
    }
}

@Composable
fun FqiMetricTile(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    accentColor: Color? = null,
    caption: String? = null,
    onClick: (() -> Unit)? = null,
) {
    FqiCard(modifier = modifier, padding = 14.dp, onClick = onClick) {
        Text(
            text = label.uppercase(),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.headlineMedium,
            color = accentColor ?: MaterialTheme.colorScheme.primary,
        )
        if (!caption.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = caption,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
fun FqiSectionHeader(
    eyebrow: String,
    title: String,
    subtitle: String? = null,
) {
    Column {
        Text(
            text = eyebrow.uppercase(),
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground,
        )
        if (!subtitle.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
