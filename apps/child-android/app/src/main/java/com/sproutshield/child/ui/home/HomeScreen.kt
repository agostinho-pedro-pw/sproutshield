package com.sproutshield.child.ui.home

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

/**
 * Home screen shown after pairing.
 *
 * It reminds the child that the device is protected and offers a button to
 * open accessibility settings if the service is not enabled.
 */
@Composable
fun HomeScreen(
    blockedPackage: String? = null,
    onSignOut: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = "SproutShield",
            style = MaterialTheme.typography.headlineLarge
        )

        Text(
            text = "This device is protected by SproutShield.",
            style = MaterialTheme.typography.bodyLarge,
            modifier = Modifier.padding(top = 16.dp, bottom = 32.dp)
        )

        blockedPackage?.let {
            Text(
                text = "\u26a0 $it is blocked by your parent.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(bottom = 16.dp)
            )
        }

        Button(
            onClick = {
                context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            },
            modifier = Modifier.padding(bottom = 8.dp)
        ) {
            Text("Open accessibility settings")
        }

        Button(onClick = onSignOut) {
            Text("Sign out / unpair")
        }
    }
}
