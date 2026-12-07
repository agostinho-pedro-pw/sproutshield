package com.sproutshield.child.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = Violet,
    onPrimary = Color.White,
    primaryContainer = SoftViolet,
    onPrimaryContainer = DarkViolet,
    secondary = DarkViolet,
    tertiary = BrightViolet,
    background = Background,
    onBackground = Ink,
    surface = Color.White,
    onSurface = Ink
)

@Composable
fun SproutShieldTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColors,
        typography = Typography,
        content = content
    )
}
