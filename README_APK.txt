Blind Tool - Android APK Complete Package (2026 Edition)
Created by Radio Pakistan | Contact/WhatsApp: +92 345 7062350

Files included:
1. index.html          -> Put inside Android Studio: app/src/main/assets/
2. manifest.json       -> Put inside Android Studio: app/src/main/assets/
3. sw.js               -> Put inside Android Studio: app/src/main/assets/
4. AndroidManifest.xml -> Replace app/src/main/AndroidManifest.xml (adds Photos, Videos, PDF/Storage, Mic, Wake Lock & Notification permissions)
5. MainActivity.java   -> Put inside app/src/main/java/com/radiopakistan/blindtool/MainActivity.java

Why Upload wasn't working in APK before:
- Pure HTML/JS cannot request Android OS permissions or open the native file picker inside an Android WebView.
- MainActivity.java fixes BOTH:
  a) Requests ALL required permissions (Photos, Videos, Mic, Storage, Notifications) immediately when the app opens.
  b) Implements WebChromeClient.onShowFileChooser() so:
     - Photo tab opens Gallery / Images directly (image/*, multiple allowed)
     - Video tab opens Videos directly (video/*)
     - PDF tab opens PDF Documents directly (application/pdf)
  c) Enables setDomStorageEnabled(true) so localStorage saves your 4 API keys & PDF notes permanently.
  d) Enables setMediaPlaybackRequiresUserGesture(false) so Audio Part 1 auto-plays immediately.
