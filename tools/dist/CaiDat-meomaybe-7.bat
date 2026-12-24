@echo off
chcp 65001 >nul
title Cai dat meomaybe 7
set "SRC=%~dp0"
set "DEST=%LOCALAPPDATA%\Programs\meomaybe7"
if not exist "%SRC%meomaybe.exe" (
  echo Hay giai nen ca file ZIP ra mot thu muc truoc, roi bam dup lai file nay trong thu muc do.
  pause & exit /b 1
)
if not exist "%SRC%data\themes" (
  echo Thieu thu muc data canh file nay. Hay giai nen lai ca file ZIP.
  pause & exit /b 1
)
tasklist /fi "imagename eq meomaybe-engine.exe" | find /i "meomaybe-engine.exe" >nul && (
  echo meomaybe 6 dang chay. Bam phai bieu tuong meomaybe o khay he thong, chon thoat, roi quay lai day.
  pause
)
if /i "%SRC%"=="%DEST%\" goto shortcut
if exist "%DEST%\meomaybe.exe" (
  echo Dang tat ban cu va tra Windows ve nhu cu...
  "%DEST%\meomaybe.exe" --restore
  taskkill /f /im meomaybe.exe >nul 2>&1
  timeout /t 2 /nobreak >nul
)
echo Dang chep, mat khoang nua phut. Cau hinh va hinh cua ban nam cho khac nen khong bi dung toi.
robocopy "%SRC%data" "%DEST%\data" /mir /njh /njs /ndl /nfl /np >nul
if errorlevel 8 goto failed
robocopy "%SRC%." "%DEST%" /njh /njs /ndl /nfl /np >nul
if errorlevel 8 goto failed
:shortcut
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Get-ChildItem -LiteralPath $env:DEST -Recurse -File | Unblock-File; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'meomaybe 7.lnk')); $s.TargetPath=(Join-Path $env:DEST 'meomaybe.exe'); $s.WorkingDirectory=$env:DEST; $s.Save()"
if errorlevel 1 goto failed
echo Xong. Da tao loi tat "meomaybe 7" ngoai Desktop. Dang mo app...
start "" /d "%DEST%" "%DEST%\meomaybe.exe"
timeout /t 4 >nul
exit /b 0
:failed
echo Cai dat chua xong. Hay tat meomaybe roi chay lai file nay.
pause
exit /b 1
