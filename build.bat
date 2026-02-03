@echo off
echo Building Nikigram EXE...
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

REM Собираем EXE
echo Building executable...
call npm run build

if %ERRORLEVEL% EQU 0 (
    echo.
    echo Build completed successfully!
    echo EXE files are in the 'dist' folder
    echo.
    pause
) else (
    echo.
    echo Build failed!
    echo.
    pause
    exit /b 1
)
