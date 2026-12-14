cmake_minimum_required(VERSION 3.16)
project(CareLinkPatientManagement LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(carelink
    main.cpp
    Patient.cpp
    PatientHashTable.cpp
)
