package com.sproutshield.child.data.model

import com.sproutshield.child.data.remote.model.PolicyResponse
import com.sproutshield.child.data.remote.model.PolicyRuleDto

/**
 * Normalised on-device policy cache.
 *
 * The backend can express rules either as a flat [rules] list with type/action/target/details,
 * or as typed arrays ([app_rules], [web_rules], etc). This model merges both representations so
 * enforcement code only has to look at one place.
 */
data class Policy(
    val version: Int,
    val appRules: List<AppRule> = emptyList(),
    val webRules: List<WebRule> = emptyList(),
    val timeRules: List<TimeRule> = emptyList(),
    val locationRules: List<LocationRule> = emptyList()
) {
    /** All package names that should be blocked right now. */
    fun blockedPackages(): Set<String> = appRules
        .filter { it.action.equals("block", ignoreCase = true) }
        .map { it.packageName }
        .toSet()
}

data class AppRule(
    val packageName: String,
    val action: String, // block, allow, alert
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

data class LocationRule(
    val name: String,
    val latitude: Double,
    val longitude: Double,
    val radiusMeters: Double,
    val action: String
)

/**
 * Convert the backend policy DTO into the normalised local model.
 */
fun PolicyResponse.toPolicy(): Policy {
    val parsedAppRules = mutableListOf<AppRule>()
    val parsedWebRules = mutableListOf<WebRule>()
    val parsedTimeRules = mutableListOf<TimeRule>()
    val parsedLocationRules = mutableListOf<LocationRule>()

    // Flat rules list (MVP: only app blocking is enforced).
    rules?.forEach { rule ->
        when (rule.type?.lowercase()) {
            "app" -> {
                val pkg = rule.target ?: rule.details?.get("package")?.toString() ?: return@forEach
                parsedAppRules.add(
                    AppRule(
                        packageName = pkg,
                        action = rule.action ?: "block",
                        dailyLimitMinutes = rule.details?.get("daily_limit_minutes")?.toString()?.toIntOrNull(),
                        schedule = rule.details?.get("schedule")?.toString()
                    )
                )
            }
            "web" -> {
                parsedWebRules.add(
                    WebRule(
                        category = rule.target ?: rule.details?.get("category")?.toString() ?: "unknown",
                        action = rule.action ?: "block"
                    )
                )
            }
        }
    }

    // Typed arrays take precedence for MVP app blocking.
    appRules?.forEach { map ->
        map["target"]?.toString()?.let { target ->
            parsedAppRules.add(
                AppRule(
                    packageName = target,
                    action = map["action"]?.toString() ?: "block",
                    dailyLimitMinutes = map["daily_limit_minutes"]?.toString()?.toIntOrNull(),
                    schedule = map["schedule"]?.toString()
                )
            )
        }
    }

    webRules?.forEach { map ->
        parsedWebRules.add(
            WebRule(
                category = map["category"]?.toString() ?: "unknown",
                action = map["action"]?.toString() ?: "block"
            )
        )
    }

    timeRules?.forEach { map ->
        val start = map["bedtime_start"]?.toString() ?: map["start"]?.toString()
        val end = map["bedtime_end"]?.toString() ?: map["end"]?.toString()
        if (start != null && end != null) {
            parsedTimeRules.add(
                TimeRule(
                    bedtimeStart = start,
                    bedtimeEnd = end,
                    schoolDaysOnly = map["school_days_only"] as? Boolean ?: false
                )
            )
        }
    }

    locationRules?.forEach { map ->
        val lat = map["latitude"]?.toString()?.toDoubleOrNull()
        val lon = map["longitude"]?.toString()?.toDoubleOrNull()
        val radius = map["radius_meters"]?.toString()?.toDoubleOrNull()
            ?: map["radius"]?.toString()?.toDoubleOrNull()
            ?: 100.0
        if (lat != null && lon != null) {
            parsedLocationRules.add(
                LocationRule(
                    name = map["name"]?.toString() ?: "Unnamed",
                    latitude = lat,
                    longitude = lon,
                    radiusMeters = radius,
                    action = map["action"]?.toString() ?: "alert"
                )
            )
        }
    }

    return Policy(
        version = version,
        appRules = parsedAppRules,
        webRules = parsedWebRules,
        timeRules = parsedTimeRules,
        locationRules = parsedLocationRules
    )
}

/**
 * Convenience constructor for tests.
 */
fun PolicyResponse.toPolicy(rules: List<PolicyRuleDto>): Policy =
    copy(rules = rules).toPolicy()
