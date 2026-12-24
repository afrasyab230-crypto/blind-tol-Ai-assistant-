# Blind Tool Reader v1.1 (Crash-Fixed Safe APK Build)

- **App Name:** `Blind Tool Reader`
- **Package Name:** `com.blindtool.reader`
- **Version:** `1.1` (`versionCode 11`)
- **Username:** `blindtool_dev`

## What Was Fixed in v1.1
- Fixed **"keeps stopping"** crash on Android 12/13/14/15 caused by strict ForegroundService & Material3 theme rules.
- Added safe `Theme.AppCompat.NoActionBar` theme (`res/values/styles.xml`) + `try/catch` protection around `BackgroundKeepAliveService`, `FileProvider`, `WebView`, and `WakeLock`.
- Set `targetSdk 34` for maximum stability across Android devices.
- Kept all features: More Options (6 Gemini + 2 OpenRouter keys), smart PDF routing, live model fetcher (no 404), clean 16-bit PCM audio merging (no glitch/pop), detailed Urdu video description, background keep-alive, saved PDF progress & IndexedDB audio library, and hidden-number feedback box.
