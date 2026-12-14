SMART HOSPITAL MANAGEMENT SYSTEM
================================

Open the project root with VS Code Live Server or run `python -m http.server 5500` from the root folder. Visit http://localhost:5500 to open the public homepage.

Sign Up creates a local demo account. Login opens the existing internal hospital homepage. The main website pages, shared CSS/JavaScript, and images are grouped in frontend/.

The dashboard, account overview, waiting list, emergency page and appointments page now calculate their numbers from saved browser records. The doctor directory is shared by the schedule, booking page, analytics and the local hospital assistant. The assistant can answer about doctors, schedules, departments, appointments and hospital workflows; it redirects unrelated questions and does not diagnose medical conditions. It is a local rule-based helper, not an external AI API.

The separate C++ console patient-management program is in backend/carelink-console/. See backend/README.md for build instructions.

IMPORTANT: The website stores sample records in the current browser only. The C++ program is not connected to the website. This is a university demo, not a production hospital system. Never enter real patient data or passwords used elsewhere.
