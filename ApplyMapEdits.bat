@echo off
setlocal
cd /d "%~dp0"
set "MAPFILE=%~1"
if not defined MAPFILE set /p "MAPFILE=Enter the full path to AZULIKE_MapEdits.json: "
set "MAPFILE=%MAPFILE:"=%"
if not defined MAPFILE goto end
node tools\map-editor\apply.js "%MAPFILE%"
if errorlevel 1 echo Update failed. Check the error above.
:end
pause
