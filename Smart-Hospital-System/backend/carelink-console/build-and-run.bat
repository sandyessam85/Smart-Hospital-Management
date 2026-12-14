@echo off
cd /d "%~dp0"
where g++ >nul 2>nul
if errorlevel 1 (
    echo g++ was not found. Install MinGW-w64 or MSYS2 and add g++ to PATH.
    pause
    exit /b 1
)
g++ -std=c++17 -Wall -Wextra main.cpp Patient.cpp PatientHashTable.cpp -o carelink.exe
if errorlevel 1 (
    echo Build failed. Check the compiler messages above.
    pause
    exit /b 1
)
carelink.exe
pause
