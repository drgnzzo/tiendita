@echo off
REM Corre solo, cada 5 minutos, por detras (lo programa AUTO-INSTALAR.bat). Sin ventanas ni preguntas.
REM Solo publica si hay algo nuevo, si no hay otra ejecucion en curso y si nadie esta editando justo ahora.
setlocal enabledelayedexpansion
cd /d "%~dp0"
if not exist logs mkdir logs
set "AUTOLOG=logs\auto.log"
set "ESTADO=logs\auto_estado.txt"
>"logs\auto_vivo.txt" echo %date% %time%

REM 1) Otra ejecucion en curso (candado fresco, menos de 15 minutos)
if exist "logs\auto.lock" (
  powershell -NoProfile -Command "if(((Get-Date)-(Get-Item 'logs\auto.lock').LastWriteTime).TotalMinutes -lt 15){exit 1}else{exit 0}"
  if errorlevel 1 exit /b 0
)
REM 2) Git ocupado o TIENDITA.bat abierto a mano
if exist ".git\index.lock" exit /b 0
if exist ".git\HEAD.lock" exit /b 0
powershell -NoProfile -Command "if(Get-Process cmd -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'TIENDITA' }){exit 1}else{exit 0}"
if errorlevel 1 exit /b 0
REM 3) Hay algo que publicar?
set "CAMBIOS=0"
for /f %%N in ('git status --porcelain 2^>nul ^| find /c /v ""') do set "CAMBIOS=%%N"
set "ADELANTE=0"
for /f %%N in ('git rev-list --count origin/main..HEAD 2^>nul') do set "ADELANTE=%%N"
git fetch -q origin main >nul 2>&1
set "ATRAS=0"
for /f %%N in ('git rev-list --count HEAD..origin/main 2^>nul') do set "ATRAS=%%N"
if "!CAMBIOS!"=="0" if "!ADELANTE!"=="0" if "!ATRAS!"=="0" exit /b 0
REM 4) Alguien guardo un archivo hace menos de 60 segundos: espera a la siguiente vuelta
powershell -NoProfile -Command "$r=Get-ChildItem -Recurse -File -Include *.js,*.html,*.css,*.gs,*.md,*.json docs,apps-script,tests,relevo,ESTADO.md -ErrorAction SilentlyContinue | Where-Object { ((Get-Date)-$_.LastWriteTime).TotalSeconds -lt 60 }; if($r){exit 1}else{exit 0}"
if errorlevel 1 exit /b 0
REM 5) Si ya fallo con exactamente este estado, no reintentar hasta que algo cambie
set "HUELLA="
for /f %%H in ('git rev-parse HEAD 2^>nul') do set "HUELLA=%%H"
set "HUELLA=!HUELLA!-!CAMBIOS!-!ADELANTE!-!ATRAS!"
if exist "logs\auto_fallo.txt" (
  set /p PREVIA=<"logs\auto_fallo.txt"
  if "!PREVIA!"=="!HUELLA!" exit /b 0
)

echo %date% %time% > "logs\auto.lock"
>>"%AUTOLOG%" echo ===== %date% %time% inicio =====
set "TND_SIN_PAUSA=1"
call "%~dp0TIENDITA.bat" subir <nul >>"%AUTOLOG%" 2>&1
set "RC=!errorlevel!"
if "!RC!"=="0" (
  >"%ESTADO%" echo OK %date% %time%
  if exist "logs\auto_fallo.txt" del /q "logs\auto_fallo.txt"
) else (
  >"%ESTADO%" echo FALLO %date% %time% codigo !RC!. Mira logs\ultimo_subir.log
  >"logs\auto_fallo.txt" echo !HUELLA!
)
>>"%AUTOLOG%" echo ===== fin codigo !RC! =====
del /q "logs\auto.lock" >nul 2>&1
exit /b !RC!
