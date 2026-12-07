package com.sproutshield.child.ml

data class RollingTextWindowResult(
    val windowText: String,
    val hasNewContent: Boolean
)

/**
 * Maintains a bounded rolling buffer of recent unique text snippets per package/source
 * so multi-turn chat context is preserved across screen captures without duplicating
 * overlapping visible lines.
 */
class RollingTextWindow(
    private val maxEntriesPerSource: Int = 12,
    private val maxAgeMs: Long = 5 * 60 * 1000L,
    private val maxSources: Int = 10,
    private val clock: () -> Long = { System.currentTimeMillis() }
) {
    private data class WindowEntry(
        val text: String,
        val normalizedKey: String,
        val timestampMs: Long
    )

    private class SourceBuffer(var lastUpdatedMs: Long = 0L) {
        val entries = mutableListOf<WindowEntry>()
    }

    private val multiSpaceRegex = Regex("\\s+")
    private val buffers = mutableMapOf<String, SourceBuffer>()

    @Synchronized
    fun append(source: String, rawText: String, maxLength: Int = 2000): RollingTextWindowResult {
        if (source.isBlank() || rawText.isBlank()) {
            return RollingTextWindowResult("", false)
        }

        val effectiveMaxLength = maxOf(1, maxLength)
        val now = clock()
        val key = source.lowercase()

        val buffer = buffers[key] ?: run {
            evictOldestSourceIfNeeded()
            SourceBuffer(now).also { buffers[key] = it }
        }

        buffer.lastUpdatedMs = now
        val cutoff = now - maxAgeMs
        buffer.entries.removeAll { it.timestampMs < cutoff }

        val existingKeys = buffer.entries.mapTo(mutableSetOf()) { it.normalizedKey }
        var addedAny = false

        for (rawLine in rawText.split('\r', '\n')) {
            val trimmed = rawLine.trim()
            if (trimmed.isEmpty()) continue
            val normKey = normalizeKey(trimmed)
            if (normKey.isEmpty() || !existingKeys.add(normKey)) continue

            buffer.entries.add(WindowEntry(trimmed, normKey, now))
            addedAny = true
        }

        while (buffer.entries.size > maxEntriesPerSource) {
            buffer.entries.removeAt(0)
        }

        trimToMaxLength(buffer, effectiveMaxLength)
        val combined = buffer.entries.joinToString("\n") { it.text }
        return RollingTextWindowResult(combined, addedAny)
    }

    @Synchronized
    fun clear() {
        buffers.clear()
    }

    private fun evictOldestSourceIfNeeded() {
        if (buffers.size < maxSources) return
        val oldestKey = buffers.minByOrNull { it.value.lastUpdatedMs }?.key ?: return
        buffers.remove(oldestKey)
    }

    private fun trimToMaxLength(buffer: SourceBuffer, maxLength: Int) {
        while (buffer.entries.size > 1 && totalLength(buffer.entries) > maxLength) {
            buffer.entries.removeAt(0)
        }
        if (buffer.entries.size == 1 && buffer.entries[0].text.length > maxLength) {
            val entry = buffer.entries[0]
            val truncated = entry.text.takeLast(maxLength)
            buffer.entries[0] = entry.copy(text = truncated, normalizedKey = normalizeKey(truncated))
        }
    }

    private fun totalLength(entries: List<WindowEntry>): Int {
        if (entries.isEmpty()) return 0
        var total = 0
        for (i in entries.indices) {
            if (i > 0) total += 1
            total += entries[i].text.length
        }
        return total
    }

    private fun normalizeKey(text: String): String {
        return multiSpaceRegex.replace(text.lowercase(), " ").trim()
    }
}
