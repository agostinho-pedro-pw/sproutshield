package com.sproutshield.child.service

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.os.Looper
import androidx.core.content.ContextCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * Wrapper around the Google Play Services Fused Location Provider.
 *
 * Returns the most recent location and emits location updates as a Flow so that
 * background sync code can post them to the SproutShield server.
 */
class LocationTracker(context: Context) {

    private val appContext = context.applicationContext
    private val fusedClient: FusedLocationProviderClient =
        LocationServices.getFusedLocationProviderClient(appContext)

    /** True if the app has been granted fine or coarse location permission. */
    fun hasPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            appContext,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(
                appContext,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
    }

    /**
     * Try to get the last known location without starting active updates.
     * Returns null if no recent location is available or permission is missing.
     */
    @SuppressLint("MissingPermission")
    suspend fun getLastLocation(): Pair<Double, Double>? =
        suspendCancellableCoroutine { continuation ->
            if (!hasPermission()) {
                continuation.resume(null)
                return@suspendCancellableCoroutine
            }
            fusedClient.lastLocation
                .addOnSuccessListener { location ->
                    location?.let {
                        continuation.resume(Pair(it.latitude, it.longitude))
                    } ?: continuation.resume(null)
                }
                .addOnFailureListener { continuation.resumeWithException(it) }
                .addOnCanceledListener { continuation.cancel() }
        }

    /**
     * Stream location updates. The caller is responsible for stopping collection
     * (e.g. inside a WorkManager coroutine worker).
     */
    @SuppressLint("MissingPermission")
    fun locationUpdates(intervalMs: Long = 30_000L): Flow<Pair<Double, Double>> = callbackFlow {
        if (!hasPermission()) {
            close(SecurityException("Location permission not granted"))
            return@callbackFlow
        }

        val request = LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, intervalMs)
            .setMinUpdateIntervalMillis(intervalMs / 2)
            .build()

        val callback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                result.lastLocation?.let {
                    trySend(Pair(it.latitude, it.longitude))
                }
            }
        }

        fusedClient.requestLocationUpdates(
            request,
            callback,
            Looper.getMainLooper()
        )

        awaitClose {
            fusedClient.removeLocationUpdates(callback)
        }
    }
}
