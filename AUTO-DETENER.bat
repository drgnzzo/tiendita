@echo off
REM Quita la ejecucion automatica cada 5 minutos.
schtasks /delete /tn "TienditaAuto" /f
echo.
echo Listo: ya no se ejecuta sola. Para volver a activarla: AUTO-INSTALAR.bat
timeout /t 10 >nul
exit /b 0
