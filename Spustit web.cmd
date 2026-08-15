@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Web obce Podbrezi - BEZI
cls
echo.
echo   ================================================
echo     WEB OBCE PODBREZI
echo   ================================================
echo.
echo   Za chvili se sam otevre prohlizec.
echo.
echo   Adresa:  http://localhost:8765/
echo.
echo   TOTO OKNO NECHTE OTEVRENE.
echo   Zavrenim okna web vypnete.
echo.
echo   ================================================
echo.

rem Prohlizec otevreme se zpozdenim, az bude server nastartovany.
start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start "" http://localhost:8765/"

python -m http.server 8765 --directory deploy

echo.
echo   Web byl ukoncen.
echo.
echo   Pokud se vyse objevila hlaska "Address already in use",
echo   web uz bezi v jinem okne - staci otevrit adresu
echo   http://localhost:8765/ v prohlizeci.
echo.
pause
