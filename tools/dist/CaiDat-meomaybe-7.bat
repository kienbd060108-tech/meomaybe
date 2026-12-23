@echo off
chcp 65001 >nul
title Cai dat meomaybe 7 / Install meomaybe 7

set "SRC_DIR=%~dp0meomaybe"
set "ZIP=%~dp0meomaybe-7.0-Win10-x64.zip"
set "DEST=%LOCALAPPDATA%\Programs\meomaybe7"

if not exist "%SRC_DIR%\meomaybe.exe" (
  if not exist "%ZIP%" (
    echo [Loi / Error] Khong tim thay thu muc "meomaybe" hoac file "meomaybe-7.0-Win10-x64.zip" canh file nay.
    echo Could not find the "meomaybe" folder or "meomaybe-7.0-Win10-x64.zip" next to this installer.
    echo Hay giai nen toan bo file ZIP truoc khi chay! / Please extract the full ZIP archive first!
    pause & exit /b 1
  )
)

tasklist /fi "imagename eq meomaybe-engine.exe" | find /i "meomaybe-engine.exe" >nul && (
  echo meomaybe 6.x dang chay. Hay bam phai bieu tuong meomaybe o khay he thong, chon thoat, roi bam phim bat ky.
  echo meomaybe 6.x is currently running. Please quit it from the system tray, then press any key to continue.
  pause
)

if exist "%DEST%\meomaybe.exe" (
  "%DEST%\meomaybe.exe" --restore >nul 2>&1
  taskkill /f /im meomaybe.exe >nul 2>&1
  timeout /t 2 /nobreak >nul
)

echo Dang cai dat meomaybe 7 vao %DEST%...
echo Installing meomaybe 7 into %DEST%...

if exist "%SRC_DIR%\meomaybe.exe" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; New-Item -ItemType Directory -Force $env:DEST | Out-Null; Copy-Item (Join-Path $env:SRC_DIR '*') $env:DEST -Recurse -Force; Get-ChildItem $env:DEST -Recurse -File | Unblock-File; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'meomaybe 7.lnk')); $s.TargetPath=(Join-Path $env:DEST 'meomaybe.exe'); $s.WorkingDirectory=$env:DEST; $s.Save()"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $t=Join-Path $env:TEMP ('mm7-'+[guid]::NewGuid()); Expand-Archive -LiteralPath $env:ZIP -DestinationPath $t; $inner=Join-Path $t 'meomaybe'; if (-not (Test-Path (Join-Path $inner 'meomaybe.exe'))) { $inner=Join-Path $t 'meomaybe-7.0-Win10-x64\meomaybe' }; New-Item -ItemType Directory -Force $env:DEST | Out-Null; Copy-Item (Join-Path $inner '*') $env:DEST -Recurse -Force; Remove-Item $t -Recurse -Force; Get-ChildItem $env:DEST -Recurse -File | Unblock-File; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'meomaybe 7.lnk')); $s.TargetPath=(Join-Path $env:DEST 'meomaybe.exe'); $s.WorkingDirectory=$env:DEST; $s.Save()"
)

if errorlevel 1 (
  echo Cai dat chua xong. Hay kiem tra quyen ghi thu muc hoac tat phan mem diet virus chan file.
  echo Installation failed. Please check folder permissions or antivirus exclusions.
  pause & exit /b 1
)

echo.
echo Xong! Da tao loi tat "meomaybe 7" ngoai Desktop. Dang mo app...
echo Done! Created "meomaybe 7" shortcut on your Desktop. Launching app...
start "" "%DEST%\meomaybe.exe"
timeout /t 4 >nul
