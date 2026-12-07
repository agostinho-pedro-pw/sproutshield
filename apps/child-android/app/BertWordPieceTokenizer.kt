package com.sproutshield.child.ml

import java.io.BufferedReader
import java.io.InputStream
import java.io.InputStreamReader

/**
 * Pure-Kotlin BERT WordPiece tokenizer for `minuva/MiniLMv2-toxic-jigsaw-onnx` (`toxic-vocab.txt`).
 */
class BertWordPieceTokenizer(vocabLines: List<String>) {
    private val vocab: Map<String, Long>
    private val unkId: Long
    private val clsId: Long
    private val sepId: Long

    init {
        val map = HashMap<String, Long>(vocabLines.size)
        vocabLines.forEachIndexed { idx, token ->
            val trimmed = token.trimEnd('\r', '\n')
            if (trimmed.isNotEmpty()) {
                map[trimmed] = idx.toLong()
            }
        }
        vocab = map
        unkId = map["[UNK]"] ?: 100L
        clsId = map["[CLS]"] ?: 101L
        sepId = map["[SEP]"] ?: 102L
    }

    fun encode(text: String, maxTokens: Int = 256): LongArray {
        if (text.isBlank() || maxTokens < 2) return longArrayOf()

        val tokens = mutableListOf(clsId)
        val basicTokens = basicTokenize(text)

        outer@ for (word in basicTokens) {
            val subTokens = wordPieceTokenize(word)
            for (id in subTokens) {
                if (tokens.size >= maxTokens - 1) break@outer
                tokens.add(id)
            }
        }

        tokens.add(sepId)
        return tokens.toLongArray()
    }

    private fun basicTokenize(text: String): List<String> {
        val result = mutableListOf<String>()
        val current = StringBuilder()

        for (ch in text.lowercase()) {
            when {
                ch.isWhitespace() -> {
                    if (current.isNotEmpty()) {
                        result.add(current.toString())
                        current.clear()
                    }
                }
                isPunctuation(ch) -> {
                    if (current.isNotEmpty()) {
                        result.add(current.toString())
                        current.clear()
                    }
                    result.add(ch.toString())
                }
                else -> current.append(ch)
            }
        }

        if (current.isNotEmpty()) {
            result.add(current.toString())
        }
        return result
    }

    private fun wordPieceTokenize(word: String): List<Long> {
        if (word.length > 100) return listOf(unkId)
        vocab[word]?.let { return listOf(it) }

        val ids = mutableListOf<Long>()
        var start = 0
        while (start < word.length) {
            var end = word.length
            var matchedId: Long? = null
            while (start < end) {
                val substr = if (start == 0) word.substring(start, end) else "##${word.substring(start, end)}"
                val id = vocab[substr]
                if (id != null) {
                    matchedId = id
                    break
                }
                end--
            }
            if (matchedId == null) {
                return listOf(unkId)
            }
            ids.add(matchedId)
            start = end
        }
        return ids
    }

    private fun isPunctuation(ch: Char): Boolean {
        val code = ch.code
        if ((code in 33..47) || (code in 58..64) || (code in 91..96) || (code in 123..126)) {
            return true
        }
        return Character.getType(ch).let { type ->
            type == Character.CONNECTOR_PUNCTUATION.toInt() ||
                type == Character.DASH_PUNCTUATION.toInt() ||
                type == Character.START_PUNCTUATION.toInt() ||
                type == Character.END_PUNCTUATION.toInt() ||
                type == Character.OTHER_PUNCTUATION.toInt() ||
                type == Character.INITIAL_QUOTE_PUNCTUATION.toInt() ||
                type == Character.FINAL_QUOTE_PUNCTUATION.toInt()
        }
    }

    companion object {
        fun fromStream(inputStream: InputStream): BertWordPieceTokenizer {
            val lines = BufferedReader(InputStreamReader(inputStream, Charsets.UTF_8)).use { it.readLines() }
            return BertWordPieceTokenizer(lines)
        }
    }
}
