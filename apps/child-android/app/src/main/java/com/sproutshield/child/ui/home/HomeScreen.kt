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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import com.sproutshield.child.ml.CompositeTextRiskAnalyzer
import com.sproutshield.child.ml.ITextRiskAnalyzer
import com.sproutshield.child.service.AlertReporter
import com.sproutshield.child.service.PolicyCache
import com.sproutshield.child.service.SproutWorker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.TextButton
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import com.sproutshield.child.R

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
    val alertReporter = remember { AlertReporter.getInstance(context) }

    var analyzer by remember { mutableStateOf<ITextRiskAnalyzer?>(null) }
    var modelStatus by remember { mutableStateOf<String?>("A carregar o modelo...") }

    var syncStatus by remember { mutableStateOf<String?>(null) }
    var isSyncing by remember { mutableStateOf(false) }
    var testMessage by remember { mutableStateOf("") }
    var isAnalyzing by remember { mutableStateOf(false) }
    var riskStatus by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        analyzer = withContext(Dispatchers.IO) {
            CompositeTextRiskAnalyzer.create(context)
        }
        modelStatus = null
    }

    fun manualSync() {
        isSyncing = true
        syncStatus = null
        scope.launch {
            val results = mutableListOf<String>()
            repository.syncPolicy().onSuccess { response ->
                val policy = response.toPolicy()
                PolicyCache.update(policy)
                results.add("Regras v${policy.version} sincronizadas")
            }.onFailure {
                results.add("Falha nas regras: ${it.localizedMessage}")
            }
            repository.checkIn().onSuccess {
                results.add("Ligação confirmada")
            }.onFailure {
                results.add("Falha ao confirmar a ligação: ${it.localizedMessage}")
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
                    summary = "Alerta de teste enviado do dispositivo da criança"
                )
            ).onSuccess {
                syncStatus = "Alerta de teste enviado"
            }.onFailure {
                syncStatus = "Falha no alerta: ${it.localizedMessage}"
            }
        }
    }

    fun analyzeTestMessage() {
        val currentAnalyzer = analyzer
        if (currentAnalyzer == null) {
            riskStatus = "Modelo de análise não carregado."
            return
        }
        if (testMessage.isBlank()) {
            riskStatus = "Escreva uma mensagem para analisar"
            return
        }
        isAnalyzing = true
        riskStatus = null
        scope.launch {
            val result = currentAnalyzer.analyze(testMessage)
            isAnalyzing = false
            riskStatus = if (result != null) {
                if (result.severity == "high") {
                    alertReporter.report(
                        category = "risk_detected",
                        severity = "high",
                        summary = "Risco elevado detetado: ${categoryLabel(result.category)}",
                        details = "Confiança: ${"%.1f".format(result.confidence * 100)}%, tempo de análise: ${result.ms}ms"
                    )
                }
                "${categoryLabel(result.category)} — ${severityLabel(result.severity)} (${"%.1f".format(result.confidence * 100)}%) em ${result.ms}ms"
            } else {
                "Nenhum risco detetado"
            }
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .safeDrawingPadding()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Column {
            Text(stringResource(R.string.app_name), color = MaterialTheme.colorScheme.primary)
            Text(stringResource(R.string.overview), style = MaterialTheme.typography.headlineLarge)
        }

        SectionCard(stringResource(R.string.status_title)) {
            Text(stringResource(R.string.status_body))
            blockedPackage?.let {
                Text(
                    text = "\u26a0 $it foi bloqueada pelos seus pais.",
                    color = MaterialTheme.colorScheme.error
                )
            }
        }

        SectionCard(stringResource(R.string.protection_title)) {
            WideButton(
                text = stringResource(R.string.open_accessibility),
                onClick = { context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
            )
            WideButton(
                text = stringResource(R.string.sync_now),
                onClick = ::manualSync,
                enabled = !isSyncing,
                loading = isSyncing
            )
            WideButton(text = stringResource(R.string.send_test_alert), onClick = ::sendTestAlert)
            syncStatus?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
        }

        SectionCard(stringResource(R.string.analysis_title)) {
            modelStatus?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
            OutlinedTextField(
                value = testMessage,
                onValueChange = { testMessage = it },
                label = { Text(stringResource(R.string.test_message)) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )
            WideButton(
                text = stringResource(R.string.analyse_message),
                onClick = ::analyzeTestMessage,
                enabled = !isAnalyzing,
                loading = isAnalyzing
            )
            riskStatus?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
        }

        TextButton(onClick = onSignOut, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text(stringResource(R.string.sign_out))
        }
    }
}

@Composable
private fun SectionCard(title: String, content: @Composable ColumnScope.() -> Unit) {
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(title, fontWeight = FontWeight.Bold)
            content()
        }
    }
}

@Composable
private fun WideButton(
    text: String,
    onClick: () -> Unit,
    enabled: Boolean = true,
    loading: Boolean = false
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        if (loading) {
            CircularProgressIndicator(
                modifier = Modifier
                    .padding(end = 8.dp)
                    .size(18.dp),
                strokeWidth = 2.dp
            )
        }
        Text(text)
    }
}

/** Nomes apresentados no ecrã; os valores internos continuam em inglês. */
private fun categoryLabel(category: String): String = when (category) {
    "self_harm", "self-harm" -> "Autolesão"
    "sextortion" -> "Extorsão sexual"
    "grooming" -> "Aliciamento"
    "scams" -> "Burla"
    "violence" -> "Violência"
    "bullying" -> "Bullying"
    else -> category
}

private fun severityLabel(severity: String): String = when (severity) {
    "high" -> "risco elevado"
    "medium" -> "risco médio"
    "low" -> "risco baixo"
    "review" -> "a rever"
    else -> severity
}
