# MediConnect — Book a Doctor App: Formal Project Documentation

**Project Title:** MediConnect — Book a Doctor App  
**Domain:** Healthcare Appointment Scheduling & Clinical Management  
**Stack:** MongoDB Atlas (`project4`), Express.js (ES Modules MVC), React 18 + Vite 6 + Tailwind CSS v4 + Recharts, Node.js  
**Live Frontend URL:** https://mediconnect-app-one.vercel.app  
**Live Backend API URL:** https://mediconnect-api.vercel.app  
**Live API Health Endpoint:** https://mediconnect-api.vercel.app/api/health  
**GitHub Repository:** https://github.com/FaraFuru/book-a-doctor-app  

---

## 1. Executive Summary & Problem Statement

Hospitals and outpatient clinics frequently suffer from overcrowded waiting rooms, fragmented phone-based booking, scheduling collisions, and opaque specialist availability. Patients struggle to identify the right medical specialist for their symptoms, while administrators lack centralized visibility into clinician verification and operational throughput.

**MediConnect** solves these challenges through a centralized, cloud-deployed MERN platform featuring:
- **Multi-Role Clinical Workspaces**: Dedicated experiences for **Patients**, **Doctors**, and **Hospital Administrators** governed by Role-Based Access Control (RBAC).
- **Conflict-Free Live Slot Scheduling**: Real-time slot occupancy lookup paired with server-enforced HTTP 409 double-booking guards.
- **Two Concrete Healthcare Innovations**: (1) a **Smart Symptom Triage & Doctor Recommendation Engine + Specialty Fee Fairness Analyzer**, and (2) **Cryptographically Signed (SHA-256) Printable Digital After-Visit Summaries & E-Prescriptions**.
- **Executive Analytics & Governance**: Live MongoDB aggregation pipelines rendered via Recharts with one-click CSV export and an immutable platform audit log.

---

## 2. System Architecture & Technology Stack

MediConnect follows a decoupled **Client–Server MVC architecture** deployed on serverless cloud infrastructure:

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Presentation (SPA)** | React 18, Vite 6, Tailwind CSS v4, React Router v6, Recharts, Lucide React | Role-based dashboards, native HTML `<dialog>` modals, container-query responsive tables, data visualizations, print-ready E-Prescriptions |
| **API & Business Logic** | Node.js (ES Modules), Express 4, Axios (Client), Multer, Crypto | Stateless JWT auth, RBAC guards, Clinical Triage Engine, authoritative server-side fee calculation, serverless-safe multipart uploads |
| **Data Persistence** | MongoDB Atlas (`Cluster0 / project4`), Mongoose 8 ODM | Indexed document collections (`users`, `doctors`, `appointments`, `auditlogs`), multi-stage aggregation pipelines |
| **Cloud & CI/CD** | Vercel Serverless (`@vercel/node` + SPA rewrite), GitHub Actions | Zero-downtime production hosting, automated syntax & bundle verification on every push |

### Bundle Optimization (`Client/vite.config.js`)
Vite `manualChunks` splits third-party libraries into dedicated cacheable vendor bundles (`react-vendor`, `ui-vendor`, `charts-vendor`), keeping the production build clean at **0 errors and 0 chunk-size warnings**.

---

## 3. Database Design & Entity Relationships (`project4`)

### Collection Overview

1. **`users` (`Server/models/User.js`)**
   - Stores patient, doctor, and admin identities.
   - Fields: `fullName` (auto-capitalized setter), `email` (unique, lowercase), `password` (`bcryptjs` 10-round hash, `select: false`), `phone`, `role` (`patient | doctor | admin`), `isDoctor`, `dateOfBirth`, `bloodGroup`, `allergies`, `emergencyContact`, `notifications[]`, `seenNotifications[]`, `documents[]`, `isActive`.
2. **`doctors` (`Server/models/Doctor.js`)**
   - **One-to-One** link to `users` via unique `userId` foreign key.
   - Fields: `userId`, `fullName`, `email`, `phone`, `hospital`, `city`, `address`, `specialization`, `qualifications`, `licenseNumber`, `experience`, `fees`, `timings { start, end }`, `availableSlots[]`, `consultationTypes[]`, `languages[]`, `bio`, `avatar`, `rating`, `reviewCount`, `status (pending | approved | rejected)`.
   - Compound Indexes: `(specialization, status)` and `(city, status)`.
3. **`appointments` (`Server/models/Appointment.js`)**
   - **Many-to-One** links to `users` (`userId`) and `doctors` (`doctorId`).
   - Fields: `bookingCode` (unique), `userId`, `doctorId`, `userInfo`, `doctorInfo`, `date`, `timeSlot`, `consultationType`, `reasonForVisit`, `symptoms[]`, `triageUrgency`, `triageScore`, `consultationFee`, `platformFee`, `totalAmount`, `document`, `status (pending | approved | completed | rejected | cancelled)`, `visitSummary { diagnosis, prescription[], followUpNotes, followUpDate, signedBy, signedAt, verificationHash }`.
   - Compound Indexes: `(doctorId, date, timeSlot)` for O(log n) conflict checking, `(userId, createdAt)` for patient history.
4. **`auditlogs` (`Server/models/AuditLog.js`)**
   - Immutable governance trail capturing `actorId`, `actorName`, `actorRole`, `action`, `targetType`, `targetId`, `details`, and `createdAt`.

---

## 4. Complete RESTful API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Live DB connectivity, database name, collection counts, uptime |
| `POST` | `/api/auth/register` | Public | Registers a patient account (HTTP 409 on duplicate email) |
| `POST` | `/api/auth/login` | Public | Authenticates user via bcryptjs and issues 7-day JWT |
| `GET` | `/api/auth/me` | Auth | Returns sanitized user profile, notifications, and doctor application |
| `PUT` | `/api/auth/profile` | Auth | Updates patient medical profile (blood group, allergies, emergency contact) |
| `POST` | `/api/auth/notifications/mark-read` | Auth | Moves unread notifications to `seenNotifications` |
| `DELETE` | `/api/auth/notifications` | Auth | Clears read notifications |
| `GET` | `/api/doctors` | Public | Lists approved doctors with filters, sorting, and Specialty Fee Fairness |
| `GET` | `/api/doctors/symptoms` | Public | Returns the clinical symptom catalog for Smart Triage |
| `POST` | `/api/doctors/recommend` | Public | **Innovation #1**: Evaluates triage urgency & ranks doctors by Match Score |
| `GET` | `/api/doctors/:id?date=YYYY-MM-DD` | Public | Returns doctor profile and live `bookedSlots` for conflict-free selection |
| `POST` | `/api/doctors/apply` | Auth | Submits clinician application (`status: pending`), notifies Admins (409 on dup) |
| `GET` / `PUT` | `/api/doctors/me/profile` | Doctor | Fetches or updates logged-in doctor's fees, timings, hospital, and bio |
| `GET` | `/api/doctors/me/analytics` | Doctor | MongoDB aggregation of doctor revenue, status breakdown, unique patients |
| `POST` | `/api/appointments` | Auth | Books appointment with Multer upload, server-side fee calc, and 409 lock |
| `GET` | `/api/appointments/my` | Auth | Lists logged-in patient's appointments and E-Prescriptions |
| `GET` | `/api/appointments/doctor` | Doctor | Lists incoming & scheduled appointments for logged-in doctor |
| `PATCH` | `/api/appointments/:id/status` | Doctor | Approves/rejects/completes visit; **Innovation #2** signs SHA-256 E-Prescription |
| `PATCH` | `/api/appointments/:id/cancel` | Patient | Cancels pending/approved appointment and alerts the doctor |
| `GET` | `/api/appointments/:id/document` | Owner/Dr/Admin | RBAC-verified, path-traversal-safe medical record download |
| `GET` | `/api/admin/analytics` | Admin | Multi-pipeline MongoDB aggregation (KPIs, specialty, monthly trend, top doctors) |
| `GET` / `PATCH` | `/api/admin/doctors` & `/:id/status` | Admin | Reviews applications and approves/rejects (atomically syncs `user.role`) |
| `GET` / `PATCH` | `/api/admin/users` & `/:id/toggle` | Admin | Lists users (password-free) and activates/suspends non-admin accounts |
| `GET` | `/api/admin/appointments` | Admin | Platform-wide appointment oversight |
| `GET` | `/api/admin/audit-logs` | Admin | Returns immutable governance audit logs |

---

## 5. Domain Innovations

### Innovation #1: Smart Symptom Triage & Doctor Recommendation Engine + Specialty Fee Fairness
- **Clinical Need**: Patients often book the wrong specialty or fail to recognize urgent symptom clusters.
- **Implementation (`Server/utils/triageEngine.js`, `Client/src/components/SymptomTriagePanel.jsx`)**:
  - Maps selected symptoms and free-text notes to target medical specialties and computes a weighted **Triage Score (0–100)** classifying urgency into `Routine`, `Moderate`, or `Urgent` (displaying an explicit emergency advisory for cardiac/neurological red flags).
  - Ranks all approved doctors with a deterministic **Match Score**: Specialty Fit (50%), Experience & Slot Availability (25%), Fee Fairness vs. Specialty Median + City/Mode Match (15%), and Rating (10%).
  - Computes real-time **Specialty Median Fees** across approved doctors so every card displays whether a fee is a *Value Rate*, *Fair Market*, or *Premium Specialist*.

### Innovation #2: Cryptographically Signed Digital After-Visit Summary & Printable E-Prescription
- **Clinical Need**: Paper prescriptions are easily lost, illegible, or forged, and patients lack a structured post-visit record.
- **Implementation (`Server/utils/prescriptionCrypto.js`, `Client/src/components/PrescriptionModal.jsx`)**:
  - Doctors complete visits by filling diagnosis, structured medication rows (medicine, dosage, duration, instructions), and follow-up dates inside a native `<dialog>` composer.
  - The server computes a deterministic 16-character **SHA-256 Verification Hash** over `bookingCode | doctorName | licenseNumber | diagnosis | signedAt`.
  - Patients and clinicians view and print the E-Prescription with clean `@media print` CSS formatting.

---

## 6. Security Threat Model & Scalability

| Threat / Risk | Mitigation Implemented |
| :--- | :--- |
| **Privilege Escalation** | Public `/api/auth/register` strictly assigns `role: 'patient'`. Doctor privileges require Admin approval; Admin accounts cannot be self-registered. |
| **Broken Access Control (IDOR)** | Every protected endpoint verifies JWT via `protect` and checks ownership (`appointment.userId`, `doctor._id`) or role (`authorize('admin')`). Document downloads restrict access strictly to patient owner, assigned doctor, or admin. |
| **Client-Side Price Tampering** | Consultation fee, 8% care fee, and `totalAmount` are calculated authoritatively on the server from `Doctor.fees`; client-supplied totals are ignored. |
| **Double-Booking Race / Conflicts** | Server checks active bookings on `(doctorId, date, timeSlot)` before insertion and returns HTTP 409 Conflict; frontend pre-disables booked slots in real time. |
| **Path Traversal & Malicious Uploads** | Multer enforces MIME whitelist (PDF/PNG/JPG/WEBP/TXT) and 5 MB cap; downloads sanitize filenames via `path.basename()`. |
| **Credential Exposure** | Passwords hashed with `bcryptjs` (10 rounds) and excluded globally via `select: false`; `.env` and `.env.local` excluded via `.gitignore`. |
| **Serverless Cold-Start & Scaling** | Cached Mongoose connection promise (`Server/config/db.js`) prevents connection storms; Multer writes to `os.tmpdir()` on Vercel's read-only `/var/task` filesystem; compound MongoDB indexes ensure low-latency queries under growth. |

---

## 7. Accessibility & Inclusive Design (WCAG 2.1 AA)

Following **Modern Web Guidance**, MediConnect embeds accessibility natively across the interface:
- **Native HTML `<dialog>` Modals**: Booking, E-Prescription Viewer, and E-Prescription Composer use `<dialog>` with `showModal()`, providing browser-native top-layer rendering, inert background containment, `Esc` dismissal, focus restoration, and `overscroll-behavior: contain` without brittle custom focus traps.
- **Semantic Landmarks**: Uses `<header>`, `<nav aria-label>`, `<main>`, `<search>` for the doctor filter bar, `<fieldset>`/`<legend>` for form groupings, and `aria-live="polite"` for triage announcements.
- **Accessible Forms & Auth**: Visible `<label htmlFor>` pairings, semantic `autocomplete` attributes (`username`, `current-password`, `new-password`, `name`, `tel`), high-contrast `:focus-visible` outlines (`3px solid #0f766e`), and password visibility toggle using `aria-pressed`.
- **Container-Query Responsive Data Tables**: All Patient, Doctor, and Admin tables sit inside keyboard-scrollable (`tabIndex={0}`, `role="region"`) wrappers using `@container (width < 640px)` to stack rows cleanly with `data-label` headers on small viewports.
- **Color Contrast & Non-Color Cues**: Medical teal (`#0F766E`) and slate-900 typography exceed 4.5:1 WCAG AA contrast, paired with explicit text badges and icons.

---

## 8. Automated Testing & Verification Matrix

`Server/tests/api.test.js` (`npm test`) executes **15 automated end-to-end HTTP integration assertions** against live Express routes and MongoDB Atlas:

| # | Test Scenario | Expected Outcome | Status |
| :-: | :--- | :--- | :-: |
| 1 | `GET /api/health` | HTTP 200, `database: connected`, ≥ 8 approved doctors | PASS |
| 2 | Multi-role Login (Patient, Doctor, Admin) | HTTP 200, valid JWT + accurate role payload | PASS |
| 3 | Register + Duplicate Email Guard | HTTP 201 on first signup, HTTP 409 on duplicate | PASS |
| 4 | Admin RBAC Enforcement | HTTP 401 unauthenticated, HTTP 403 for Patient | PASS |
| 5 | Doctor Directory & Fee Fairness | HTTP 200, Cardiology filter + `feeFairness` label | PASS |
| 6 | Innovation #1: Smart Symptom Triage | Urgent Cardiology triage + Match Score ≥ 85% | PASS |
| 7 | Appointment Booking & Server Fee Calc | HTTP 201, `$165 + $13 = $178` authoritative total | PASS |
| 8 | Double-Booking Slot Lock | HTTP 409 Conflict for identical doctor/date/slot | PASS |
| 9 | Live Slot Availability Lookup | `bookedSlots` immediately contains booked slot | PASS |
| 10 | Patient Approval RBAC Block | HTTP 403 when patient attempts status mutation | PASS |
| 11 | Innovation #2: Signed E-Prescription | HTTP 200, `completed` + 16-char SHA-256 hash | PASS |
| 12 | Notification Lifecycle | Unread notification received & moved to seen | PASS |
| 13 | Doctor Application + Admin Approval Sync | 201 apply → 409 duplicate → 200 approve → `role: doctor` | PASS |
| 14 | Doctor Studio Analytics Aggregation | Accurate revenue & booking count aggregation | PASS |
| 15 | Admin Analytics & Audit Logs | Live specialty, monthly trend, gross volume & logs | PASS |

---

## 9. Engineering Challenges Overcome

1. **Windows Local DNS SRV Lookup Failures for MongoDB Atlas**: Node.js on Windows occasionally fails `querySrv ECONNREFUSED` against default ISP DNS resolvers. Resolved cleanly in `Server/config/db.js` by applying `dns.setServers(['8.8.8.8', '1.1.1.1'])` with `family: 4` when running locally outside Vercel.
2. **Vercel Serverless Read-Only Filesystem for Medical Document Uploads**: Standard `multer({ dest: 'uploads/' })` crashes with `EROFS` on Vercel (`/var/task` is read-only). Resolved via `getUploadDir()` dynamically selecting `path.join(os.tmpdir(), 'mediconnect-uploads')` on Vercel while preserving local `Server/uploads/` in development.
3. **ESM Import Hoisting in Automated Integration Tests**: Importing Express `app` inside ES Module test files initially started port 5000 before test flags took effect. Resolved using `fileURLToPath(import.meta.url)` direct-entry detection in `Server/server.js` so test suites and serverless adapters import `app` cleanly without port contention.
4. **Zero-Warning Production Bundle with Recharts**: Recharts + D3 normally trigger Vite's >500 kB chunk warning. Configured explicit `manualChunks` splitting (`react-vendor`, `ui-vendor`, `charts-vendor`) in `Client/vite.config.js`, achieving a 4.0s build with **0 errors and 0 warnings**.
