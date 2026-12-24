# Blind Tool Reader v2.0 — APK Project

**App Name:** `Blind Tool Reader`
**Package Name (Application ID):** `com.blindtool.reader`
**Developer Username:** `blindtool_dev`

## What's New in v2.0
1. **More Options (`⋮ More Options`)** button in the top bar (API keys removed from main screen).
2. **6 Gemini API Key Slots** (auto-rotates on 429/401/403) + **2 OpenRouter API Key Slots**.
3. **Smart Routing:** When both OpenRouter & Gemini keys are saved, **OpenRouter** extracts text from PDFs while **Gemini** handles photos, videos, audio (TTS), and Copilot.
4. **Live Model Selector & Fetcher:** Updated current models + **Fetch Live Models from Gemini** button to permanently avoid `404` errors (`gemini-2.5-flash-preview-09-2025` retired).
5. **Merge All Audio Parts:** Download & share ALL ready audio parts merged into **one single `.wav` file** (`blind_tool_full_audio.wav`).
6. **Fixed APK Audio Sharing:** Native Android `FileProvider` + `Intent.ACTION_SEND` via `Android.shareBase64(...)`.
7. **Hide to Background:** Top bar & audio player `Hide` button calls `moveTaskToBack(true)` in APK so audio keeps playing in background (with `MediaSession` controls).
8. **Save PDF Progress & Audio Library:** Resume saved PDF readings and replay/download/share saved audio files stored in `IndexedDB`.
9. **About, How to Use & Feedback:** Hidden developer contact number opens inside an edit box for WhatsApp or SMS feedback.

## How to Build the APK
### Option A: Android Studio (Recommended — Full Native Sharing & Background Audio)
1. Open **Android Studio**.
2. Click **Open** and select the `android-project/` folder.
3. Let Gradle sync (requires internet once).
4. Go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Find your APK at `app/build/outputs/apk/debug/app-debug.apk`.

### Option B: Quick HTML-to-APK Tools (WebIntoApp / Website 2 APK)
- Use `blind-tool-app.html` from the root of this ZIP.
- Set App Name: `Blind Tool Reader`
- Set Package Name: `com.blindtool.reader`
