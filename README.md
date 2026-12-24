# Noor AI Reader v1.0
**Created by Radio Pakistan**

- **App Name:** `Noor AI Reader`
- **Package Name:** `com.noorai.reader`
- **Username:** `noorai_reader`
- **Version:** `1.0` (`versionCode 1`)

## Stability Fix (No "keeps stopping" Crash)
- Uses pure `android.app.Activity` + built-in `@android:style/Theme.DeviceDefault.NoActionBar` (zero AppCompat/Material3 dependency crashes).
- Zero risky `ForegroundService` crash triggers on Android 12/13/14/15; uses safe `WakeLock` + `resumeTimers()`.
- Complete `try/catch` safety around WebView, FileProvider sharing, and Downloads saving.

## Build APK
Open `android-project/` in Android Studio (or push to a new GitHub repo) and run **Build → Build APK(s)**.
