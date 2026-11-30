package com.sproutshield.child.ui.home

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.sproutshield.child.data.model.toPolicy
import com.sproutshield.child.data.remote.model.AlertRequest
import com.sproutshield.child.data.repository.ChildRepository
import com.sproutshield.child.service.PolicyCache
import com.sproutshield.child.service.SproutWorker
import kotlinx.coroutines.launch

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
    val scope = rememberCoroutineScope()
    val repository = remember { ChildRepository.getInstance(context) }

    var syncStatus by remember { mutableStateOf<String?>(null) }
    var isSyncing by remember { mutableStateOf(false) }

    fun manualSync() {
        isSyncing = true
        syncStatus = null
        scope.launch {
            val results = mutableListOf<String>()
            repository.syncPolicy().onSuccess { response ->
                val policy = response.toPolicy()
                PolicyCache.update(policy)
                results.add("Policy v${policy.version} synced")
            }.onFailure {
                results.add("Policy failed: ${it.localizedMessage}")
            }
            repository.checkIn().onSuccess {
                results.add("Checked in")
            }.onFailure {
                results.add("Check-in failed: ${it.localizedMessage}")
            }
            syncStatus = results.joinToString("\n")
            isSyncing = false
        }
    }

    fun sendTestAlert() {
        scope.launch {
            repository.sendAlert(
                AlertRequest(
                    category = "manual_test",
                    severity = "low",
                    summary = "Manual test alert from child device"
                )
            ).onSuccess {
                syncStatus = "Test alert sent"
            }.onFailure {
                syncStatus = "Alert failed: ${it.localizedMessage}"
            }
        }
    }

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
            onClick = { context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) },
            modifier = Modifier.padding(bottom = 8.dp)
        ) {
            Text("Open accessibility settings")
        }

        Button(
            onClick = ::manualSync,
            enabled = !isSyncing,
            modifier = Modifier.padding(bottom = 8.dp)
        ) {
            if (isSyncing) {
                CircularProgressIndicator(modifier = Modifier.padding(end = 8.dp))
            }
            Text("Sync now")
        }

        Button(
            onClick = ::sendTestAlert,
            modifier = Modifier.padding(bottom = 8.dp)
        ) {
            Text("Send test alert")
        }

        syncStatus?.let {
            Text(
                text = it,
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(vertical = 12.dp)
            )
        }

        Button(onClick = onSignOut) {
            Text("Sign out / unpair")
        }
    }
}
