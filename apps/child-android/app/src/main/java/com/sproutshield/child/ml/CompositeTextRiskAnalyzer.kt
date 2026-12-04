package com.sproutshield.child.ml

import android.content.Context

/**
 * Ensemble analyzer that cleans captured screen text once, runs all enabled local
 * analyzers (Lighthouse Keeper, optional MiniLMv2 toxicity specialist, and deterministic
 * safety patterns), and returns the highest-severity / highest-priority risk result.
 */
class CompositeTextRiskAnalyzer(
    private val analyzers: List<ITextRiskAnalyzer>
) : ITextRiskAnalyzer {

    override val name: String = "composite(${analyzers.joinToString("+") { it.name }})"

    override var minRisk: Float = LighthouseConfig.DEFAULT_MIN_RISK
        set(value) {
            val clamped = value.coerceIn(0f, 1f)
            field = clamped
            analyzers.forEach { it.minRisk = clamped }
        }

    override fun analyze(text: String): RiskResult? {
        if (analyzers.isEmpty() || text.isBlank()) return null

        val cleaned = ScreenTextSanitizer.clean(text)
        if (cleaned.isBlank()) return null

        var best: RiskResult? = null
        var totalMs = 0L

        for (analyzer in analyzers) {
            val result = analyzer.analyze(cleaned) ?: continue
            totalMs += result.ms
            if (best == null || isHigherPriority(result, best)) {
                best = result
            }
        }

        return best?.copy(ms = totalMs)
    }

    private fun isHigherPriority(candidate: RiskResult, current: RiskResult): Boolean {
        val candLevel = severityRank(candidate.severity)
        val currLevel = severityRank(current.severity)
        if (candLevel != currLevel) return candLevel > currLevel

        val candPriority = categoryPriority(candidate.category)
        val currPriority = categoryPriority(current.category)
        if (candPriority != currPriority) return candPriority < currPriority

        return candidate.confidence > current.confidence
    }

    private fun severityRank(severity: String): Int = when (severity.lowercase()) {
        "high" -> 3
        "review" -> 2
        "low" -> 1
        else -> 0
    }

    private fun categoryPriority(category: String): Int {
        val idx = LighthouseConfig.TIE_BREAK_ORDER.indexOfFirst { it.equals(category, ignoreCase = true) }
        return if (idx >= 0) idx else LighthouseConfig.TIE_BREAK_ORDER.size
    }

    companion object {
        fun create(context: Context): CompositeTextRiskAnalyzer {
            val list = mutableListOf<ITextRiskAnalyzer>()
            TextRiskAnalyzer.create(context)?.let { list.add(it) }
            ToxicityRiskAnalyzer.create(context)?.let { list.add(it) }
            list.add(SafetyPatternAnalyzer())
            return CompositeTextRiskAnalyzer(list)
        }
    }
}
