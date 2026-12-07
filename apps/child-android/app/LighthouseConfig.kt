package com.sproutshield.child.ml

/**
 * Configuration for the Lighthouse Keeper on-device child-safety classifier.
 *
 * Lighthouse Keeper is an open-source model by Prosperity Technologies, licensed
 * under Apache 2.0: https://huggingface.co/Prosperitytech/lighthouse-keeper
 */
object LighthouseConfig {
    const val NAME = "lighthouse-keeper"
    const val BUNDLED_VERSION = "0.3"
    const val DEFAULT_MIN_RISK = 0.8f
    const val MAX_TOKENS = 256
    const val BOS_ID = 2L

    val CATEGORIES = listOf(
        "bullying",
        "eating-disorders",
        "gambling",
        "graphic-content",
        "grooming",
        "hate-speech",
        "privacy-threats",
        "scams",
        "self-harm",
        "sextortion",
        "sexual-content",
        "substance-use",
        "violence"
    )

    val LEVELS = listOf("none", "low", "review", "high")

    val TIE_BREAK_ORDER = listOf(
        "self-harm",
        "sextortion",
        "grooming",
        "sexual-content",
        "violence",
        "graphic-content",
        "eating-disorders",
        "substance-use",
        "hate-speech",
        "scams",
        "privacy-threats",
        "gambling",
        "bullying"
    )
}
