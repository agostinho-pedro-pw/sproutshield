package com.sproutshield.child.ui.welcome

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sproutshield.child.R
import com.sproutshield.child.ui.theme.BrightViolet
import com.sproutshield.child.ui.theme.DarkViolet
import com.sproutshield.child.ui.theme.Violet

/** First screen shown before pairing. */
@Composable
fun WelcomeScreen(onStart: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(DarkViolet, Violet, BrightViolet)))
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val faint = Color.White.copy(alpha = 0.08f)
            drawCircle(faint, radius = size.width * 0.3f, center = Offset(size.width, size.height * 0.28f))
            drawCircle(faint, radius = size.width * 0.22f, center = Offset(0f, size.height * 0.65f))
        }
        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Spacer(Modifier.height(24.dp))
            Canvas(Modifier.size(width = 60.dp, height = 72.dp)) {
                val w = size.width
                val h = size.height
                val shield = Path().apply {
                    moveTo(w / 2, 0f)
                    lineTo(w, h * 0.12f)
                    lineTo(w, h * 0.48f)
                    quadraticTo(w, h * 0.82f, w / 2, h)
                    quadraticTo(0f, h * 0.82f, 0f, h * 0.48f)
                    lineTo(0f, h * 0.12f)
                    close()
                }
                drawPath(shield, Color.White)
            }
            Text(
                text = stringResource(R.string.app_name),
                color = Color.White,
                fontSize = 28.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 6.sp,
                modifier = Modifier.padding(top = 20.dp)
            )
            Text(stringResource(R.string.welcome_tagline), color = Color.White.copy(alpha = 0.85f))

            Spacer(Modifier.weight(1f))
            Column(Modifier.fillMaxWidth()) {
                Text(
                    text = stringResource(R.string.welcome_title),
                    color = Color.White,
                    style = MaterialTheme.typography.headlineLarge,
                    lineHeight = 38.sp
                )
                Text(
                    text = stringResource(R.string.welcome_body),
                    color = Color.White.copy(alpha = 0.85f),
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier.padding(top = 16.dp)
                )
            }
            Spacer(Modifier.weight(1f))

            Button(
                onClick = onStart,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = DarkViolet),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp)
            ) {
                Text(stringResource(R.string.welcome_start), fontWeight = FontWeight.Bold)
            }
        }
    }
}
