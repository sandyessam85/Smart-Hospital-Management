
#include <iostream>
#include <limits>
#include "Patient.h"
#include "PatientHashTable.h"

using namespace std;

int main() {

    PatientHashTable hospital;

    // Load saved data when program starts
    hospital.loadFromFile("patients.txt");

    int choice;

    do {
        cout << "\n=================================\n";
        cout << "       CARELINK HOSPITAL\n";
        cout << "    PATIENT MANAGEMENT SYSTEM\n";
        cout << "=================================\n";

        cout << "1. Add New Patient\n";
        cout << "2. Display All Patients\n";
        cout << "3. Search Patient\n";
        cout << "4. Update Patient\n";
        cout << "5. Delete Patient\n";
        cout << "6. Save Data\n";
        cout << "0. Exit\n";

        cout << "=================================\n";
        cout << "Enter your choice: ";

        if (!(cin >> choice)) {
            cout << "\nInvalid input! Enter a number.\n";
            cin.clear();
            cin.ignore(numeric_limits<streamsize>::max(), '\n');
            continue;
        }

        switch (choice) {

        case 1: {
            int id, age;
            string name, gender, phone, disease;

            cout << "\nEnter Patient ID: ";
            cin >> id;

            if (id <= 0) {
                cout << "ID must be a positive number!\n";
                break;
            }

            cout << "Enter Patient Name: ";
            getline(cin >> ws, name);

            cout << "Enter Patient Age: ";
            cin >> age;

            if (age <= 0) {
                cout << "Age must be positive!\n";
                break;
            }

            cout << "Enter Patient Gender: ";
            getline(cin >> ws, gender);

            cout << "Enter Patient Phone: ";
            getline(cin, phone);

            cout << "Enter Patient Disease: ";
            getline(cin, disease);

            Patient p(id, name, age, gender, phone, disease);

            hospital.addPatient(p);
            break;
        }

        case 2:
            hospital.displayAllPatients();
            break;

        case 3: {
            int id;

            cout << "\nEnter Patient ID to search: ";
            cin >> id;

            Patient* p = hospital.searchPatient(id);

            if (p != nullptr) {
                cout << "\nPatient found!\n";
                p->display();
            } else {
                cout << "\nPatient not found!\n";
            }

            break;
        }

        case 4: {
            int id;

            cout << "\nEnter Patient ID to update: ";
            cin >> id;

            hospital.updatePatient(id);
            break;
        }

        case 5: {
            int id;

            cout << "\nEnter Patient ID to delete: ";
            cin >> id;

            hospital.deletePatient(id);
            break;
        }

        case 6:
            hospital.saveToFile("patients.txt");
            break;

        case 0:
            hospital.saveToFile("patients.txt");
            cout << "\nThank you for using CARELINK!\n";
            cout << "Goodbye!\n";
            break;

        default:
            cout << "\nInvalid choice! Please try again.\n";
        }

    } while (choice != 0);

    return 0;
}
