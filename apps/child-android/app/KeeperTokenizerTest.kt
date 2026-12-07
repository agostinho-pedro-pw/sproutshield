package com.sproutshield.child.ml

import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * Unit test for the pure-Kotlin SentencePiece tokenizer.
 *
 * Skips gracefully if the model file has not been downloaded yet.
 */
class KeeperTokenizerTest {

    private val spmFile = File("src/main/assets/keeper.spm")

    @Test
    fun canLoadSentencePieceModel() {
        if (!spmFile.exists()) {
            return
        }
        val spm = spmFile.readBytes()
        val tokenizer = KeeperTokenizer(spm)
        val encoded = tokenizer.encode("hello world")
        assertTrue("Tokenizer should produce at least BOS + tokens", encoded.size >= 2)
        assertTrue("First token should be BOS", encoded[0] == LighthouseConfig.BOS_ID)
    }

    @Test
    fun normalizesText() {
        if (!spmFile.exists()) {
            return
        }
        val spm = spmFile.readBytes()
        val tokenizer = KeeperTokenizer(spm)
        val normalized = tokenizer.normalize("HELLO   WORLD!!!")
        assertTrue(normalized.startsWith("\u2581"))
        assertTrue(normalized.contains("hello"))
    }
}
