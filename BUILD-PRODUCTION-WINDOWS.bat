@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing project packages...
  call npm install
  if errorlevel 1 goto :error
)
call npm run build
if errorlevel 1 goto :error
echo.
echo Production files are ready in the dist folder.
pause
goto :end
:error
echo.
echo Build failed. Check the error message above.
pause
:end
