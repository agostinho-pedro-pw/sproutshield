package com.sproutshield.child.data.model

import com.sproutshield.child.data.remote.model.PolicyResponse
import com.sproutshield.child.data.remote.model.PolicyRuleDto
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PolicyTest {

    @Test
    fun `flat app rules are parsed into blocked packages`() {
        val response = PolicyResponse(
            version = 1,
            rules = listOf(
                PolicyRuleDto(
                    type = "app",
                    action = "block",
                    target = "com.example.game"
                )
            )
        )

        val policy = response.toPolicy()

        assertEquals(setOf("com.example.game"), policy.blockedPackages())
    }

    @Test
    fun `typed app_rules are parsed into blocked packages`() {
        val response = PolicyResponse(
            version = 2,
            appRules = listOf(
                mapOf(
                    "type" to "app",
                    "action" to "block",
                    "target" to "com.social.app"
                )
            )
        )

        val policy = response.toPolicy()

        assertEquals(setOf("com.social.app"), policy.blockedPackages())
    }

    @Test
    fun `allowed app rules are not included in blocked packages`() {
        val response = PolicyResponse(
            version = 1,
            rules = listOf(
                PolicyRuleDto(type = "app", action = "allow", target = "com.allowed.app"),
                PolicyRuleDto(type = "app", action = "block", target = "com.blocked.app")
            )
        )

        val policy = response.toPolicy()

        assertEquals(setOf("com.blocked.app"), policy.blockedPackages())
    }

    @Test
    fun `empty policy returns no blocked packages`() {
        val policy = PolicyResponse(version = 0).toPolicy()

        assertTrue(policy.blockedPackages().isEmpty())
    }

    @Test
    fun `web rules are parsed from flat rules`() {
        val response = PolicyResponse(
            version = 1,
            rules = listOf(
                PolicyRuleDto(type = "web", action = "block", target = "gambling")
            )
        )

        val policy = response.toPolicy()

        assertEquals(1, policy.webRules.size)
        assertEquals("gambling", policy.webRules[0].category)
        assertEquals("block", policy.webRules[0].action)
    }
}
