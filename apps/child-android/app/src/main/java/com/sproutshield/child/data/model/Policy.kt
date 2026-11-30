package com.sproutshield.child.data.model

/**
 * Local policy cache.
 */
data class Policy(
    val version: Int,
    val appRules: List<AppRule> = emptyList(),
    val webRules: List<WebRule> = emptyList(),
    val timeRules: List<TimeRule> = emptyList()
)

data class AppRule(
    val packageName: String,
    val allowed: Boolean,
    val dailyLimitMinutes: Int? = null,
    val schedule: String? = null
)

data class WebRule(
    val category: String,
    val action: String // block, allow, alert
)

data class TimeRule(
    val bedtimeStart: String,
    val bedtimeEnd: String,
    val schoolDaysOnly: Boolean = false
)
