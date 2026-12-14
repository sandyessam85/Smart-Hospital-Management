# C++ patient-management console demo

This folder contains the C++ patient-management program supplied with the project, extracted into readable source files.

## Build and run (Windows with MinGW / g++)

Open a terminal in `backend/carelink-console` and run:

```bash
g++ -std=c++17 -Wall -Wextra main.cpp Patient.cpp PatientHashTable.cpp -o carelink.exe
./carelink.exe
```

On Windows with MinGW/MSYS2 added to PATH, double-click `build-and-run.bat` or run it from Command Prompt. In PowerShell, run `./carelink.exe` after building. You can also open this folder as a CMake project using the included `CMakeLists.txt`.

## Build with Visual Studio

Create a **Console App (C++)** project and add these four files:

- `main.cpp`
- `Patient.cpp` and `Patient.h`
- `PatientHashTable.cpp` and `PatientHashTable.h`

Set the working directory to this folder so `patients.txt` is read and written beside the executable. The program saves and loads records from this text file.

## Important architecture note

This is a separate C++ console program demonstrating a hash table and file handling. The HTML/CSS/JavaScript website is a separate front-end demo that currently stores its sample records in browser `localStorage`. There is no HTTP server, API, shared database, or connection between these two parts in the supplied project. The two parts have deliberately been kept separate rather than pretending they are integrated.

The original ZIP files are preserved in `backend/archives/` as reference copies. The older Visual Studio archive contains a starter/Hello World project and build outputs; it is not the active CareLink console source.
