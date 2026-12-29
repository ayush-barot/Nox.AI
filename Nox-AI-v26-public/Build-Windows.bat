@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul || (echo Install Python 3 on Windows first. & exit /b 1)
py -m PyInstaller --version >nul 2>nul || (echo PyInstaller is required. Install it in an isolated Python environment before running this script. & exit /b 1)
py -m PyInstaller --noconfirm --clean --onedir --name Nox --distpath release-windows --workpath build-windows --specpath build-windows --add-data "%CD%\dist;dist" launch_desktop.py
if errorlevel 1 exit /b 1
echo Windows package: release-windows\Nox\Nox.exe
