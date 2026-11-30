package com.sproutshield.child.service

import com.sproutshield.child.data.model.Policy
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Thread-safe in-memory cache of the most recently synced policy.
 *
 * The accessibility service cannot easily inject a repository, so it reads the
 * active policy from this singleton cache. The [SproutWorker] refreshes it.
 */
object PolicyCache {

    private val _policy = MutableStateFlow(Policy(version = 0))

    /** Emits the latest known policy. Observers start with version 0 (empty). */
    val policy: StateFlow<Policy> = _policy.asStateFlow()

    /** Replace the cached policy. */
    fun update(policy: Policy) {
        _policy.value = policy
    }

    /** Convenience accessor for code that does not need a Flow. */
    fun current(): Policy = _policy.value
}
