package com.sproutshield.child.service

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent

/**
 * Detects foreground apps for app blocking and reads browser URLs for web filtering.
 * Does NOT collect message content, keystrokes, or passwords.
 */
class SproutAccessibilityService : AccessibilityService() {

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // TODO: implement foreground app detection and browser URL extraction
    }

    override fun onInterrupt() {
        // TODO: handle service interruption
    }
}
