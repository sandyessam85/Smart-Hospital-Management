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
        const managementPages = [
            "add-patient.html", "view-patients.html", "update-patient.html",
            "search-patient.html", "delete-patient.html", "doctor-add.html",
            "doctor-view.html", "doctor-search.html", "doctor-update.html",
            "doctor-delete.html", "emergency.html"
        ];
        const managementIsActive = managementPages.includes(currentPage);

        mount.innerHTML = `
            <nav class="navbar navbar-expand-xl site-navbar" aria-label="Main navigation">
                <div class="container-fluid">
                    <a class="navbar-brand" href="home.html#home">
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
                            <li class="nav-item"><a class="nav-link" href="home.html#home" data-nav-page="home">Home</a></li>
                            <li class="nav-item"><a class="nav-link" href="doctors-schedule.html#doctors-schedule" data-nav-page="doctors">Doctors</a></li>
                            <li class="nav-item"><a class="nav-link" href="departments.html#departments-page" data-nav-page="departments">Departments</a></li>
                            <li class="nav-item"><a class="nav-link" href="booking.html#booking" data-nav-page="booking">Book Appointment</a></li>
                            <li class="nav-item"><a class="nav-link" href="waiting-list.html#waiting-list" data-nav-page="waiting">Waiting List</a></li>
                            <li class="nav-item"><a class="nav-link" href="my-appointments.html#my-appointments" data-nav-page="appointments">Appointments</a></li>
                            <li class="nav-item"><a class="nav-link" href="dashboard.html" data-nav-page="dashboard">Dashboard</a></li>
                            <li class="nav-item"><a class="nav-link" href="account.html#account" data-nav-page="account"><i class="bi bi-person-circle"></i> My Account</a></li>
                            <li class="nav-item dropdown navbar-management">
                                <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown"
                                   aria-expanded="false" data-nav-page="management">Management</a>
                                <ul class="dropdown-menu dropdown-menu-end">
                                    <li><a class="dropdown-item" href="add-patient.html#add-patient"><i class="bi bi-person-plus me-2"></i>Add Patient</a></li>
                                    <li><a class="dropdown-item" href="view-patients.html#view-patients"><i class="bi bi-people me-2"></i>View Patients</a></li>
                                    <li><a class="dropdown-item" href="doctor-add.html#doctor-add"><i class="bi bi-person-badge me-2"></i>Add Doctor</a></li>
                                    <li><a class="dropdown-item" href="doctor-view.html#doctor-view"><i class="bi bi-clipboard2-pulse me-2"></i>View Doctors</a></li>
                                    <li><hr class="dropdown-divider"></li>
                                    <li><a class="dropdown-item" href="emergency.html#emergency-management"><i class="bi bi-ambulance me-2"></i>Emergency Management</a></li>
                                </ul>
                            </li>
                        </ul>
                        <span class="navbar-status">SYSTEM ONLINE</span>
                    </div>
                </div>
            </nav>`;

        mount.dataset.ready = "true";

        // Highlight the current page in the shared menu.
        const pageGroups = {
            "home.html": "home",
            "doctors-schedule.html": "doctors",
            "departments.html": "departments",
            "booking.html": "booking",
            "booking-success.html": "booking",
            "waiting-list.html": "waiting",
            "my-appointments.html": "appointments",
            "dashboard.html": "dashboard",
            "account.html": "account"
        };
        const activeGroup = pageGroups[currentPage];
        if (activeGroup) {
            mount.querySelector(`[data-nav-page="${activeGroup}"]`)?.classList.add("active");
        }
        if (managementIsActive) {
            mount.querySelector('[data-nav-page="management"]')?.classList.add("active");
        }

        // Close the mobile menu after choosing a destination.
        mount.querySelectorAll(".navbar-collapse a:not(.dropdown-toggle)").forEach((link) => {
            link.addEventListener("click", () => {
                const menu = mount.querySelector(".navbar-collapse.show");
                if (menu && window.bootstrap?.Collapse) {
                    window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
                }
            });
        });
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
            appointments: readData(STORAGE.appointments),
            emergencies: readData(STORAGE.emergencies)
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

                doctors.push({ id, name, department, phone, days, time });
                saveData(STORAGE.doctors, doctors);
                showToast("Doctor added to browser demo records.");
                form.reset();
            });
        }

        const viewSection = document.querySelector("#doctor-view");
        if (viewSection) {
            const tbody = getTableBody("#doctor-view");
            readData(STORAGE.doctors).forEach((doctor) => {
                const row = tbody.insertRow();
                [doctor.id, doctor.name, doctor.department, doctor.days, "Active"]
                    .forEach((value) => row.insertCell().textContent = value);
            });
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

    function setupWaitingList() {
        const section = document.querySelector("#waiting-list");
        if (!section) return;

        const boxes = section.querySelectorAll(".waiting-box");
        const addForm = boxes[0]?.querySelector("form");
        const addButton = addForm?.querySelector("button");
        const tableBody = boxes[1]?.querySelector("tbody");
        const search = boxes[1]?.querySelector('input[type="search"]');
        const doctorFilter = boxes[1]?.querySelector("select");
        const callButton = boxes[1]?.querySelectorAll("button")[3] ||
            Array.from(boxes[1]?.querySelectorAll("button") || []).find((button) =>
                button.textContent.toLowerCase().includes("call next")
            );

        const queue = new PatientQueue(readData(STORAGE.waiting));

        const render = () => {
            if (!tableBody) return;
            tableBody.querySelectorAll("[data-demo-row='true']").forEach((row) => row.remove());

            queue.items.forEach((patient, index) => {
                const row = tableBody.insertRow();
                row.dataset.demoRow = "true";
                [String(index + 4), patient.id, patient.doctor, patient.time, "Waiting"]
                    .forEach((value) => row.insertCell().textContent = value);
                const action = row.insertCell();
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "btn btn-outline-danger btn-sm";
                remove.textContent = "Remove";
                remove.addEventListener("click", () => {
                    queue.items.splice(index, 1);
                    saveData(STORAGE.waiting, queue.items);
                    render();
                });
                action.appendChild(remove);
            });

            if (search) {
                const query = clean(search.value).toLowerCase();
                Array.from(tableBody.rows).forEach((row) => {
                    row.hidden = !row.textContent.toLowerCase().includes(query);
                });
            }
        };

        addButton?.addEventListener("click", () => {
            const values = formValues(addForm);
            const id = values[0];
            const doctor = values[1];

            if (!id || !doctor || doctor.toLowerCase().includes("choose")) {
                showToast("Enter a Patient ID and choose a doctor.", "warning");
                return;
            }

            queue.enqueue({
                id,
                doctor,
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            });
            saveData(STORAGE.waiting, queue.items);
            addForm.reset();
            render();
            showToast("Patient joined the end of the FIFO waiting queue.");
        });

        callButton?.addEventListener("click", () => {
            const nextPatient = queue.dequeue();
            if (!nextPatient) {
                showToast("No newly added demo patients are waiting.", "warning");
                return;
            }
            saveData(STORAGE.waiting, queue.items);
            render();
            showToast(`Next in queue: ${nextPatient.id} for ${nextPatient.doctor}.`);
        });

        search?.addEventListener("input", render);
        doctorFilter?.addEventListener("change", () => {
            const selected = doctorFilter.value;
            Array.from(tableBody?.rows || []).forEach((row) => {
                row.hidden = (selected !== "All Doctors" && !row.textContent.includes(selected)) ||
                    (search && !row.textContent.toLowerCase().includes(clean(search.value).toLowerCase()));
            });
        });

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
        const queue = new EmergencyPriorityQueue(readData(STORAGE.emergencies));

        const render = () => {
            if (!tableBody) return;
            tableBody.querySelectorAll("[data-demo-row='true']").forEach((row) => row.remove());

            const items = queue.toArray();
            if (sort?.selectedIndex === 1) {
                items.sort((a, b) => a.time.localeCompare(b.time));
            } else if (sort?.selectedIndex === 2) {
                items.sort((a, b) => a.id.localeCompare(b.id));
            }

            items.forEach((caseItem) => {
                const row = tableBody.insertRow();
                row.dataset.demoRow = "true";
                [caseItem.id, caseItem.name, caseItem.priority, caseItem.time, "Waiting"]
                    .forEach((value) => row.insertCell().textContent = value);
            });

            const query = clean(search?.value).toLowerCase();
            Array.from(tableBody.rows).forEach((row) => {
                row.hidden = !row.textContent.toLowerCase().includes(query);
            });
        };

        addButton?.addEventListener("click", () => {
            if (!formIsValid(form)) return;
            const [id, name, priority, time, description] = formValues(form);

            const caseItem = {
                id, name, priority, time, description,
                createdAt: Date.now()
            };

            queue.enqueue(caseItem);
            saveData(STORAGE.emergencies, queue.toArray());
            form.reset();
            render();
            showToast(`${priority} case added to the priority queue.`);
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

        bookingLink?.addEventListener("click", (event) => {
            event.preventDefault();
            if (!formIsValid(form)) return;

            const [patient, department, doctor, date, time] = formValues(form);
            const bookings = readData(STORAGE.appointments);
            bookings.push({ patient, department, doctor, date, time, createdAt: Date.now() });
            saveData(STORAGE.appointments, bookings);

            location.href = bookingLink.getAttribute("href");
        });

        const dateInput = form?.querySelector('input[type="date"]');
        if (dateInput) {
            dateInput.min = new Date().toISOString().split("T")[0];
        }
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
        const latest = readData(STORAGE.appointments).slice(-1)[0];
        const card = document.querySelector(".success-card");

        if (latest && card) {
            const details = document.createElement("p");
            details.className = "mt-3";
            details.textContent = `Appointment saved in this browser demo: ${latest.patient} — ${latest.department} with ${latest.doctor}, ${latest.date} at ${latest.time}.`;
            card.appendChild(details);
        }
    }

    function init() {
        setupSiteNavigation();
        setupWelcomeTicker();
        setupVisualEffects();
        setupDepartmentsFilter();
        setupDashboard();
        setupPatientPages();
        setupDoctorPages();
        setupWaitingList();
        setupEmergencyPage();
        setupBooking();
        setupGeneralSearch();
        setupSuccessPage();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
