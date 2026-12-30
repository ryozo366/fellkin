@echo off
title FELLKIN - Crown of Albarrow
cd /d "%~dp0"
if not exist "dist\index.html" goto build
:run
where node >nul 2>nul
if %errorlevel%==0 (
  node "tools\serve.mjs" %*
  goto end
)
where py >nul 2>nul
if %errorlevel%==0 (
  py "tools\serve.py" %*
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python "tools\serve.py" %*
  goto end
)
echo Please install Node.js from nodejs.org or Python from python.org, then run this again.
pause
goto end
:build
where npm >nul 2>nul
if not %errorlevel%==0 (
  echo The built game is missing and npm was not found.
  pause
  goto end
)
echo First run: building the game...
call npm install
call npm run build
if exist "dist\index.html" goto run
echo The build did not finish. See the messages above.
pause
:end
