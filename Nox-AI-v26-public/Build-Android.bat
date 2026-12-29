@echo off
setlocal
cd /d "%~dp0android"
where gradle >nul 2>nul || (echo Install Gradle 8.9 and Android SDK 35 with JDK 17 first. & exit /b 1)
call gradle assembleDebug
if errorlevel 1 exit /b 1
echo Debug APK: app\build\outputs\apk\debug\app-debug.apk
