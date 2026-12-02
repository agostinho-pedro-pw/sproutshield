package com.sproutshield.child.service

import android.accessibilityservice.AccessibilityService
import android.util.Log
import android.view.accessibility.AccessibilityNodeInfo
import com.sproutshield.child.ml.RiskResult
import com.sproutshield.child.ml.TextRiskAnalyzer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.security.MessageDigest

/**
 * Reads on-screen text via the AccessibilityService and runs the on-device
 * Lighthouse Keeper classifier against it.
 *
 * Raw text never leaves the device. Only the category, severity, and a content
 * fingerprint are included in parent alerts.
 */
class ScreenTextAnalyzer(service: AccessibilityService) {

    private val analyzer = TextRiskAnalyzer.create(service)
    private val alertReporter = AlertReporter.getInstance(service)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private var lastAnalyzedText: String? = null
    private var lastAnalyzedAt = 0L

    fun destroy() {
        scope.cancel()
    }

    /**
     * Analyse the accessibility node tree for the currently focused window.
     *
     * Calls are debounced and duplicate text is skipped to avoid draining battery.
     */
    fun analyze(root: AccessibilityNodeInfo?, packageName: String) {
        if (analyzer == null) return
        if (root == null) return

        val now = System.currentTimeMillis()
        if (now - lastAnalyzedAt < DEBOUNCE_MS) return
        lastAnalyzedAt = now

        scope.launch {
            // Collecting text from the node tree can be slow; do it on IO.
            val text = extractText(root)
            if (text.isBlank()) return@launch
            if (text == lastAnalyzedText) return@launch
            lastAnalyzedText = text

            // Small delay to batch rapid content changes.
            delay(DEBOUNCE_MS / 2)

            val result = analyzer.analyze(text) ?: return@launch
            if (result.severity !in REPORT_SEVERITIES) return@launch

            val fingerprint = hash(text)
            alertReporter.report(
                category = "risk_detected",
                severity = result.severity,
                summary = "${result.category.replaceFirstChar { it.uppercase() }} detected in $packageName",
                details = buildString {
                    append("Severity: ${result.severity}")
                    append(", confidence: ${"%.1f".format(result.confidence * 100)}%")
                    append(", inference: ${result.ms}ms")
                    append(", fingerprint: $fingerprint")
                }
            )
        }
    }

    private fun extractText(node: AccessibilityNodeInfo?): String {
        if (node == null) return ""
        val sb = StringBuilder()
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(node)
        while (queue.isNotEmpty()) {
            val n = queue.removeFirst()
            n.text?.toString()?.let { if (it.isNotBlank()) sb.appendLine(it) }
            n.contentDescription?.toString()?.let { if (it.isNotBlank()) sb.appendLine(it) }
            for (i in 0 until n.childCount) {
                n.getChild(i)?.let { queue.add(it) }
            }
            n.recycle()
        }
        return sb.toString().trim()
    }

    private fun hash(text: String): String {
        val normalized = text.lowercase().replace(Regex("\\s+"), " ").trim()
        return MessageDigest.getInstance("SHA-256")
            .digest(normalized.toByteArray())
            .take(8)
            .joinToString("") { "%02x".format(it) }
    }

    companion object {
        private const val TAG = "ScreenTextAnalyzer"
        private const val DEBOUNCE_MS = 2_000L
        private val REPORT_SEVERITIES = setOf("high", "review")
    }
}
