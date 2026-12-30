# Android v51 testing

Use Android Studio, SDK 35, JDK 17 and Gradle 8.9 with the existing Android project. Build a debug APK for device tests. No store signing keys are included.

The wrapper opens https://nox.devs.surf/ in an isolated WebView profile. Old private Site data and browser cookies do not migrate automatically. Keep a backup in the old browser before changing origins. The system document picker supports user-selected files. Dictation opens the Android speech provider after a separate prompt and appends the result to the draft. Continuous WebView microphone access, camera, background tasks and download handling still need separate implementation and device tests. Try keyboard resize, rotation, returning from the picker, cancellation and file attachments on a device.
