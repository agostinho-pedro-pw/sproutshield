package com.sproutshield.child

import android.app.Application

class SproutApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // TODO: initialise dependency graph, WorkManager, policy sync, etc.
    }
}
