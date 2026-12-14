# Smart Hospital Management System

A university project prototype containing a browser-based hospital workflow demo and a separate C++ patient-management console program.

## Project structure

```text
Smart-Hospital-System/
├── index.html                 # Public homepage (Login / Sign Up)
├── home.html                  # Compatibility redirect to the internal homepage
├── frontend/                  # Existing HTML pages, shared CSS/JS and images
├── backend/
│   ├── carelink-console/      # Active C++ patient-management source
│   ├── archives/              # Original ZIP files kept for reference
│   └── README.md
└── data/                      # Reserved; not currently connected
```

## Run the website

**Recommended (VS Code):** open the project folder, start a local server with Live Server, then open the root `index.html` through that server.

**Alternative (Python):** open a terminal in the project root and run:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500` in your browser.

From the public homepage:

1. Choose **Sign Up** and create a sample account.
2. The site opens the internal hospital homepage after registration.
3. Later, use **Login** with the same email and password.
4. Use **Sign Out** in the top navigation to end the current browser-tab session.

The demo account and application records are stored in this browser only. Analytics start at zero for activity records on a fresh browser profile and update when you add, cancel or complete records. The three doctors already listed on the schedule page are seeded into the demo directory once, so the doctor count starts at three; the patient, appointment, waiting-list and emergency activity counts start at zero. Clear the browser's site data to reset the demo.

The navigation is shared and sticky across the public homepage and all internal pages, including Login, Sign Up and My Account. The account profile name and email come from the account used to sign up or log in. The **Ask Hospital Assistant** widget is available after login: it answers from the saved demo doctors, working days, listed times and current bookings, waiting-list and emergency records. It also explains when an asked-for department is not currently configured.

## Run the C++ program

See [`backend/README.md`](backend/README.md) for the build commands. The C++ program is a separate console application and does not communicate with the website.

## What the website demonstrates

- Patient and doctor management pages.
- Appointment booking and appointment listing.
- A FIFO waiting-list queue.
- Emergency case ordering using a priority queue.
- Live analytics calculated from saved patient, doctor, appointment, waiting-list and emergency records.
- A local hospital assistant that checks the current demo directory and booking records.
- Department search/sort and responsive navigation.

## Important limitations

This is an educational prototype, not a production hospital management system. The website still has no server-side hospital API or shared database. Demo account information and page records are saved locally in the browser. The assistant is a local, rule-based helper (not a connected large language model); it answers using the demo data available in this browser and does not send patient information to an external service. Do not enter real patient details, medical histories, passwords used elsewhere, or other sensitive information. Browser-side login is for demonstrating a user flow only and is not secure authentication.
