@echo off
echo Starting Nikigram Electron App...
echo.

REM Проверяем наличие Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed or not in PATH
    pause
    exit /b 1
)

REM Устанавливаем зависимости если нужно
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

REM Запускаем приложение
echo Launching Nikigram...
call npm run electron-dev

pause
