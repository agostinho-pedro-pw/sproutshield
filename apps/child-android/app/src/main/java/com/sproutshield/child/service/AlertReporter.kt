package com.sproutshield.child.service

import android.content.Context
import android.util.Log
import com.sproutshield.child.data.remote.model.AlertRequest
import com.sproutshield.child.data.repository.ChildRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Fire-and-forget helper for sending alerts to the parent dashboard.
 *
 * Alerts are sent on a supervisor scope so a single failure never crashes the
 * calling component. Failures are logged locally; in production this class could
 * enqueue to a local queue and retry with WorkManager.
 */
class AlertReporter(context: Context) {

    private val repository = ChildRepository.getInstance(context)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    /**
     * Report an alert asynchronously.
     *
     * @param category e.g. "accessibility_disabled", "app_blocked", "location"
     * @param severity "low", "medium", "high", "critical"
     * @param summary Human-readable one-line summary
     * @param details Optional longer context
     */
    fun report(category: String, severity: String, summary: String, details: String? = null) {
        scope.launch {
            val result = repository.sendAlert(AlertRequest(category, severity, summary, details))
            result.onFailure { Log.e(TAG, "Failed to report alert: $summary", it) }
        }
    }

    companion object {
        private const val TAG = "AlertReporter"

        @Volatile
        private var instance: AlertReporter? = null

        fun getInstance(context: Context): AlertReporter {
            return instance ?: synchronized(this) {
                instance ?: AlertReporter(context.applicationContext).also { instance = it }
            }
        }
    }
}
