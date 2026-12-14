
#include "PatientHashTable.h"
#include <iostream>
#include <fstream>
#include <limits>
using namespace std;

PatientHashTable::PatientHashTable() {
}

int PatientHashTable::hashFunction(int id) const {
    return id % TABLE_SIZE;
}

// Add Patient
bool PatientHashTable::addPatient(Patient p) {
    if (searchPatient(p.getId()) != nullptr) {
        cout << "\nPatient ID already exists!\n";
        return false;
    }

    int index = hashFunction(p.getId());
    table[index].push_back(p);

    cout << "\nPatient added successfully!\n";
    return true;
}

// Search Patient
Patient* PatientHashTable::searchPatient(int id) {
    int index = hashFunction(id);

    for (int i = 0; i < (int)table[index].size(); i++) {
        if (table[index][i].getId() == id) {
            return &table[index][i];
        }
    }

    return nullptr;
}

// Delete Patient
bool PatientHashTable::deletePatient(int id) {
    int index = hashFunction(id);

    for (int i = 0; i < (int)table[index].size(); i++) {
        if (table[index][i].getId() == id) {
            table[index].erase(table[index].begin() + i);
            cout << "\nPatient deleted successfully!\n";
            return true;
        }
    }

    cout << "\nPatient not found!\n";
    return false;
}

// Update Patient
bool PatientHashTable::updatePatient(int id) {
    Patient* p = searchPatient(id);

    if (p == nullptr) {
        cout << "\nPatient not found!\n";
        return false;
    }

    string name, gender, phone, disease;
    int age;

    cout << "\nEnter new name: ";
    getline(cin >> ws, name);

    cout << "Enter new age: ";
    cin >> age;

    cout << "Enter new gender: ";
    getline(cin >> ws, gender);

    cout << "Enter new phone: ";
    getline(cin, phone);

    cout << "Enter new disease: ";
    getline(cin, disease);

    p->setName(name);
    p->setAge(age);
    p->setGender(gender);
    p->setPhone(phone);
    p->setDisease(disease);

    cout << "\nPatient updated successfully!\n";
    return true;
}

// Display All Patients
void PatientHashTable::displayAllPatients() {
    bool found = false;

    cout << "\n========== ALL PATIENTS ==========\n";

    for (int i = 0; i < TABLE_SIZE; i++) {
        for (int j = 0; j < (int)table[i].size(); j++) {
            table[i][j].display();
            found = true;
        }
    }

    if (!found) {
        cout << "No patients found!\n";
    }
}

// Save Patients To File
void PatientHashTable::saveToFile(string filename) {
    ofstream file(filename);

    if (!file.is_open()) {
        cout << "\nError opening file!\n";
        return;
    }

    for (int i = 0; i < TABLE_SIZE; i++) {
        for (int j = 0; j < (int)table[i].size(); j++) {
            Patient p = table[i][j];

            file << p.getId() << "|"
                 << p.getName() << "|"
                 << p.getAge() << "|"
                 << p.getGender() << "|"
                 << p.getPhone() << "|"
                 << p.getDisease() << "\n";
        }
    }

    file.close();
    cout << "\nData saved successfully!\n";
}

// Load Patients From File
void PatientHashTable::loadFromFile(string filename) {
    ifstream file(filename);

    if (!file.is_open()) {
        cout << "\nNo saved data file found. Starting empty.\n";
        return;
    }

    string line;

    while (getline(file, line)) {
        try {
            size_t pos = 0;
            string fields[6];

            for (int i = 0; i < 6; i++) {
                pos = line.find('|');

                if (i < 5) {
                    if (pos == string::npos)
                        throw 1;

                    fields[i] = line.substr(0, pos);
                    line.erase(0, pos + 1);
                } else {
                    fields[i] = line;
                }
            }

            int id = stoi(fields[0]);
            int age = stoi(fields[2]);

            Patient p(id, fields[1], age,
                      fields[3], fields[4], fields[5]);

            addPatient(p);

        } catch (...) {
            cout << "Skipping invalid data line.\n";
        }
    }

    file.close();
    cout << "\nData loaded successfully!\n";
}
