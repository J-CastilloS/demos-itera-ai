@echo off
echo ========================================
echo   Deployment en AWS Amplify
echo ========================================
echo.
echo App ID: d23cgxbjapz4ov
echo App URL: https://d23cgxbjapz4ov.amplifyapp.com
echo.
echo PASOS PARA COMPLETAR EL DEPLOYMENT:
echo.
echo 1. Ve a: https://console.aws.amazon.com/amplify/home?region=us-east-1#/d23cgxbjapz4ov
echo.
echo 2. Click en "Connect branch"
echo.
echo 3. Selecciona GitHub y autoriza
echo.
echo 4. Selecciona:
echo    - Repository: juancastillo-cpu/demos-itera-ai
echo    - Branch: demo-asistente-capacitacion
echo.
echo 5. En "Environment variables" agrega:
echo    AWS_ACCESS_KEY_ID = AKIA6AZBQZVGPPWBMUHK
echo    AWS_SECRET_ACCESS_KEY = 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
echo    AWS_REGION = us-east-1
echo    PORT = 3000
echo    NODE_ENV = production
echo.
echo 6. Click "Save and deploy"
echo.
echo 7. Espera 5-10 minutos
echo.
echo 8. Tu app estara en: https://demo-asistente-capacitacion.d23cgxbjapz4ov.amplifyapp.com
echo.
echo ========================================
pause
