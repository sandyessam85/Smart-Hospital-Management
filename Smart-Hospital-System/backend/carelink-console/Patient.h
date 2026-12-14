
#ifndef PATIENT_H
#define PATIENT_H

#include <iostream>
#include <string>
using namespace std;

class Patient {
private:
    int id;
    string name;
    int age;
    string gender;
    string phone;
    string disease;

public:
    Patient();
    Patient(int id, string name, int age,
            string gender, string phone, string disease);

    int getId() const;
    string getName() const;
    int getAge() const;
    string getGender() const;
    string getPhone() const;
    string getDisease() const;

    void setName(string name);
    void setAge(int age);
    void setGender(string gender);
    void setPhone(string phone);
    void setDisease(string disease);

    void display() const;
};

#endif
