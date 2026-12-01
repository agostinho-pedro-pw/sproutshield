package com.sproutshield.child.ml

/**
 * Result of an on-device text risk analysis.
 *
 * @property category The highest-risk Lighthouse Keeper category, e.g. "grooming".
 * @property severity One of "low", "review", or "high".
 * @property confidence Model probability for the reported severity level.
 * @property risk 1 - probability of "none" for the reported category.
 * @property ms Inference time in milliseconds.
 */
data class RiskResult(
    val category: String,
    val severity: String,
    val confidence: Float,
    val risk: Float,
    val ms: Long
)
