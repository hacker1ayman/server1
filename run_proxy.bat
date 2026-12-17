@echo off
cd /d "%~dp0"
set LISTEN_PORT=3333
set TARGET_HOST=pool.supportxmr.com
set TARGET_PORT=3333

:restart
node server.js >> proxy.log 2>&1
echo [%date% %time%] proxy exited, restarting in 5s >> proxy.log
timeout /t 5 /nobreak >nul
goto restart
