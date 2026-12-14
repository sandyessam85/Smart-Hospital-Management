
#ifndef PATIENTHASHTABLE_H
#define PATIENTHASHTABLE_H

#include "Patient.h"
#include <vector>
#include <string>
using namespace std;

class PatientHashTable {
private:
    static const int TABLE_SIZE = 10;

    vector<Patient> table[TABLE_SIZE];

    int hashFunction(int id) const;

public:
    PatientHashTable();

    bool addPatient(Patient p);
    Patient* searchPatient(int id);
    bool deletePatient(int id);
    bool updatePatient(int id);
    void displayAllPatients();

    void saveToFile(string filename);
    void loadFromFile(string filename);
};

#endif
