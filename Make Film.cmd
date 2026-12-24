@echo off
cd /d "%~dp0"
if not exist data mkdir data
docker compose run --build --rm worker npm --prefix /home/node run demo -- minute.json
if errorlevel 1 (
 echo Render failed. Check Docker Desktop and read the error above.
 pause
 exit /b 1
)
start "" "data\latest.mp4"
