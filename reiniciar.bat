@echo off
echo ========================================
echo   REINICIANDO SERVIDOR SKILLPATH AI
echo ========================================
echo.

echo [1/3] Deteniendo servidor actual...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul

echo [2/3] Limpiando puerto 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":3000" ^| find "LISTENING"') do taskkill /F /PID %%a 2>nul
timeout /t 1 /nobreak >nul

echo [3/3] Iniciando servidor...
echo.
echo ========================================
echo   SERVIDOR INICIADO
echo   URL: http://localhost:3000
echo ========================================
echo.
node server-simple.js
