package com.sproutshield.child.service

import android.app.usage.UsageStatsManager
import android.content.Context

/**
 * Tracks app usage and enforces daily time limits.
 */
class ScreenTimeTracker(context: Context) {
    private val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager

    // TODO: implement usage query and limit enforcement
}
