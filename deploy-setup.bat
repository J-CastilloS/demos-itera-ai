@echo off
echo ========================================
echo   Configurando Deployment en Amplify
echo ========================================
echo.

echo [1/4] Verificando configuracion...
call npm run verify
if %errorlevel% neq 0 (
    echo ERROR: La verificacion fallo
    pause
    exit /b 1
)
echo.

echo [2/4] Agregando archivos al repositorio...
git add .
echo.

echo [3/4] Creando commit...
git commit -m "feat: Configurar deployment en AWS Amplify con CI/CD"
echo.

echo [4/4] Subiendo cambios a GitHub...
git push origin demo-asistente-capacitacion
echo.

echo ========================================
echo   Deployment configurado exitosamente!
echo ========================================
echo.
echo Proximos pasos:
echo 1. Ve a AWS Amplify Console
echo 2. Conecta tu repositorio
echo 3. Selecciona la branch 'demo-asistente-capacitacion'
echo 4. Configura las variables de entorno
echo 5. Inicia el deployment
echo.
echo Lee DEPLOY-AMPLIFY.md para instrucciones detalladas
echo.
pause
