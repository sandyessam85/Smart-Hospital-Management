
#include "Patient.h"

Patient::Patient() {
    id = 0;
    name = "";
    age = 0;
    gender = "";
    phone = "";
    disease = "";
}

Patient::Patient(int id, string name, int age,
                 string gender, string phone, string disease) {
    this->id = id;
    this->name = name;
    this->age = age;
    this->gender = gender;
    this->phone = phone;
    this->disease = disease;
}

int Patient::getId() const {
    return id;
}

string Patient::getName() const {
    return name;
}

int Patient::getAge() const {
    return age;
}

string Patient::getGender() const {
    return gender;
}

string Patient::getPhone() const {
    return phone;
}

string Patient::getDisease() const {
    return disease;
}

void Patient::setName(string name) {
    this->name = name;
}

void Patient::setAge(int age) {
    this->age = age;
}

void Patient::setGender(string gender) {
    this->gender = gender;
}

void Patient::setPhone(string phone) {
    this->phone = phone;
}

void Patient::setDisease(string disease) {
    this->disease = disease;
}

void Patient::display() const {
    cout << "\n----------------------------\n";
    cout << "Patient ID: " << id << endl;
    cout << "Name: " << name << endl;
    cout << "Age: " << age << endl;
    cout << "Gender: " << gender << endl;
    cout << "Phone: " << phone << endl;
    cout << "Disease: " << disease << endl;
    cout << "----------------------------\n";
}
