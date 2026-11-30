package com.sproutshield.child

import android.app.Application
import com.sproutshield.child.data.local.SecureStorage
import com.sproutshield.child.service.SproutWorker

class SproutApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // If the device was previously paired, resume background sync on startup.
        if (SecureStorage.getInstance(this).isPaired) {
            SproutWorker.schedule(this)
        }
    }
}
