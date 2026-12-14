/*
 * SMART HOSPITAL - FRONT-END INTERACTIONS
 * Vanilla JavaScript + browser localStorage.
 *
 * Data Structures demonstrated in this project:
 * 1) Array: stores patient, doctor and appointment records.
 * 2) Map: fast patient lookup by Patient ID.
 * 3) Queue (FIFO): waiting-list patients are served in arrival order.
 * 4) Priority Queue: emergency cases are ordered by medical priority.
 *
 * This is a front-end learning demo. localStorage keeps demo data in this
 * browser only; it is not a secure hospital database or a real backend.
 */

"use strict";

(() => {
    const STORAGE = {
        patients: "smartHospital_patients",
        doctors: "smartHospital_doctors",
        waiting: "smartHospital_waitingQueue",
        emergencies: "smartHospital_emergencyQueue",
        appointments: "smartHospital_appointments"
    };

    const readData = (key) => {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (error) {
            console.warn("Could not read saved demo data:", error);
            return [];
        }
    };

    const saveData = (key, value) => {
        localStorage.setItem(key, JSON.stringify(value));
        // Every successful record change immediately refreshes visible counters.
        refreshLiveStats();
    };

    const clean = (value) => String(value ?? "").trim();

    function showToast(message, type = "success") {
        let toast = document.querySelector(".hospital-toast");

        if (!toast) {
            toast = document.createElement("div");
            toast.className = "hospital-toast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.className = `hospital-toast show ${type}`;

        clearTimeout(showToast.timer);
        showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
    }

    function formValues(form) {
        return Array.from(form.querySelectorAll("input, select, textarea"))
            .filter((field) => field.type !== "button" && field.type !== "submit")
            .map((field) => clean(field.value));
    }

    function formIsValid(form) {
        if (!form.checkValidity()) {
            form.reportValidity();
            return false;
        }
        return true;
    }

    function getTableBody(sectionSelector) {
        return document.querySelector(`${sectionSelector} tbody`);
    }

    function addEmptyMessage(tbody, columns, message) {
        if (!tbody || tbody.querySelector("tr")) return;
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = columns;
        cell.className = "js-empty-state";
        cell.textContent = message;
        row.appendChild(cell);
        tbody.appendChild(row);
    }

    /* Map-based patient lookup: Map gives direct key-based access. */
    function createPatientIndex() {
        const index = new Map();
        readData(STORAGE.patients).forEach((patient) => {
            index.set(patient.id.toLowerCase(), patient);
        });
        return index;
    }

    /* Queue: first patient added is the first patient called (FIFO). */
    class PatientQueue {
        constructor(items = []) {
            this.items = items;
        }

        enqueue(patient) {
            this.items.push(patient);
        }

        dequeue() {
            return this.items.length ? this.items.shift() : null;
        }

        get size() {
            return this.items.length;
        }
    }

    /* Binary Heap Priority Queue: lower number means higher urgency. */
    class EmergencyPriorityQueue {
        constructor(items = []) {
            this.heap = [];
            items.forEach((caseItem) => this.enqueue(caseItem));
        }

        priorityValue(caseItem) {
            const levels = { Critical: 1, Urgent: 2, Normal: 3 };
            return levels[caseItem.priority] || 4;
        }

        hasHigherPriority(first, second) {
            const levelDifference =
                this.priorityValue(first) - this.priorityValue(second);

            if (levelDifference !== 0) {
                return levelDifference < 0;
            }

            return first.createdAt < second.createdAt;
        }

        enqueue(caseItem) {
            this.heap.push(caseItem);
            this.bubbleUp(this.heap.length - 1);
        }

        bubbleUp(index) {
            while (index > 0) {
                const parentIndex = Math.floor((index - 1) / 2);

                if (!this.hasHigherPriority(this.heap[index], this.heap[parentIndex])) {
                    break;
                }

                [this.heap[index], this.heap[parentIndex]] =
                    [this.heap[parentIndex], this.heap[index]];

                index = parentIndex;
            }
        }

        dequeue() {
            if (this.heap.length === 0) return null;
            if (this.heap.length === 1) return this.heap.pop();

            const highestPriorityCase = this.heap[0];
            this.heap[0] = this.heap.pop();
            this.bubbleDown(0);
            return highestPriorityCase;
        }

        bubbleDown(index) {
            const length = this.heap.length;

            while (true) {
                const leftChild = (2 * index) + 1;
                const rightChild = (2 * index) + 2;
                let highest = index;

                if (leftChild < length &&
                    this.hasHigherPriority(this.heap[leftChild], this.heap[highest])) {
                    highest = leftChild;
                }

                if (rightChild < length &&
                    this.hasHigherPriority(this.heap[rightChild], this.heap[highest])) {
                    highest = rightChild;
                }

                if (highest === index) break;

                [this.heap[index], this.heap[highest]] =
                    [this.heap[highest], this.heap[index]];

                index = highest;
            }
        }

        toArray() {
            return [...this.heap].sort((a, b) => {
                const difference = this.priorityValue(a) - this.priorityValue(b);
                return difference || a.createdAt - b.createdAt;
            });
        }

        get size() {
            return this.heap.length;
        }
    }


    // Demo authentication is stored in this browser only; it is not server-side security.
    const AUTH_STORAGE = {
        users: "smartHospital_demoUsers",
        session: "smartHospital_demoSession"
    };

    // The three doctors shown on the original schedule page are the initial demo directory.
    // They are saved once so lists, analytics, booking and the assistant use the same records.
    const DEFAULT_DOCTORS = [
        { id: "D001", name: "Dr. Sandy Essam", department: "Cardiology", phone: "", days: "Saturday, Monday, Wednesday", time: "10:00 AM, 11:00 AM, 12:30 PM", createdAt: Date.now(), isDefault: true },
        { id: "D002", name: "Dr. Ziad Ahmed", department: "Dentistry", phone: "", days: "Sunday, Tuesday, Thursday", time: "09:00 AM, 10:30 AM, 01:00 PM", createdAt: Date.now(), isDefault: true },
        { id: "D003", name: "Dr. Selvia Gerges", department: "Neurology", phone: "", days: "Monday, Wednesday, Friday", time: "11:00 AM, 01:30 PM, 03:00 PM", createdAt: Date.now(), isDefault: true }
    ];

    function initializeHospitalData() {
        // Version the initial doctor directory so an upgrade can add the original schedule
        // records once without overwriting doctor records created by the student.
        const directoryVersion = localStorage.getItem("smartHospital_directoryVersion");
        if (directoryVersion !== "2") {
            const savedDoctors = readData(STORAGE.doctors);
            const doctorIds = new Set(savedDoctors.map((doctor) => clean(doctor.id).toLowerCase()));
            const missingDefaults = DEFAULT_DOCTORS.filter((doctor) => !doctorIds.has(doctor.id.toLowerCase()));
            localStorage.setItem(STORAGE.doctors, JSON.stringify([...savedDoctors, ...missingDefaults]));
            localStorage.setItem("smartHospital_directoryVersion", "2");
        }

        // Give older bookings stable IDs and a default status for row actions and analytics.
        const savedAppointments = readData(STORAGE.appointments);
        let changed = false;
        savedAppointments.forEach((appointment, index) => {
            if (!appointment.id) { appointment.id = `APT-LEGACY-${index + 1}`; changed = true; }
            if (!appointment.status) { appointment.status = "Pending"; changed = true; }
        });
        if (changed) localStorage.setItem(STORAGE.appointments, JSON.stringify(savedAppointments));
    }

    function getCurrentUser() {
        return getDemoSession();
    }

    function sameText(first, second) {
        return clean(first).toLowerCase() === clean(second).toLowerCase();
    }

    function getUserAppointments() {
        const session = getCurrentUser();
        if (!session) return [];
        return readData(STORAGE.appointments).filter((appointment) =>
            appointment.bookedBy === session.email ||
            (!appointment.bookedBy && sameText(appointment.patient, session.name))
        );
    }

    function dateIsUpcoming(appointment) {
        if (["Completed", "Cancelled"].includes(appointment.status)) return false;
        if (!appointment.date) return true;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const appointmentDate = new Date(`${appointment.date}T00:00:00`);
        return !Number.isNaN(appointmentDate.getTime()) && appointmentDate >= today;
    }

    function setStat(selector, value) {
        document.querySelectorAll(selector).forEach((element) => {
            element.textContent = String(Math.max(0, Number(value) || 0));
        });
    }

    function refreshLiveStats() {
        const patients = readData(STORAGE.patients);
        const doctors = readData(STORAGE.doctors);
        const appointments = readData(STORAGE.appointments);
        const emergencies = readData(STORAGE.emergencies);
        const waiting = readData(STORAGE.waiting);
        const myAppointments = getUserAppointments();

        setStat('[data-dashboard-stat="patients"]', patients.length);
        setStat('[data-dashboard-stat="doctors"]', doctors.length);
        setStat('[data-dashboard-stat="appointments"]', appointments.filter((item) => item.status !== "Cancelled").length);
        setStat('[data-dashboard-stat="emergencies"]', emergencies.filter((item) => item.status !== "Completed").length);

        setStat('[data-emergency-stat="total"]', emergencies.length);
        setStat('[data-emergency-stat="waiting"]', emergencies.filter((item) => (item.status || "Waiting") === "Waiting").length);
        setStat('[data-emergency-stat="completed"]', emergencies.filter((item) => item.status === "Completed").length);

        setStat('[data-waiting-stat="total"]', waiting.length);
        setStat('[data-waiting-stat="waiting"]', waiting.filter((item) => (item.status || "Waiting") === "Waiting").length);
        setStat('[data-waiting-stat="consultation"]', waiting.filter((item) => item.status === "In Consultation").length);

        setStat('[data-appointments-stat="total"]', myAppointments.length);
        setStat('[data-appointments-stat="upcoming"]', myAppointments.filter(dateIsUpcoming).length);
        setStat('[data-appointments-stat="completed"]', myAppointments.filter((item) => item.status === "Completed").length);

        const completedVisits = myAppointments.filter((item) => item.status === "Completed");
        setStat('[data-account-stat="visits"]', completedVisits.length);
        setStat('[data-account-stat="upcoming"]', myAppointments.filter(dateIsUpcoming).length);
        setStat('[data-account-stat="doctors"]', new Set(completedVisits.map((item) => item.doctor)).size);
        // No report-generation page exists in this version, so the truthful count is zero.
        setStat('[data-account-stat="reports"]', 0);
    }

    function initializeAccountPage() {
        const session = getCurrentUser();
        if (!session || !document.querySelector("#account")) return;

        const name = document.querySelector("[data-account-name]");
        const email = document.querySelector("[data-account-email]");
        const phone = document.querySelector("[data-account-phone]");
        if (name) name.textContent = session.name || "Hospital Member";
        if (email) email.textContent = session.email || "—";

        const account = readData(AUTH_STORAGE.users).find((user) => user.email === session.email);
        if (phone) phone.textContent = account?.phone || "Not provided";

        const history = document.querySelector("[data-account-history]");
        const nextBox = document.querySelector("[data-account-next]");
        const appointments = getUserAppointments().sort((a, b) =>
            `${b.date || ""} ${b.time || ""}`.localeCompare(`${a.date || ""} ${a.time || ""}`)
        );

        if (history) {
            history.replaceChildren();
            if (!appointments.length) {
                const row = history.insertRow();
                const cell = row.insertCell();
                cell.colSpan = 4;
                cell.className = "js-empty-state";
                cell.textContent = "No appointments have been booked from this account yet.";
            } else {
                appointments.forEach((item) => {
                    const row = history.insertRow();
                    [item.date || "—", item.department || "—", item.doctor || "—", item.status || "Pending"]
                        .forEach((value) => row.insertCell().textContent = value);
                });
            }
        }

        if (nextBox) {
            nextBox.replaceChildren();
            const next = appointments.filter(dateIsUpcoming)
                .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
            const paragraph = document.createElement("p");
            paragraph.textContent = next
                ? `Department: ${next.department} · Doctor: ${next.doctor} · Date: ${next.date} · Time: ${next.time}`
                : "No upcoming appointments yet.";
            nextBox.appendChild(paragraph);
        }
    }

    function initializeAppointmentsPage() {
        const table = document.querySelector("[data-appointments-table]");
        if (!table) return;

        const render = () => {
            table.replaceChildren();
            const appointments = getUserAppointments().sort((a, b) =>
                `${a.date || ""} ${a.time || ""}`.localeCompare(`${b.date || ""} ${b.time || ""}`)
            );

            if (!appointments.length) {
                const row = table.insertRow();
                const cell = row.insertCell();
                cell.colSpan = 6;
                cell.className = "js-empty-state";
                cell.textContent = "No appointments yet. Use Book Appointment to create your first booking.";
                refreshLiveStats();
                return;
            }

            appointments.forEach((appointment) => {
                const row = table.insertRow();
                [appointment.doctor, appointment.department, appointment.date, appointment.time]
                    .forEach((value) => row.insertCell().textContent = value || "—");

                const statusCell = row.insertCell();
                const status = document.createElement("span");
                status.className = `badge ${appointment.status === "Completed" ? "bg-success" : appointment.status === "Cancelled" ? "bg-secondary" : "bg-warning text-dark"}`;
                status.textContent = appointment.status || "Pending";
                statusCell.appendChild(status);

                const actionCell = row.insertCell();
                if (!['Completed', 'Cancelled'].includes(appointment.status)) {
                    const cancel = document.createElement("button");
                    cancel.type = "button";
                    cancel.className = "btn btn-outline-danger btn-sm";
                    cancel.textContent = "Cancel";
                    cancel.addEventListener("click", () => {
                        const all = readData(STORAGE.appointments);
                        const record = all.find((item) => item.id === appointment.id);
                        if (record) record.status = "Cancelled";
                        saveData(STORAGE.appointments, all);
                        render();
                        showToast("Appointment cancelled.");
                    });
                    actionCell.appendChild(cancel);

                    const complete = document.createElement("button");
                    complete.type = "button";
                    complete.className = "btn btn-outline-success btn-sm ms-1";
                    complete.textContent = "Mark Complete";
                    complete.addEventListener("click", () => {
                        const all = readData(STORAGE.appointments);
                        const record = all.find((item) => item.id === appointment.id);
                        if (record) record.status = "Completed";
                        saveData(STORAGE.appointments, all);
                        render();
                        showToast("Appointment marked as completed.");
                    });
                    actionCell.appendChild(complete);
                } else {
                    actionCell.textContent = "—";
                }
            });
            refreshLiveStats();
        };

        render();
    }

    function getDemoSession() {
        try {
            const savedSession = sessionStorage.getItem(AUTH_STORAGE.session)
                || localStorage.getItem(AUTH_STORAGE.session);
            return JSON.parse(savedSession) || null;
        } catch (error) {
            console.warn("Could not read the demo session:", error);
            return null;
        }
    }

    // Protect the internal pages from opening before a demo user signs in.
    function setupDemoAccess() {
        const currentPage = location.pathname.split("/").pop() || "home.html";
        const publicPages = ["login.html", "signup.html"];

        if (publicPages.includes(currentPage)) return true;

        const session = getDemoSession();
        if (!session || !session.email) {
            location.replace("login.html?notice=login-required");
            return false;
        }

        return true;
    }

    // Handle the sign-up and sign-in forms using demo records in localStorage.
    function setupDemoAuthentication() {
        const signupForm = document.querySelector("#signupForm");
        if (signupForm) {
            signupForm.addEventListener("submit", (event) => {
                event.preventDefault();
                if (!formIsValid(signupForm)) return;

                const name = clean(signupForm.querySelector('[name="fullName"]')?.value);
                const email = clean(signupForm.querySelector('[name="email"]')?.value).toLowerCase();
                const phone = clean(signupForm.querySelector('[name="phone"]')?.value);
                const password = signupForm.querySelector('[name="password"]')?.value || "";
                const confirmPassword = signupForm.querySelector('[name="confirmPassword"]')?.value || "";

                if (password.length < 6) {
                    showToast("Password must contain at least 6 characters.", "warning");
                    return;
                }

                if (password !== confirmPassword) {
                    showToast("The password confirmation does not match.", "warning");
                    return;
                }

                const users = readData(AUTH_STORAGE.users);
                if (users.some((user) => user.email === email)) {
                    showToast("An account with this email already exists. Please log in.", "warning");
                    return;
                }

                // Passwords are stored only for this classroom demo. Never use real credentials here.
                users.push({ name, email, phone, password, createdAt: Date.now() });
                saveData(AUTH_STORAGE.users, users);
                sessionStorage.setItem(AUTH_STORAGE.session, JSON.stringify({ name, email, signedInAt: Date.now() }));
                location.href = "home.html#home";
            });
        }

        const loginForm = document.querySelector("#loginForm");
        if (loginForm) {
            loginForm.addEventListener("submit", (event) => {
                event.preventDefault();
                if (!formIsValid(loginForm)) return;

                const email = clean(loginForm.querySelector('[name="email"]')?.value).toLowerCase();
                const password = loginForm.querySelector('[name="password"]')?.value || "";
                const users = readData(AUTH_STORAGE.users);
                const matchedUser = users.find((user) => user.email === email && user.password === password);

                if (!matchedUser) {
                    showToast("Email or password is incorrect. Create a demo account first if needed.", "error");
                    return;
                }

                const sessionData = JSON.stringify({
                    name: matchedUser.name,
                    email: matchedUser.email,
                    signedInAt: Date.now()
                });
                const rememberMe = loginForm.querySelector("#remember")?.checked;
                if (rememberMe) {
                    localStorage.setItem(AUTH_STORAGE.session, sessionData);
                    sessionStorage.removeItem(AUTH_STORAGE.session);
                } else {
                    sessionStorage.setItem(AUTH_STORAGE.session, sessionData);
                    localStorage.removeItem(AUTH_STORAGE.session);
                }
                location.href = "home.html#home";
            });
        }

        // Event delegation also catches the Sign Out link created later by the shared navigation.
        document.addEventListener("click", (event) => {
            const signOutLink = event.target.closest("[data-sign-out]");
            if (!signOutLink) return;
            event.preventDefault();
            // Sign Out clears only the current tab's demo session, not the saved demo records.
            sessionStorage.removeItem(AUTH_STORAGE.session);
            localStorage.removeItem(AUTH_STORAGE.session);
            location.href = "login.html";
        });
    }

    function setupVisualEffects() {
        const pageBlocks = document.querySelectorAll(
            ".card, .account-stat, .account-profile, .account-history, " +
            ".booking-card, .success-card, .waiting-stat, .waiting-box, " +
            ".department-card, .doctor-card, .emergency-stat, .emergency-box, " +
            ".patients-box, .patient-action-card, .doctor-management-box"
        );

        pageBlocks.forEach((element) => element.classList.add("js-reveal"));

        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });

            pageBlocks.forEach((element) => observer.observe(element));
        } else {
            pageBlocks.forEach((element) => element.classList.add("is-visible"));
        }

        // Keep reveal animations simple on every page.
        document.querySelectorAll(".site-navbar .nav-link").forEach((link) => {
            const target = (link.getAttribute("href") || "").split("#")[0];
            const current = location.pathname.split("/").pop() || "home.html";
            if (target && target === current) link.classList.add("active");
        });
    }

    // Build one navigation bar and reuse it across all HTML pages.
    function setupSiteNavigation() {
        const mount = document.querySelector("#site-navigation");
        if (!mount || mount.dataset.ready === "true") return;

        const currentPage = location.pathname.split("/").pop() || "home.html";
        const session = getDemoSession();
        const isAuthPage = ["login.html", "signup.html"].includes(currentPage);

        const internalLinks = `
            <li class="nav-item"><a class="nav-link" href="home.html#home" data-nav-page="home">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="doctors-schedule.html#doctors-schedule" data-nav-page="doctors">Doctors</a></li>
            <li class="nav-item"><a class="nav-link" href="departments.html#departments-page" data-nav-page="departments">Departments</a></li>
            <li class="nav-item"><a class="nav-link" href="booking.html#booking" data-nav-page="booking">Book Appointment</a></li>
            <li class="nav-item"><a class="nav-link" href="my-appointments.html#my-appointments" data-nav-page="appointments">Appointments</a></li>
            <li class="nav-item"><a class="nav-link" href="emergency.html#emergency-management" data-nav-page="emergency">Emergency</a></li>
            <li class="nav-item"><a class="nav-link" href="dashboard.html" data-nav-page="dashboard">Dashboard</a></li>
            <li class="nav-item"><a class="nav-link" href="account.html#account" data-nav-page="account"><i class="bi bi-person-circle"></i> My Account</a></li>
            <li class="nav-item"><a class="nav-link nav-sign-out" href="login.html" data-sign-out><i class="bi bi-box-arrow-right"></i> Sign Out</a></li>`;

        const guestLinks = `
            <li class="nav-item"><a class="nav-link" href="../index.html">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="login.html" data-guest-login>Login</a></li>
            <li class="nav-item"><a class="nav-link" href="signup.html" data-guest-signup>Sign Up</a></li>`;

        mount.innerHTML = `
            <nav class="navbar navbar-expand-xl site-navbar" aria-label="Main navigation">
                <div class="container-fluid">
                    <a class="navbar-brand" href="${session ? "home.html#home" : "../index.html"}">
                        <span class="brand-mark"><i class="bi bi-hospital"></i></span>
                        <span class="brand-text">Smart Hospital<small>MANAGEMENT SYSTEM</small></span>
                    </a>
                    <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
                            data-bs-target="#siteNavigationMenu" aria-controls="siteNavigationMenu"
                            aria-expanded="false" aria-label="Toggle navigation">
                        <span class="navbar-toggler-icon"></span>
                    </button>
                    <div class="collapse navbar-collapse" id="siteNavigationMenu">
                        <ul class="navbar-nav">
                            ${session && !isAuthPage ? internalLinks : guestLinks}
                        </ul>
                        <span class="navbar-status">${session && !isAuthPage ? "DEMO MODE" : "WELCOME"}</span>
                    </div>
                </div>
            </nav>`;

        mount.dataset.ready = "true";
        const pageGroups = {
            "home.html": "home", "doctors-schedule.html": "doctors",
            "departments.html": "departments", "booking.html": "booking",
            "booking-success.html": "booking", "my-appointments.html": "appointments",
            "emergency.html": "emergency", "dashboard.html": "dashboard", "account.html": "account"
        };
        const activeGroup = pageGroups[currentPage];
        if (activeGroup) mount.querySelector(`[data-nav-page="${activeGroup}"]`)?.classList.add("active");
        if (currentPage === "login.html") mount.querySelector("[data-guest-login]")?.classList.add("active");
        if (currentPage === "signup.html") mount.querySelector("[data-guest-signup]")?.classList.add("active");

        mount.querySelectorAll(".navbar-collapse a:not(.dropdown-toggle)").forEach((link) => {
            link.addEventListener("click", () => {
                const menu = mount.querySelector(".navbar-collapse.show");
                if (menu && window.bootstrap?.Collapse) {
                    window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
                }
            });
        });

        if (session && !isAuthPage) setupHospitalAssistant();
    }

    // Show the 24/7 message once, then remove it so the navbar stays at the top.
    function setupWelcomeTicker() {
        const ticker = document.querySelector("#welcomeTicker");
        if (!ticker) return;

        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        window.setTimeout(() => {
            ticker.classList.add("is-hidden");
            ticker.remove();
        }, reduceMotion ? 900 : 4900);
    }

    // Keep the department overview aligned with the saved doctor directory.
    function setupDepartmentsPage() {
        const grid = document.querySelector("[data-department-grid]");
        if (!grid) return;

        const doctors = readData(STORAGE.doctors);
        grid.querySelectorAll("[data-department-card]").forEach((card) => {
            const departmentName = clean(card.querySelector("h2")?.textContent);
            if (sameText(departmentName, "Laboratory")) return;

            const departmentDoctors = doctors.filter((doctor) => sameText(doctor.department, departmentName));
            const detailSpans = card.querySelectorAll(".department-detail span");
            const scheduleLabel = card.querySelector(".department-availability-label");
            const timesBox = card.querySelector(".department-times");

            if (!departmentDoctors.length) {
                if (detailSpans[0]) {
                    const label = document.createElement("b");
                    label.textContent = "Doctor";
                    detailSpans[0].replaceChildren(label, document.createTextNode("No doctor currently assigned"));
                }
                if (detailSpans[1]) {
                    const label = document.createElement("b");
                    label.textContent = "Working days";
                    detailSpans[1].replaceChildren(label, document.createTextNode("Not available"));
                }
                if (scheduleLabel) scheduleLabel.textContent = "Schedule unavailable";
                if (timesBox) timesBox.replaceChildren();
                return;
            }

            const doctorsText = departmentDoctors.map((doctor) => doctor.name).join(", ");
            const daysText = departmentDoctors.map((doctor) => `${doctor.name}: ${doctor.days || "Not specified"}`).join(" · ");
            const scheduleSlots = [...new Set(departmentDoctors.flatMap((doctor) =>
                clean(doctor.time).split(/[,،]/).map((slot) => slot.trim()).filter(Boolean)
            ))];

            if (detailSpans[0]) {
                const label = document.createElement("b");
                label.textContent = departmentDoctors.length > 1 ? "Doctors" : "Doctor";
                detailSpans[0].replaceChildren(label, document.createTextNode(doctorsText));
            }
            if (detailSpans[1]) {
                const label = document.createElement("b");
                label.textContent = "Working days";
                detailSpans[1].replaceChildren(label, document.createTextNode(daysText));
            }
            if (scheduleLabel) scheduleLabel.textContent = "Listed clinic times";
            if (timesBox) {
                timesBox.replaceChildren();
                scheduleSlots.forEach((slot) => {
                    const item = document.createElement("span");
                    item.textContent = slot;
                    timesBox.appendChild(item);
                });
            }
        });
    }

    // Search and sort the department cards without reloading the page.
    function setupDepartmentsFilter() {
        const grid = document.querySelector("[data-department-grid]");
        if (!grid) return;

        const search = document.querySelector("[data-department-search]");
        const sort = document.querySelector("[data-department-sort]");
        const count = document.querySelector("[data-department-count]");
        const emptyState = document.querySelector("[data-department-empty]");
        const cards = Array.from(grid.querySelectorAll("[data-department-card]"));

        const render = () => {
            const query = clean(search?.value).toLowerCase();
            const orderedCards = [...cards];
            if (sort?.value === "name") {
                orderedCards.sort((a, b) =>
                    (a.dataset.name || "").localeCompare(b.dataset.name || "")
                );
            }

            // Re-append cards in the selected order.
            orderedCards.forEach((card) => grid.appendChild(card));

            let visibleCount = 0;
            cards.forEach((card) => {
                const matches = card.textContent.toLowerCase().includes(query);
                card.hidden = !matches;
                if (matches) visibleCount += 1;
            });

            if (count) count.textContent = `${visibleCount} ${visibleCount === 1 ? "department" : "departments"}`;
            if (emptyState) emptyState.hidden = visibleCount !== 0;
        };

        search?.addEventListener("input", render);
        sort?.addEventListener("change", render);
        render();
    }

    // Animate the dashboard numbers from zero to their saved values.
    function animateDashboardNumber(element, target) {
        const value = Math.max(0, Number(target) || 0);
        const duration = 650;
        const startTime = performance.now();

        const step = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = Math.round(value * eased).toLocaleString();
            if (progress < 1) requestAnimationFrame(step);
        };

        requestAnimationFrame(step);
    }

    // Show the latest saved actions on the dashboard.
    function setupDashboard() {
        const dashboard = document.querySelector("#dashboard-page");
        if (!dashboard) return;

        const dataSets = {
            patients: readData(STORAGE.patients),
            doctors: readData(STORAGE.doctors),
            appointments: readData(STORAGE.appointments).filter((item) => item.status !== "Cancelled"),
            emergencies: readData(STORAGE.emergencies).filter((item) => item.status !== "Completed")
        };

        Object.entries(dataSets).forEach(([key, records]) => {
            const number = dashboard.querySelector(`[data-dashboard-stat="${key}"]`);
            if (number) animateDashboardNumber(number, records.length);
        });

        const activityBox = dashboard.querySelector("[data-dashboard-activity]");
        if (!activityBox) return;

        const activity = [
            ...dataSets.patients.map((item) => ({
                title: "Patient registered",
                detail: `${item.name || "New patient"} · ID ${item.id || "—"}`,
                icon: "bi-person-plus",
                time: item.createdAt || 0
            })),
            ...dataSets.doctors.map((item) => ({
                title: "Doctor added",
                detail: `${item.name || "New doctor"} · ${item.department || "Department not set"}`,
                icon: "bi-person-badge",
                time: item.createdAt || 0
            })),
            ...dataSets.appointments.map((item) => ({
                title: "Appointment booked",
                detail: `${item.patient || "Patient"} · ${item.doctor || "Doctor"}`,
                icon: "bi-calendar-check",
                time: item.createdAt || 0
            })),
            ...dataSets.emergencies.map((item) => ({
                title: "Emergency case added",
                detail: `${item.name || "Case"} · ${item.priority || "Priority not set"}`,
                icon: "bi-ambulance",
                time: item.createdAt || 0
            }))
        ].sort((a, b) => b.time - a.time).slice(0, 6);

        activityBox.replaceChildren();
        if (!activity.length) {
            const empty = document.createElement("p");
            empty.className = "dashboard-no-activity";
            empty.textContent = "No activity yet. Add a patient or create an appointment to see updates here.";
            activityBox.appendChild(empty);
            return;
        }

        activity.forEach((item) => {
            const row = document.createElement("div");
            row.className = "dashboard-activity-item";

            const icon = document.createElement("span");
            icon.className = "dashboard-activity-icon";
            const iconElement = document.createElement("i");
            iconElement.className = `bi ${item.icon}`;
            icon.appendChild(iconElement);

            const content = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = item.title;
            const detail = document.createElement("small");
            detail.textContent = item.detail;
            const date = document.createElement("small");
            date.textContent = item.time ? new Date(item.time).toLocaleString() : "Saved demo record";

            content.append(title, detail, date);
            row.append(icon, content);
            activityBox.appendChild(row);
        });
    }

    function setupPatientPages() {
        const addSection = document.querySelector(".add-patient-page");
        if (addSection) {
            const form = addSection.querySelector("form");
            const button = addSection.querySelector(".add-patient-btn");

            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;

                const [id, name, age, gender, phone] = formValues(form);
                const patients = readData(STORAGE.patients);

                if (patients.some((patient) => patient.id.toLowerCase() === id.toLowerCase())) {
                    showToast("This Patient ID already exists.", "warning");
                    return;
                }

                patients.push({ id, name, age, gender, phone, createdAt: Date.now() });
                saveData(STORAGE.patients, patients);
                showToast("Patient added to the browser demo records.");
                form.reset();
            });
        }

        const viewSection = document.querySelector(".view-patients-page");
        if (viewSection) {
            const tbody = getTableBody(".view-patients-page");
            const patients = readData(STORAGE.patients);

            patients.forEach((patient) => {
                const row = tbody.insertRow();
                [patient.id, patient.name, patient.age, patient.gender, patient.phone]
                    .forEach((value) => row.insertCell().textContent = value);
            });
            if (!patients.length) addEmptyMessage(tbody, 5, "No patient records yet. Add a patient to see the record here.");

            const search = viewSection.querySelector('input[type="search"]');
            const sort = viewSection.querySelector("select");
            const filterRows = () => {
                const rows = Array.from(tbody.rows);
                const query = clean(search?.value).toLowerCase();
                rows.forEach((row) => {
                    row.hidden = !row.textContent.toLowerCase().includes(query);
                });
            };
            search?.addEventListener("input", filterRows);
            sort?.addEventListener("change", () => {
                const rows = Array.from(tbody.rows);
                const column = sort.selectedIndex === 1 ? 0 : sort.selectedIndex === 2 ? 2 : 1;
                rows.sort((a, b) => a.cells[column].textContent.localeCompare(
                    b.cells[column].textContent, undefined, { numeric: true }
                ));
                rows.forEach((row) => tbody.appendChild(row));
            });
        }

        const updateSection = document.querySelector("#update-patient");
        if (updateSection) {
            const form = updateSection.querySelector("form");
            const button = form?.querySelector("button");
            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;
                const [id, name, age, gender, phone] = formValues(form);
                const patients = readData(STORAGE.patients);
                const patient = patients.find((item) => sameText(item.id, id));
                if (!patient) {
                    showToast("Patient ID was not found in saved records.", "warning");
                    return;
                }
                Object.assign(patient, { name, age, gender, phone, updatedAt: Date.now() });
                saveData(STORAGE.patients, patients);
                showToast("Patient information updated successfully.");
                form.reset();
            });
        }

        const searchSection = document.querySelector("#search-patient");
        if (searchSection) {
            const input = searchSection.querySelector('input[type="search"]');
            const button = searchSection.querySelector(".patient-action-btn");
            const resultBox = searchSection.querySelectorAll(".patient-action-card")[1];

            button?.addEventListener("click", () => {
                const query = clean(input?.value).toLowerCase();
                if (!query) {
                    input?.focus();
                    showToast("Enter a Patient ID or name first.", "warning");
                    return;
                }

                const savedPatients = readData(STORAGE.patients);
                const patientMap = createPatientIndex();
                const exact = patientMap.get(query);
                const matches = exact ? [exact] : savedPatients.filter((patient) =>
                    patient.name.toLowerCase().includes(query) ||
                    patient.id.toLowerCase().includes(query)
                );

                resultBox.innerHTML = "<h3>Search Results</h3>";
                if (!matches.length) {
                    const p = document.createElement("p");
                    p.textContent = "No saved demo patient matched this search.";
                    resultBox.appendChild(p);
                } else {
                    matches.forEach((patient) => {
                        const p = document.createElement("p");
                        p.textContent = `${patient.id} — ${patient.name}, Age ${patient.age}, ${patient.gender}, ${patient.phone}`;
                        resultBox.appendChild(p);
                    });
                }
            });
        }

        const deleteSection = document.querySelector("#delete-patient");
        if (deleteSection) {
            const form = deleteSection.querySelector("form");
            const button = deleteSection.querySelector(".delete-patient-btn");
            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;
                const id = clean(form.querySelector("input")?.value).toLowerCase();
                const patients = readData(STORAGE.patients);
                const updated = patients.filter((patient) => patient.id.toLowerCase() !== id);

                if (updated.length === patients.length) {
                    showToast("Patient ID was not found in saved demo records.", "warning");
                    return;
                }

                saveData(STORAGE.patients, updated);
                showToast("Patient removed from browser demo records.");
                form.reset();
            });
        }
    }

    function setupDoctorPages() {
        const addSection = document.querySelector("#doctor-add");
        if (addSection) {
            const form = addSection.querySelector("form");
            const button = form?.querySelector("button");
            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;
                const [id, name, department, phone, days, time] = formValues(form);
                const doctors = readData(STORAGE.doctors);

                if (doctors.some((doctor) => doctor.id.toLowerCase() === id.toLowerCase())) {
                    showToast("This Doctor ID already exists.", "warning");
                    return;
                }

                doctors.push({ id, name, department, phone, days, time, createdAt: Date.now() });
                saveData(STORAGE.doctors, doctors);
                showToast("Doctor added to browser demo records.");
                form.reset();
            });
        }

        const updateSection = document.querySelector("#doctor-update");
        if (updateSection) {
            const form = updateSection.querySelector("form");
            const button = form?.querySelector("button");
            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;
                const [id, phone, days] = formValues(form);
                const doctors = readData(STORAGE.doctors);
                const doctor = doctors.find((item) => sameText(item.id, id));
                if (!doctor) {
                    showToast("Doctor ID was not found in saved records.", "warning");
                    return;
                }
                if (phone) doctor.phone = phone;
                if (days) doctor.days = days;
                doctor.updatedAt = Date.now();
                saveData(STORAGE.doctors, doctors);
                showToast("Doctor information updated successfully.");
                form.reset();
            });
        }

        const viewSection = document.querySelector("#doctor-view");
        if (viewSection) {
            const tbody = getTableBody("#doctor-view");
            const doctors = readData(STORAGE.doctors);
            doctors.forEach((doctor) => {
                const row = tbody.insertRow();
                [doctor.id, doctor.name, doctor.department, doctor.days, "Active"]
                    .forEach((value) => row.insertCell().textContent = value);
            });
            if (!doctors.length) addEmptyMessage(tbody, 5, "No doctor records are available.");
        }

        const searchSection = document.querySelector("#doctor-search");
        if (searchSection) {
            const input = searchSection.querySelector('input[type="search"]');
            const button = searchSection.querySelector("button");
            const resultBox = searchSection.querySelectorAll(".doctor-management-box")[1];

            button?.addEventListener("click", () => {
                const query = clean(input?.value).toLowerCase();
                const doctors = readData(STORAGE.doctors);
                const matches = doctors.filter((doctor) =>
                    doctor.id.toLowerCase().includes(query) ||
                    doctor.name.toLowerCase().includes(query)
                );

                resultBox.innerHTML = "<h3>Search Results</h3>";
                const p = document.createElement("p");
                p.textContent = matches.length
                    ? matches.map((doctor) => `${doctor.id} — ${doctor.name} (${doctor.department})`).join(" | ")
                    : "No saved demo doctor matched this search.";
                resultBox.appendChild(p);
            });
        }

        const deleteSection = document.querySelector("#doctor-delete");
        if (deleteSection) {
            const form = deleteSection.querySelector("form");
            const button = form?.querySelector("button");
            button?.addEventListener("click", () => {
                if (!formIsValid(form)) return;
                const id = clean(form.querySelector("input")?.value).toLowerCase();
                const doctors = readData(STORAGE.doctors);
                const updated = doctors.filter((doctor) => doctor.id.toLowerCase() !== id);

                if (updated.length === doctors.length) {
                    showToast("Doctor ID was not found in saved demo records.", "warning");
                    return;
                }

                saveData(STORAGE.doctors, updated);
                showToast("Doctor removed from browser demo records.");
                form.reset();
            });
        }
    }

    function setupDoctorSchedulePage() {
        const grid = document.querySelector("[data-doctor-directory]");
        if (!grid) return;
        const imageByDoctor = {
            "dr. sandy essam": "images/sandy.jpeg",
            "dr. ziad ahmed": "images/ziad.jpeg",
            "dr. selvia gerges": "images/selvia.jpeg"
        };
        const doctors = readData(STORAGE.doctors);
        grid.replaceChildren();

        if (!doctors.length) {
            const empty = document.createElement("p");
            empty.className = "js-empty-state";
            empty.textContent = "No doctors are currently listed. Please contact the hospital administrator.";
            grid.appendChild(empty);
            return;
        }

        doctors.forEach((doctor) => {
            const column = document.createElement("div");
            column.className = "col-md-4";
            const card = document.createElement("div");
            card.className = "doctor-card";

            const image = document.createElement("img");
            image.className = "doctor-photo";
            image.alt = doctor.name;
            image.src = imageByDoctor[clean(doctor.name).toLowerCase()] || "images/Modern Doctor .png";
            const name = document.createElement("h3");
            name.textContent = doctor.name;
            const specialty = document.createElement("p");
            specialty.className = "doctor-specialty";
            specialty.textContent = doctor.department || "General";
            const days = document.createElement("p");
            const daysLabel = document.createElement("b");
            daysLabel.textContent = "Working Days: ";
            days.append(daysLabel, document.createTextNode(doctor.days || "Not specified"));
            const timesLabel = document.createElement("p");
            const boldTimes = document.createElement("b");
            boldTimes.textContent = "Available Times:";
            timesLabel.appendChild(boldTimes);
            const times = document.createElement("div");
            times.className = "doctor-times";
            clean(doctor.time).split(/[,،]/).map((value) => value.trim()).filter(Boolean).forEach((slot) => {
                const span = document.createElement("span");
                span.textContent = slot;
                times.appendChild(span);
            });
            const availability = document.createElement("p");
            availability.className = "doctor-availability";
            availability.textContent = "Listed in demo directory";
            const book = document.createElement("a");
            book.href = "booking.html#booking";
            book.className = "doctor-book-btn";
            book.textContent = "Book Appointment";
            card.append(image, name, specialty, days, timesLabel, times, availability, book);
            column.appendChild(card);
            grid.appendChild(column);
        });
    }

    function setupWaitingList() {
        const section = document.querySelector("#waiting-list");
        if (!section) return;

        const boxes = section.querySelectorAll(".waiting-box");
        const addForm = boxes[0]?.querySelector("form");
        const addButton = addForm?.querySelector("button");
        const tableBody = boxes[1]?.querySelector("tbody");
        const search = boxes[1]?.querySelector('input[type="search"]');
        const doctorFilter = boxes[1]?.querySelector("select");
        const actionButtons = Array.from(boxes[1]?.querySelectorAll("button") || []);
        const callButton = actionButtons.find((button) => button.textContent.toLowerCase().includes("call next"));

        const queue = new PatientQueue(readData(STORAGE.waiting));
        queue.items.forEach((item) => { if (!item.status) item.status = "Waiting"; });

        const render = () => {
            if (!tableBody) return;
            tableBody.replaceChildren();
            queue.items.forEach((patient, index) => {
                const row = tableBody.insertRow();
                const values = [String(index + 1), patient.id, patient.doctor, patient.time || "—"];
                values.forEach((value) => row.insertCell().textContent = value);
                const statusCell = row.insertCell();
                const statusBadge = document.createElement("span");
                statusBadge.className = `badge ${patient.status === "In Consultation" ? "bg-primary" : patient.status === "Completed" ? "bg-success" : "bg-warning text-dark"}`;
                statusBadge.textContent = patient.status || "Waiting";
                statusCell.appendChild(statusBadge);

                const actionCell = row.insertCell();
                if (patient.status === "In Consultation") {
                    const complete = document.createElement("button");
                    complete.type = "button";
                    complete.className = "btn btn-outline-success btn-sm";
                    complete.textContent = "Complete";
                    complete.addEventListener("click", () => {
                        patient.status = "Completed";
                        patient.completedAt = Date.now();
                        saveData(STORAGE.waiting, queue.items);
                        render();
                    });
                    actionCell.appendChild(complete);
                } else if (patient.status !== "Completed") {
                    const remove = document.createElement("button");
                    remove.type = "button";
                    remove.className = "btn btn-outline-danger btn-sm";
                    remove.textContent = "Remove";
                    remove.addEventListener("click", () => {
                        queue.items.splice(queue.items.indexOf(patient), 1);
                        saveData(STORAGE.waiting, queue.items);
                        render();
                    });
                    actionCell.appendChild(remove);
                } else {
                    actionCell.textContent = "—";
                }
            });

            const query = clean(search?.value).toLowerCase();
            const selectedDoctor = doctorFilter?.value || "All Doctors";
            Array.from(tableBody.rows).forEach((row) => {
                row.hidden = !row.textContent.toLowerCase().includes(query) ||
                    (selectedDoctor !== "All Doctors" && !row.textContent.includes(selectedDoctor));
            });
            refreshLiveStats();
        };

        addButton?.addEventListener("click", () => {
            if (!formIsValid(addForm)) return;
            const id = clean(addForm.querySelector('[name="patientId"]')?.value);
            const doctor = clean(addForm.querySelector('[name="doctor"]')?.value);
            if (!id || !doctor) {
                showToast("Enter a Patient ID and choose a doctor.", "warning");
                return;
            }
            if (queue.items.some((item) => sameText(item.id, id) && item.status !== "Completed")) {
                showToast("This patient is already active in the waiting list.", "warning");
                return;
            }

            queue.enqueue({
                id, doctor,
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                status: "Waiting",
                createdAt: Date.now()
            });
            saveData(STORAGE.waiting, queue.items);
            addForm.reset();
            render();
            showToast("Patient added to the end of the waiting queue.");
        });

        callButton?.addEventListener("click", () => {
            const nextPatient = queue.items.find((patient) => (patient.status || "Waiting") === "Waiting");
            if (!nextPatient) {
                showToast("There are no patients waiting to be called.", "warning");
                return;
            }
            nextPatient.status = "In Consultation";
            nextPatient.calledAt = Date.now();
            saveData(STORAGE.waiting, queue.items);
            render();
            showToast(`Patient ${nextPatient.id} is now in consultation with ${nextPatient.doctor}.`);
        });

        search?.addEventListener("input", render);
        doctorFilter?.addEventListener("change", render);
        render();
    }

    function setupEmergencyPage() {
        const section = document.querySelector("#emergency-management");
        if (!section) return;

        const boxes = section.querySelectorAll(".emergency-box");
        const form = boxes[0]?.querySelector("form");
        const addButton = form?.querySelector("button");
        const tableBody = boxes[1]?.querySelector("tbody");
        const search = boxes[1]?.querySelector('input[type="search"]');
        const sort = boxes[1]?.querySelector("select");
        const callNextButton = boxes[1]?.querySelector("button.emergency-btn");
        const statusBox = boxes[2];
        const statusId = statusBox?.querySelector('input[type="text"]');
        const statusSelect = statusBox?.querySelector("select");
        const statusButton = statusBox?.querySelector("button");
        const queue = new EmergencyPriorityQueue(readData(STORAGE.emergencies));
        queue.heap.forEach((item) => { if (!item.status) item.status = "Waiting"; });

        const persist = () => saveData(STORAGE.emergencies, queue.toArray());
        const render = () => {
            if (!tableBody) return;
            tableBody.replaceChildren();
            const items = queue.toArray();
            if (sort?.selectedIndex === 1) items.sort((a, b) => String(a.time).localeCompare(String(b.time)));
            else if (sort?.selectedIndex === 2) items.sort((a, b) => String(a.id).localeCompare(String(b.id)));

            items.forEach((caseItem) => {
                const row = tableBody.insertRow();
                [caseItem.id, caseItem.name, caseItem.priority, caseItem.time || "—"]
                    .forEach((value) => row.insertCell().textContent = value || "—");
                const statusCell = row.insertCell();
                const status = document.createElement("span");
                status.className = `badge ${caseItem.status === "Completed" ? "bg-success" : caseItem.status === "In Treatment" ? "bg-primary" : "bg-warning text-dark"}`;
                status.textContent = caseItem.status || "Waiting";
                statusCell.appendChild(status);

                const actionCell = row.insertCell();
                if (caseItem.status === "Waiting") {
                    const startTreatment = document.createElement("button");
                    startTreatment.type = "button";
                    startTreatment.className = "btn btn-outline-primary btn-sm";
                    startTreatment.textContent = "Start Treatment";
                    startTreatment.addEventListener("click", () => {
                        caseItem.status = "In Treatment";
                        caseItem.treatedAt = Date.now();
                        persist(); render();
                    });
                    actionCell.appendChild(startTreatment);
                } else if (caseItem.status === "In Treatment") {
                    const complete = document.createElement("button");
                    complete.type = "button";
                    complete.className = "btn btn-outline-success btn-sm";
                    complete.textContent = "Mark Complete";
                    complete.addEventListener("click", () => {
                        caseItem.status = "Completed";
                        caseItem.completedAt = Date.now();
                        persist(); render();
                        showToast(`Emergency case ${caseItem.id} marked as completed.`);
                    });
                    actionCell.appendChild(complete);
                } else {
                    actionCell.textContent = "—";
                }
            });
            const query = clean(search?.value).toLowerCase();
            Array.from(tableBody.rows).forEach((row) => { row.hidden = !row.textContent.toLowerCase().includes(query); });
            refreshLiveStats();
        };

        addButton?.addEventListener("click", () => {
            if (!formIsValid(form)) return;
            const [id, name, priority, time, description] = formValues(form);
            if (queue.toArray().some((item) => sameText(item.id, id))) {
                showToast("This emergency case ID already exists.", "warning"); return;
            }
            queue.enqueue({ id, name, priority, time, description, status: "Waiting", createdAt: Date.now() });
            persist(); form.reset(); render();
            showToast(`${priority} case added to the priority queue.`);
        });

        callNextButton?.addEventListener("click", () => {
            const nextCase = queue.toArray().find((item) => (item.status || "Waiting") === "Waiting");
            if (!nextCase) { showToast("There are no waiting emergency cases.", "warning"); return; }
            nextCase.status = "In Treatment";
            nextCase.treatedAt = Date.now();
            persist(); render();
            showToast(`Priority case ${nextCase.id} moved to In Treatment.`);
        });

        statusButton?.addEventListener("click", () => {
            const id = clean(statusId?.value);
            const selectedStatus = statusSelect?.value;
            const caseItem = queue.toArray().find((item) => sameText(item.id, id));
            if (!id || !caseItem) { showToast("Enter an existing emergency Patient ID.", "warning"); return; }
            caseItem.status = selectedStatus;
            if (selectedStatus === "Completed") caseItem.completedAt = Date.now();
            if (selectedStatus === "In Treatment") caseItem.treatedAt = Date.now();
            persist(); render();
            if (statusId) statusId.value = "";
            showToast(`Case ${id} status updated to ${selectedStatus}.`);
        });

        search?.addEventListener("input", render);
        sort?.addEventListener("change", render);
        render();
    }

    function setupBooking() {
        const section = document.querySelector("#booking");
        if (!section) return;

        const form = section.querySelector("form");
        const bookingLink = form?.querySelector(".booking-btn");
        const patientInput = form?.querySelector('[name="patientName"]');
        const departmentSelect = form?.querySelector('[name="department"]');
        const doctorSelect = form?.querySelector('[name="doctor"]');
        const dateInput = form?.querySelector('[name="date"]');

        const session = getCurrentUser();
        if (patientInput && session?.name && !patientInput.value) patientInput.value = session.name;

        const doctors = readData(STORAGE.doctors);
        const updateDepartmentOptions = () => {
            if (!departmentSelect) return;
            const previous = departmentSelect.value;
            const availableDepartments = [...new Set(doctors.map((doctor) => clean(doctor.department)).filter(Boolean))];
            departmentSelect.replaceChildren();
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = "Choose Department";
            departmentSelect.appendChild(placeholder);
            availableDepartments.forEach((department) => {
                const option = document.createElement("option");
                option.value = department;
                option.textContent = department;
                departmentSelect.appendChild(option);
            });
            if (availableDepartments.includes(previous)) departmentSelect.value = previous;
        };

        const updateDoctorOptions = () => {
            if (!doctorSelect || !departmentSelect) return;
            const previous = doctorSelect.value;
            const matching = doctors.filter((doctor) => sameText(doctor.department, departmentSelect.value));
            doctorSelect.replaceChildren();
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = "Choose Doctor";
            doctorSelect.appendChild(placeholder);
            matching.forEach((doctor) => {
                const option = document.createElement("option");
                option.value = doctor.name;
                option.textContent = doctor.name;
                doctorSelect.appendChild(option);
            });
            if (!matching.length && departmentSelect.value) {
                const option = document.createElement("option");
                option.value = "";
                option.textContent = "No doctor listed for this department yet";
                option.disabled = true;
                doctorSelect.appendChild(option);
            }
            if (matching.some((doctor) => doctor.name === previous)) doctorSelect.value = previous;
        };

        updateDepartmentOptions();
        departmentSelect?.addEventListener("change", updateDoctorOptions);
        updateDoctorOptions();
        if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];

        bookingLink?.addEventListener("click", (event) => {
            event.preventDefault();
            if (!formIsValid(form)) return;

            const patient = clean(patientInput?.value);
            const department = clean(departmentSelect?.value);
            const doctor = clean(doctorSelect?.value);
            const date = clean(dateInput?.value);
            const time = clean(form.querySelector('[name="time"]')?.value);
            const appointments = readData(STORAGE.appointments);
            const doctorRecord = doctors.find((item) => sameText(item.name, doctor));
            const selectedDate = new Date(`${date}T12:00:00`);
            const weekdayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][selectedDate.getDay()];
            const scheduledDays = clean(doctorRecord?.days).split(/[,،]/).map((day) => day.trim().toLowerCase());
            if (doctorRecord?.days && !scheduledDays.some((day) => day.startsWith(weekdayName.toLowerCase()))) {
                showToast(`${doctor} does not have a clinic on ${weekdayName}. Please choose one of the listed working days.`, "warning");
                return;
            }

            const clinicTimes = clean(doctorRecord?.time).split(/[,،]/).map((slot) => slot.trim()).filter(Boolean);
            const normalizedTime = normalizeTimeValue(time);
            if (clinicTimes.length && !isTimeAllowedBySchedule(time, doctorRecord.time)) {
                showToast(`Choose a time within ${doctor}'s listed clinic schedule: ${clinicTimes.join(", ")}.`, "warning");
                return;
            }

            const conflicting = appointments.some((item) =>
                sameText(item.doctor, doctor) && item.date === date && normalizeTimeValue(item.time) === normalizedTime && item.status !== "Cancelled"
            );

            if (conflicting) {
                showToast("This doctor already has an appointment at that date and time. Choose another slot.", "warning");
                return;
            }

            const newAppointment = {
                id: `APT-${Date.now().toString(36).toUpperCase()}`,
                patient, department, doctor, date, time: formatTimeForDisplay(time),
                status: "Pending",
                bookedBy: session?.email || "",
                bookedByName: session?.name || patient,
                createdAt: Date.now()
            };
            appointments.push(newAppointment);
            saveData(STORAGE.appointments, appointments);
            location.href = bookingLink.getAttribute("href");
        });
    }


    // A small local hospital assistant: it answers from the actual demo directory and saved records.
    // No external AI API key is shipped in browser code; this keeps the university demo private and runnable.
    function setupHospitalAssistant() {
        if (document.querySelector(".hospital-assistant")) return;
        const widget = document.createElement("div");
        widget.className = "hospital-assistant";
        widget.innerHTML = `
            <button class="assistant-launcher" type="button" aria-label="Open Smart Hospital assistant">
                <i class="bi bi-chat-dots-fill"></i><span>Ask Hospital Assistant</span>
            </button>
            <section class="assistant-panel" aria-label="Smart Hospital assistant" hidden>
                <header class="assistant-header">
                    <div><strong><i class="bi bi-heart-pulse-fill"></i> Smart Hospital Assistant</strong><small>Answers from this demo's live records</small></div>
                    <button class="assistant-close" type="button" aria-label="Close assistant"><i class="bi bi-x-lg"></i></button>
                </header>
                <div class="assistant-messages" aria-live="polite">
                    <div class="assistant-message assistant-bot">Hello! I can help with doctors, departments, schedules, appointments, patients, waiting lists and emergency workflows. What would you like to know?
أهلاً! أقدر أساعدك في الدكاترة والأقسام والمواعيد والمرضى والانتظار والطوارئ. تحب تعرف إيه؟</div>
                    <div class="assistant-suggestions">
                        <button type="button" data-assistant-prompt="ايه الأقسام المتاحة؟">الأقسام المتاحة</button>
                        <button type="button" data-assistant-prompt="الدكتور زياد فاضي الساعة كام؟">مواعيد د. زياد</button>
                        <button type="button" data-assistant-prompt="ازاي احجز موعد؟">طريقة الحجز</button>
                    </div>
                </div>
                <form class="assistant-form">
                    <input type="text" name="question" placeholder="Ask in Arabic or English…" autocomplete="off" aria-label="Your question" required>
                    <button type="submit" aria-label="Send question"><i class="bi bi-send-fill"></i></button>
                </form>
                <p class="assistant-disclaimer">Demo assistant · Not for medical diagnosis or emergency advice.</p>
            </section>`;
        document.body.appendChild(widget);

        const launcher = widget.querySelector(".assistant-launcher");
        const panel = widget.querySelector(".assistant-panel");
        const close = widget.querySelector(".assistant-close");
        const messages = widget.querySelector(".assistant-messages");
        const form = widget.querySelector(".assistant-form");
        const input = form.querySelector("input");

        const addMessage = (text, sender) => {
            const message = document.createElement("div");
            message.className = `assistant-message ${sender === "user" ? "assistant-user" : "assistant-bot"}`;
            message.textContent = text;
            messages.appendChild(message);
            messages.scrollTop = messages.scrollHeight;
        };

        const submitQuestion = (question) => {
            const value = clean(question);
            if (!value) return;
            addMessage(value, "user");
            const response = answerHospitalQuestion(value);
            window.setTimeout(() => addMessage(response, "bot"), 160);
        };

        launcher.addEventListener("click", () => {
            panel.hidden = !panel.hidden;
            if (!panel.hidden) input.focus();
        });
        close.addEventListener("click", () => { panel.hidden = true; });
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const question = input.value;
            input.value = "";
            submitQuestion(question);
        });
        messages.addEventListener("click", (event) => {
            const suggestion = event.target.closest("[data-assistant-prompt]");
            if (!suggestion) return;
            submitQuestion(suggestion.dataset.assistantPrompt);
        });
    }

    function normalizeAssistantText(value) {
        return clean(value).toLowerCase()
            .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/[ىي]/g, "ي")
            .replace(/[؟?!،,.]/g, " ").replace(/\s+/g, " ").trim();
    }

    function getAssistantDepartments() {
        return [
            { name: "Cardiology", aliases: ["cardiology", "heart", "قلب", "القلب", "قلبيه"], available: true, doctorDepartment: "Cardiology" },
            { name: "Dentistry", aliases: ["dentistry", "dental", "teeth", "اسنان", "سنان", "اسنان"], available: true, doctorDepartment: "Dentistry" },
            { name: "Neurology", aliases: ["neurology", "brain", "nerves", "مخ", "اعصاب", "المخ"], available: true, doctorDepartment: "Neurology" },
            { name: "Laboratory", aliases: ["laboratory", "lab", "تحاليل", "معمل", "تحليل"], available: false, doctorDepartment: "Laboratory" },
            { name: "Pediatrics", aliases: ["pediatrics", "children", "اطفال"], available: false, doctorDepartment: "Pediatrics" },
            { name: "Orthopedics", aliases: ["orthopedics", "bones", "عظام"], available: false, doctorDepartment: "Orthopedics" },
            { name: "Dermatology", aliases: ["dermatology", "skin", "جلديه", "جلد"], available: false, doctorDepartment: "Dermatology" },
            { name: "Ophthalmology", aliases: ["ophthalmology", "eye", "eyes", "عيون", "رمد"], available: false, doctorDepartment: "Ophthalmology" },
            { name: "Radiology", aliases: ["radiology", "x ray", "x-ray", "اشعه", "اشعة"], available: false, doctorDepartment: "Radiology" },
            { name: "ENT", aliases: ["ent", "ear nose throat", "انف", "اذن", "حنجره"], available: false, doctorDepartment: "ENT" },
            { name: "Urology", aliases: ["urology", "مسالك", "بوليه"], available: false, doctorDepartment: "Urology" },
            { name: "Oncology", aliases: ["oncology", "cancer", "اورام", "سرطان"], available: false, doctorDepartment: "Oncology" },
            { name: "Gynecology", aliases: ["gynecology", "women health", "نساء", "توليد"], available: false, doctorDepartment: "Gynecology" }
        ];
    }

    function normalizeTimeValue(value) {
        const input = clean(value).toUpperCase();
        const twelveHour = input.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
        if (twelveHour) {
            let hour = Number(twelveHour[1]) % 12;
            if (twelveHour[3] === "PM") hour += 12;
            return `${String(hour).padStart(2, "0")}:${twelveHour[2]}`;
        }
        const twentyFourHour = input.match(/^(\d{1,2}):(\d{2})$/);
        if (twentyFourHour) return `${String(Number(twentyFourHour[1])).padStart(2, "0")}:${twentyFourHour[2]}`;
        return input;
    }

    function isTimeAllowedBySchedule(selectedTime, scheduleText) {
        const selected = normalizeTimeValue(selectedTime);
        const selectedMatch = selected.match(/^(\d{2}):(\d{2})$/);
        if (!selectedMatch) return false;
        const selectedMinutes = Number(selectedMatch[1]) * 60 + Number(selectedMatch[2]);
        const scheduleEntries = clean(scheduleText).split(/[,،]/).map((slot) => slot.trim()).filter(Boolean);
        return scheduleEntries.some((slot) => {
            if (slot.includes("-")) {
                const range = slot.split("-").map((part) => normalizeTimeValue(part.trim()));
                const start = range[0].match(/^(\d{2}):(\d{2})$/);
                const end = range[1]?.match(/^(\d{2}):(\d{2})$/);
                if (!start || !end) return false;
                const startMinutes = Number(start[1]) * 60 + Number(start[2]);
                const endMinutes = Number(end[1]) * 60 + Number(end[2]);
                return selectedMinutes >= startMinutes && selectedMinutes <= endMinutes;
            }
            return normalizeTimeValue(slot) === selected;
        });
    }

    function formatTimeForDisplay(value) {
        const normalized = normalizeTimeValue(value);
        const match = normalized.match(/^(\d{2}):(\d{2})$/);
        if (!match) return clean(value);
        const hour24 = Number(match[1]);
        const suffix = hour24 >= 12 ? "PM" : "AM";
        const hour12 = hour24 % 12 || 12;
        return `${String(hour12).padStart(2, "0")}:${match[2]} ${suffix}`;
    }

    function getNextDoctorClinicDay(doctor) {
        const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const workingDays = clean(doctor.days).split(/[,،]/).map((day) => day.trim().toLowerCase());
        const today = new Date();
        let firstScheduledDay = null;
        // Look ahead for the next day that still has at least one free clinic slot.
        for (let offset = 0; offset <= 21; offset += 1) {
            const date = new Date(today);
            date.setDate(today.getDate() + offset);
            const weekday = weekdayNames[date.getDay()];
            const isWorkingDay = workingDays.some((day) => day.startsWith(weekday.toLowerCase()));
            if (!isWorkingDay) continue;
            const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
            const slots = clean(doctor.time).split(/[,،]/).map((slot) => slot.trim()).filter(Boolean);
            const availableSlots = slots.filter((slot) => {
                const booked = readData(STORAGE.appointments).some((appointment) =>
                    sameText(appointment.doctor, doctor.name) && appointment.date === dateKey &&
                    normalizeTimeValue(appointment.time) === normalizeTimeValue(slot) && appointment.status !== "Cancelled"
                );
                if (booked) return false;
                if (offset === 0) {
                    const normalized = normalizeTimeValue(slot);
                    const match = normalized.match(/^(\d{2}):(\d{2})$/);
                    if (match) {
                        const minutes = Number(match[1]) * 60 + Number(match[2]);
                        const nowMinutes = today.getHours() * 60 + today.getMinutes();
                        if (minutes <= nowMinutes) return false;
                    }
                }
                return true;
            });
            const clinicDay = { date, dateKey, weekday, availableSlots, slots };
            if (!firstScheduledDay) firstScheduledDay = clinicDay;
            if (availableSlots.length) return clinicDay;
        }
        return firstScheduledDay;
    }

    function answerHospitalQuestion(rawQuestion) {
        const question = normalizeAssistantText(rawQuestion);
        const arabicQuestion = /[\u0600-\u06FF]/.test(rawQuestion);
        const doctors = readData(STORAGE.doctors);
        const departments = getAssistantDepartments();
        const appointments = readData(STORAGE.appointments);
        const user = getCurrentUser();

        const hospitalTerms = /(hospital|مستشف|doctor|dr |دكتور|دكتوره|طبيب|دكاتره|appointment|موعد|حجز|booking|قسم|department|قلب|اسنان|اعصاب|عظام|اطفال|تحاليل|مريض|patient|waiting|انتظار|emergency|طوارئ|dashboard|احصائ|عياده|clinic|خدم|dermatology|skin|جلديه|pediatrics|children|orthopedics|bones|radiology|ophthalmology|urology|oncology|gynecology|ent|عيون|رمد|اشعه|مسالك|اورام|نساء|انف|اذن|حنجره|medicine|diagnos|symptom|دواء|علاج|تشخيص|اعراض|جرعه|do you have|عندكم|هل يوجد)/i;
        if (!hospitalTerms.test(question)) {
            return "I can only help with Smart Hospital topics. Ask me about our doctors, departments, clinic schedules, appointments, patient-management workflow, waiting list or emergency cases.\n\nأقدر أساعدك في كل ما يخص المستشفى والنظام فقط، زي الدكاترة والأقسام والمواعيد والحجوزات والطوارئ.";
        }

        if (/(diagnos|symptom|treatment|medicine|دواء|علاج|تشخيص|اعراض|وجع|الم|جرعه)/i.test(question)) {
            return arabicQuestion
                ? "المساعد ده مخصص لمعلومات المستشفى وإجراءات النظام فقط، ومش بيقدم تشخيص أو وصف أدوية. للاستشارة الطبية تواصل مع طبيب مختص، وفي الطوارئ الحقيقية اتصل بخدمات الطوارئ المحلية فوراً."
                : "This assistant is for hospital information and workflow only. It cannot diagnose symptoms or recommend medication. Please contact a qualified doctor for medical advice. For an emergency, contact local emergency services immediately.";
        }

        const aliases = [
            { name: "Dr. Sandy Essam", tokens: ["sandy", "sandy essam", "ساندي"] },
            { name: "Dr. Ziad Ahmed", tokens: ["ziad", "ziad ahmed", "زياد", "زياد احمد"] },
            { name: "Dr. Selvia Gerges", tokens: ["selvia", "selvia gerges", "سيلفيا"] }
        ];
        const requestedDoctor = doctors.find((doctor) => {
            const docText = normalizeAssistantText(`${doctor.name} ${doctor.id}`);
            if (question.includes(docText) || docText.split(" ").filter((part) => part.length > 2).some((part) => question.includes(part))) return true;
            const alias = aliases.find((item) => sameText(item.name, doctor.name));
            return alias?.tokens.some((token) => question.includes(normalizeAssistantText(token)));
        });

        const availabilityQuestion = /(available|availability|free|schedule|time|times|when|مواعيد|ميعاد|فاضي|متاح|متاحه|الساعة|الساعه|امتى|اوقات|دوام|شغال)/i.test(question);
        const asksDoctor = /(doctor|dr |دكتور|دكتوره|طبيب|طبيبه|دكاتره)/i.test(question);

        if (requestedDoctor && asksDoctor) {
            if (availabilityQuestion) {
                const next = getNextDoctorClinicDay(requestedDoctor);
                if (!next) return arabicQuestion
                    ? `د. ${requestedDoctor.name.replace(/^Dr\.?\s*/i, "")} تخصص ${requestedDoctor.department}، لكن أيام العيادة مش محددة في الجدول حالياً. تواصل مع الاستقبال للتأكد من المواعيد.`
                    : `${requestedDoctor.name} is listed in ${requestedDoctor.department}, but no clinic days are configured yet.`;
                if (!next.availableSlots.length) {
                    return arabicQuestion
                        ? `د. ${requestedDoctor.name.replace(/^Dr\.?\s*/i, "")} (${requestedDoctor.department}) مفيش له مواعيد متاحة في الجدول يوم ${next.weekday} الموافق ${next.date.toLocaleDateString("ar-EG")}. اختار يوم عيادة تاني أو تواصل مع الاستقبال.`
                        : `${requestedDoctor.name} (${requestedDoctor.department}) has no free listed slots on ${next.weekday}, ${next.date.toLocaleDateString()}. Please choose another clinic day or contact reception.`;
                }
                if (arabicQuestion) {
                    const arabicDays = { Sunday: "الأحد", Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة", Saturday: "السبت" };
                    return `د. ${requestedDoctor.name.replace(/^Dr\.?\s*/i, "")} تخصص ${requestedDoctor.department}. أقرب يوم عيادة هو ${arabicDays[next.weekday] || next.weekday} الموافق ${next.date.toLocaleDateString("ar-EG")}. المواعيد المتاحة بعد مراجعة الحجوزات المسجلة: ${next.availableSlots.join("، ")}. تقدر تحجز من صفحة Book Appointment.`;
                }
                return `${requestedDoctor.name} works in ${requestedDoctor.department}. The next scheduled clinic day is ${next.weekday}, ${next.date.toLocaleDateString()}. Available slots from the schedule, after checking saved bookings: ${next.availableSlots.join(", ")}. You can book one from Book Appointment.`;
            }
            const times = clean(requestedDoctor.time).split(/[,،]/).map((slot) => slot.trim()).filter(Boolean);
            return arabicQuestion
                ? `د. ${requestedDoctor.name.replace(/^Dr\.?\s*/i, "")} تخصص ${requestedDoctor.department}. أيام العيادة: ${requestedDoctor.days || "غير محددة"}. المواعيد المعتادة: ${times.join("، ") || "غير محددة"}. اسألني عن المواعيد المتاحة عشان أراجع الحجوزات المسجلة.`
                : `${requestedDoctor.name} is listed in ${requestedDoctor.department}. Working days: ${requestedDoctor.days || "Not specified"}. Usual clinic times: ${times.join(", ") || "Not specified"}. Ask me about availability to check saved bookings for the next clinic day.`;
        }

        const matchedDepartment = departments.find((department) =>
            department.aliases.some((alias) => question.includes(normalizeAssistantText(alias)))
        );
        if (matchedDepartment) {
            const departmentDoctors = doctors.filter((doctor) => sameText(doctor.department, matchedDepartment.name));
            if (departmentDoctors.length) {
                const names = departmentDoctors.map((doctor) => doctor.name).join(", ");
                return arabicQuestion
                    ? `أيوه، قسم ${matchedDepartment.name} متاح عندنا في النظام. ${departmentDoctors.length > 1 ? "الأطباء" : "الطبيب"}: ${names}. تقدر تدخل صفحة Doctors أو Book Appointment للمواعيد.`
                    : `Yes. ${matchedDepartment.name} is available in the demo directory. Doctor${departmentDoctors.length > 1 ? "s" : ""}: ${names}. You can open Doctors or Book Appointment to check their schedule.`;
            }
            if (matchedDepartment.name === "Laboratory") {
                return arabicQuestion
                    ? "قسم المعمل موجود ضمن معلومات المستشفى، وبيشمل تحاليل الدم والبول، لكن حجز مواعيده لسه غير متاح ومكتوب إنه قريباً هيتم تفعيله."
                    : "The Laboratory department is listed for information, including blood and urine tests, but appointment booking is marked as coming soon. It is not currently available for doctor bookings.";
            }
            return arabicQuestion
                ? `قسم ${matchedDepartment.name} مش متاح حالياً في دليل الأطباء. الأقسام المتاحة حالياً هي القلب (Cardiology)، الأسنان (Dentistry)، والمخ والأعصاب (Neurology). ممكن يتضاف في تحديث قادم.`
                : `${matchedDepartment.name} is not currently available in the active doctor directory. Available departments right now are Cardiology, Dentistry and Neurology. The requested service may be added in a future project update.`;
        }

        if (/(which departments|departments|available departments|اقسام|الاقسام|ايه الاقسام|الاقسام المتاحه)/i.test(question)) {
            return arabicQuestion
                ? "الأقسام المتاحة حالياً: القلب مع د. Sandy Essam، الأسنان مع د. Ziad Ahmed، والمخ والأعصاب مع د. Selvia Gerges. المعمل موجود لكن حجزه قريباً، وباقي الأقسام لسه مش مضافة في النسخة التجريبية."
                : "Available doctor departments: Cardiology (Dr. Sandy Essam), Dentistry (Dr. Ziad Ahmed), and Neurology (Dr. Selvia Gerges). Laboratory is listed as coming soon for appointments. Other departments are not configured in this demo yet.";
        }

        if (/(department|specialt|قسم|تخصص)/i.test(question)) {
            return arabicQuestion
                ? "القسم أو التخصص ده مش متاح حالياً في دليل Smart Hospital. الأقسام المتاحة هي القلب والأسنان والمخ والأعصاب، والمعمل حجزه قريباً. تقدر تراجع صفحة Departments للقائمة الحالية."
                : "That department or specialty is not currently available in the active Smart Hospital directory. The configured doctor departments are Cardiology, Dentistry and Neurology. Laboratory is listed as coming soon for appointments. You can check the Departments page for the current list.";
        }

        if (/(cancel|cancell|الغاء|الغي|إلغاء|الغيلي)/i.test(question) && /(appointment|booking|موعد|حجز)/i.test(question)) {
            const cancelable = getUserAppointments().filter((item) => !["Completed", "Cancelled"].includes(item.status));
            return cancelable.length
                ? (arabicQuestion ? `عندك ${cancelable.length} حجز نشط. افتح My Appointments واضغط Cancel بجانب الحجز اللي عايز تلغيه.` : `This account has ${cancelable.length} active appointment(s). Open My Appointments and use Cancel next to the booking you want to cancel.`)
                : (arabicQuestion ? "مفيش حجوزات نشطة مرتبطة بالحساب ده لإلغائها." : "There are no active appointments linked to this account to cancel.");
        }

        if (/(book|booking|appointment|حجز|احجز|موعد|مواعيد)/i.test(question)) {
            return arabicQuestion
                ? "للحجز افتح Book Appointment، اكتب اسم المريض، اختار القسم والدكتور، وبعدها اختار يوم ووقت من مواعيد الدكتور. النظام بيراجع الحجوزات وبيمنع حجز نفس الدكتور في نفس اليوم والساعة مرتين. الحجز هيظهر في My Appointments وMy Account."
                : "To book: open Book Appointment, enter the patient name, choose a department and doctor, then select a date and time. The system checks saved bookings and will not accept the same doctor, date and time twice. Your booking will appear in My Appointments and My Account.";
        }

        if (/(my appointment|my booking|حجوزاتي|مواعيدي)/i.test(question)) {
            const mine = user ? appointments.filter((item) => item.bookedBy === user.email || (!item.bookedBy && sameText(item.patient, user.name))) : [];
            return mine.length
                ? (arabicQuestion
                    ? `عندك ${mine.length} حجز: ${mine.map((item) => `${item.department} مع ${item.doctor} يوم ${item.date} (${item.status || "Pending"})`).join("؛ ")}. افتح My Appointments لمتابعة الحجوزات أو إلغائها.`
                    : `This account has ${mine.length} appointment record(s): ${mine.map((item) => `${item.department} with ${item.doctor} on ${item.date} (${item.status || "Pending"})`).join("; ")}. Open My Appointments to manage them.`)
                : (arabicQuestion ? "مفيش حجوزات مرتبطة بالحساب ده لحد دلوقتي. افتح Book Appointment واعمل أول حجز." : "There are no appointments linked to this account yet. Open Book Appointment to create one.");
        }

        if (/(patient|patients|مريض|مرضى|سجل المريض|اداره المرضى)/i.test(question)) {
            return arabicQuestion
                ? "من Patient Management تقدر تضيف مريض، تعرض السجلات، تبحث، تعدّل البيانات أو تحذف سجل. افتح Home وهتلاقي إدارة المرضى في القائمة الجانبية. مش هعرض بيانات مرضى فردية داخل الشات."
                : "Patient Management lets the demo user add, view, search, update and delete patient records. Open Patient Management from the Home workspace. Individual patient information is not displayed in this chat.";
        }

        if (/(waiting|queue|انتظار|قائمه الانتظار|دور)/i.test(question)) {
            const queue = readData(STORAGE.waiting);
            const waitingCount = queue.filter((item) => (item.status || "Waiting") === "Waiting").length;
            const consultationCount = queue.filter((item) => item.status === "In Consultation").length;
            return arabicQuestion
                ? `قائمة الانتظار حالياً فيها ${waitingCount} مريض منتظر و${consultationCount} داخل الكشف. افتح Waiting List لإضافة مريض أو استدعاء الدور أو إنهاء الكشف.`
                : `Current waiting-list records: ${waitingCount} waiting and ${consultationCount} in consultation. Open Waiting List to add a patient, call the next patient or mark a consultation complete.`;
        }

        if (/(emergency|emergencies|طوارئ|حالات طارئه|حاله طوارئ)/i.test(question)) {
            const cases = readData(STORAGE.emergencies);
            const active = cases.filter((item) => item.status !== "Completed");
            const critical = active.filter((item) => item.priority === "Critical").length;
            return arabicQuestion
                ? `فيه ${active.length} حالة طوارئ نشطة في النسخة التجريبية، منهم ${critical} حالة Critical. افتح Emergency لتسجيل حالة وتحديثها لحد ما تتعلم Completed. ده نظام تدريبي لإدارة الحالات وليس خدمة طوارئ حقيقية.`
                : `There are ${active.length} active emergency case(s) in this browser demo, including ${critical} marked Critical. Open Emergency to register a case and mark it completed after handling. This is a workflow demo, not a real emergency dispatch system.`;
        }

        if (/(dashboard|statistics|analytics|احصائيات|الارقام|البيانات)/i.test(question)) {
            return arabicQuestion
                ? `السجلات الحالية: ${readData(STORAGE.patients).length} مريض، ${doctors.length} دكتور، ${appointments.filter((item) => item.status !== "Cancelled").length} حجز، و${readData(STORAGE.emergencies).filter((item) => item.status !== "Completed").length} حالة طوارئ نشطة. الأرقام دي مأخوذة من العمليات المحفوظة في المتصفح.`
                : `Live demo records: ${readData(STORAGE.patients).length} patient(s), ${doctors.length} doctor(s), ${appointments.filter((item) => item.status !== "Cancelled").length} appointment(s), and ${readData(STORAGE.emergencies).filter((item) => item.status !== "Completed").length} active emergency case(s). These counts come from the records saved in this browser.`;
        }

        if (/(service|services|خدمات)/i.test(question)) {
            return arabicQuestion
                ? "الخدمات الموجودة في النسخة الحالية: إدارة المرضى والأطباء، معلومات الأقسام، حجز المواعيد، قائمة الانتظار، ومتابعة حالات الطوارئ حسب الأولوية. افتح Home للوصول للخدمات."
                : "The current demo includes patient and doctor records, department information, appointment booking, waiting-list management and emergency-priority tracking. Open Home to access these services.";
        }

        return arabicQuestion
            ? "أقدر أساعدك في بيانات الدكاترة ومواعيدهم، الأقسام المتاحة، حجز المواعيد، إدارة المرضى، قائمة الانتظار، حالات الطوارئ، وإحصائيات النظام. اسألني عن أي حاجة تخص المستشفى."
            : "I can help with doctor details and availability, departments, appointment booking, patient-management features, the waiting list, emergency cases and dashboard statistics. Please ask me about one of these hospital topics.";
    }

    function setupGeneralSearch() {
        document.querySelectorAll('input[type="search"]').forEach((input) => {
            if (input.closest("#search-patient, #doctor-search, #waiting-list, #emergency-management, .view-patients-page")) {
                return;
            }

            const table = input.closest("section")?.querySelector("tbody");
            if (!table) return;

            input.addEventListener("input", () => {
                const query = clean(input.value).toLowerCase();
                Array.from(table.rows).forEach((row) => {
                    row.hidden = !row.textContent.toLowerCase().includes(query);
                });
            });
        });
    }

    function setupSuccessPage() {
        if (!document.querySelector("#booking-success")) return;
        const latest = getUserAppointments().slice(-1)[0] || readData(STORAGE.appointments).slice(-1)[0];
        const card = document.querySelector(".success-card");

        if (latest && card) {
            const details = document.createElement("p");
            details.className = "mt-3";
            details.textContent = `Appointment saved in this browser demo: ${latest.patient} — ${latest.department} with ${latest.doctor}, ${latest.date} at ${latest.time}.`;
            card.appendChild(details);
        }
    }

    function init() {
        if (!setupDemoAccess()) return;
        setupDemoAuthentication();
        initializeHospitalData();
        setupSiteNavigation();
        setupWelcomeTicker();
        setupVisualEffects();
        setupDepartmentsPage();
        setupDepartmentsFilter();
        setupDashboard();
        setupPatientPages();
        setupDoctorPages();
        setupDoctorSchedulePage();
        setupWaitingList();
        setupEmergencyPage();
        setupBooking();
        setupGeneralSearch();
        setupSuccessPage();
        initializeAccountPage();
        initializeAppointmentsPage();
        refreshLiveStats();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
