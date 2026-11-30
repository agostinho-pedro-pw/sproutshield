package com.sproutshield.child.service

import android.net.VpnService
import android.content.Intent

/**
 * Local DNS-filtering VPN.
 * Intercepts DNS queries and blackholes blocked domains.
 * No traffic is routed to a remote server.
 */
class SproutVpnService : VpnService() {

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // TODO: establish VPN interface and start DNS filtering loop
        return START_STICKY
    }

    override fun onDestroy() {
        // TODO: tear down VPN interface
        super.onDestroy()
    }
}
