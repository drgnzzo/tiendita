@echo off
cd /d "%~dp0"
echo Restaurando relevo\BITACORA.md desde Git...
git checkout HEAD -- relevo/BITACORA.md
if errorlevel 1 (echo [ERROR] No se pudo restaurar.) else (echo [OK] Bitacora restaurada. Ahora corre TIENDITA.bat.)
pause
