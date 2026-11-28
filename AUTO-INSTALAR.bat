@echo off
REM Programa TIENDITA para que corra solo cada 5 minutos, por detras y sin ventanas. Se hace una sola vez por PC.
setlocal
cd /d "%~dp0"
schtasks /create /tn "TienditaAuto" /sc minute /mo 5 /tr "wscript.exe \"%~dp0_auto_oculto.vbs\"" /f
if errorlevel 1 (
  echo.
  echo No se pudo programar. Cierra esta ventana, haz clic derecho en este archivo y elige "Ejecutar como administrador", o avisa en el chat.
  pause
  exit /b 1
)
echo.
echo LISTO. TIENDITA se ejecutara sola cada 5 minutos, sin ventanas.
echo Para ver como le fue: abre logs\auto_estado.txt
echo Para detenerlo: AUTO-DETENER.bat
timeout /t 12 >nul
exit /b 0
