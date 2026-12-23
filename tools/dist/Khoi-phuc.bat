@echo off
chcp 65001 >nul
rem Tra taskbar, hinh nen va cac cua so ve nhu cu. Khong xoa cau hinh hay hinh cua ban.
cd /d "%~dp0"
taskkill /im meomaybe.exe >nul 2>&1
timeout /t 3 /nobreak >nul
taskkill /f /im meomaybe.exe >nul 2>&1
start "" /wait meomaybe.exe --restore
echo Da tra Windows ve nhu cu. Neu taskbar van la, bam phim bat ky de khoi dong lai Explorer, hoac dong cua so nay.
pause >nul
taskkill /f /im explorer.exe >nul 2>&1
start explorer.exe
