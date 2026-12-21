@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Instal Node.js 24 dari https://nodejs.org/ dahulu.
  pause
  exit /b 1
)
if not exist "node_modules\@remotion\renderer\package.json" (
  echo Menyiapkan Run Rewind. Proses pertama membutuhkan internet.
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Biarkan jendela ini terbuka selama membuat rekap.
node rewind/server.mjs --open
if errorlevel 1 pause
