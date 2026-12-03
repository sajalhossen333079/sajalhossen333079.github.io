@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing project packages for the first run...
  call npm install
  if errorlevel 1 goto :error
)
call npm run dev
if errorlevel 1 goto :error
goto :end
:error
echo.
echo Something went wrong. Make sure Node.js LTS is installed and try again.
pause
:end
