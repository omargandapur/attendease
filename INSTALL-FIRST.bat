@echo off
echo ============================================
echo   AttendEase - First Time Setup
echo ============================================
echo.
echo Installing required packages... Please wait.
echo.
call npm install
echo.
echo Initializing database...
call npx drizzle-kit push
echo.
echo Loading student data...
call node seed.cjs
echo.
echo ============================================
echo   SETUP COMPLETE!
echo   Now close this window and double-click
echo   "START-ATTENDANCE.bat" to run the system.
echo ============================================
echo.
pause
