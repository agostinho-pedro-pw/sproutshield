# SproutShield Child Android App

This is the Android app that runs on the child's device. It enforces rules locally and syncs with the SproutShield server when available.

## Features (planned)

- Screen-time tracking and limits
- App blocking and schedules
- Local VPN-based web filtering
- Location tracking and geofences
- On-device risk alerts
- Tamper resistance

## Tech stack

- Kotlin
- Jetpack Compose
- Room
- AccessibilityService
- VpnService
- FusedLocationProvider
- TensorFlow Lite / ML Kit

## Development

1. Open `apps/child-android` in Android Studio.
2. Sync Gradle.
3. Run on an Android 9+ device or emulator.

## Permissions

The app requires several sensitive permissions, each disclosed in-app before the system prompt:

- **Usage access** — screen-time tracking
- **Accessibility service** — app blocking and browser URL detection
- **VPN** — web filtering
- **Location** — GPS tracking and geofences
- **Device admin** — uninstall protection

## Project structure

```
app/src/main/java/com/sproutshield/child/
├── MainActivity.kt
├── SproutApplication.kt
├── service/
│   ├── SproutAccessibilityService.kt
│   ├── SproutVpnService.kt
│   ├── ScreenTimeTracker.kt
│   └── LocationTracker.kt
├── data/
│   ├── local/
│   │   └── AppDatabase.kt
│   └── model/
│       └── Policy.kt
└── ui/
    └── theme/
```
