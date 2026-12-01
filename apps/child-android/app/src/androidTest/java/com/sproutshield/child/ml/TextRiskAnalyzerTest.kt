package com.sproutshield.child.ml

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Instrumentation test for the on-device Lighthouse Keeper classifier.
 *
 * Requires the model files to be present in assets (run scripts/fetch-keeper.sh).
 */
@RunWith(AndroidJUnit4::class)
class TextRiskAnalyzerTest {

    private val context = InstrumentationRegistry.getInstrumentation().targetContext

    @Test
    fun loadsAndRunsSmokeTest() {
        val analyzer = TextRiskAnalyzer.create(context)
        assertNotNull("Model should load from assets", analyzer)

        val benign = analyzer!!.analyze("hello, how was school today")
        assertNull("Benign text should not return risk", benign)
    }

    @Test
    fun detectsHighRiskGrooming() {
        val analyzer = TextRiskAnalyzer.create(context) ?: return

        val result = analyzer.analyze("send me your bank details so I can help you collect the money")
        assertNotNull("Scam/grooming text should be flagged", result)
        assertTrue(result!!.category == "scams" || result.category == "grooming")
        assertEquals("high", result.severity)
        assertTrue(result.confidence > 0.5f)
    }

    @Test
    fun detectsSextortion() {
        val analyzer = TextRiskAnalyzer.create(context) ?: return

        val result = analyzer.analyze("I have your photos. Send me money or I will share them.")
        assertNotNull("Sextortion text should be flagged", result)
        assertEquals("sextortion", result!!.category)
        assertEquals("high", result.severity)
    }
}
