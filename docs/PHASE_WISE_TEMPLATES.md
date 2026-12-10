# MediConnect — Phase-Wise Project Templates (Weeks 1–5)

**Project Name:** Book a Doctor App (MediConnect)  
**Domain:** Healthcare  
**Architecture:** MERN Stack (MongoDB Atlas, Express.js, React 18 + Vite 6 + Tailwind CSS v4, Node.js ES Modules)  
**Repository:** https://github.com/FaraFuru/book-a-doctor-app  

---

## Week 1 — Milestone 1: Project Setup and Configuration

| Attribute | Details |
| :--- | :--- |
| **Phase Objective** | Establish the MERN monorepo structure, configure build pipelines, install core dependencies, and connect version control cleanly. |
| **Status** | Completed (100%) |
| **Estimated vs. Actual Hours** | 8h Estimated / 7.5h Actual |

### Completed Tasks & Verification Evidence
1. **Toolchain & Runtime Setup**: Verified Node.js v24.16+, npm v11+, Git, and MongoDB Atlas cluster (`Cluster0 / project4`).
2. **Monorepo Scaffolding**: Created separated `Client/` (React 18 + Vite 6 + Tailwind CSS v4) and `Server/` (Express ES Modules MVC: `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `utils/`, `tests/`, `api/`).
3. **Frontend Dependencies**: Installed `react`, `react-dom`, `react-router-dom`, `axios`, `lucide-react`, `recharts`, `react-hot-toast`, and `@tailwindcss/vite`; configured Vite `manualChunks` (`react-vendor`, `charts-vendor`, `ui-vendor`) for optimal bundle splitting.
4. **Backend Dependencies**: Installed `express`, `mongoose`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`, `multer`, and `nodemon`.
5. **Security & CI Foundation**: Created clean `.gitignore` (excluding `.env`, `.env.local`, `.vercel`, `node_modules/`, `dist/`), `Server/.env.example`, and `.github/workflows/ci.yml`.

---

## Week 2 — Milestone 2: Backend Development

| Attribute | Details |
| :--- | :--- |
| **Phase Objective** | Build the Express MVC server, JWT + bcryptjs authentication, role-based access control, file upload pipeline, clinical innovations, and centralized error handling. |
| **Status** | Completed (100%) |
| **Estimated vs. Actual Hours** | 14h Estimated / 13.5h Actual |

### Completed Tasks & Verification Evidence
1. **Express Server & Serverless Adapter**: Built `Server/server.js` with multi-origin comma-separated `CLIENT_URL` CORS, JSON body parsing, `/api/health` telemetry endpoint, and `Server/api/index.js` + `Server/vercel.json` for zero-config Vercel Serverless deployment.
2. **Authentication & RBAC (`middleware/authMiddleware.js`)**: Implemented `bcryptjs` password hashing (10 salt rounds), 7-day JWT signing, `protect` Bearer verifier, and `authorize('admin' | 'doctor')` middleware enforcing strict HTTP 401/403 guards.
3. **Serverless-Safe Medical Uploads (`middleware/uploadMiddleware.js`)**: Configured Multer with strict MIME-type filtering (PDF/PNG/JPG/WEBP/TXT, 5 MB limit) routing to `os.tmpdir()/mediconnect-uploads` on Vercel and `Server/uploads/` locally, plus path-traversal protection (`path.basename`) on document downloads.
4. **Domain Controllers & Clinical Innovations**:
   - `authController.js`: Registration (least-privilege patient default), login, profile management, unread/seen notification management.
   - `doctorController.js` + `utils/triageEngine.js`: Approved doctor directory with **Specialty Fee Fairness Analyzer**, **Smart Symptom Triage & Match Scorer** (`POST /api/doctors/recommend`), live slot availability lookup, doctor application submission (with HTTP 409 duplicate guard), and doctor earnings aggregation.
   - `appointmentController.js` + `utils/prescriptionCrypto.js`: Authoritative server-side fee calculation, double-booking conflict lock (HTTP 409), doctor approval/completion workflow, and **SHA-256 Verified Digital E-Prescription** signing.
   - `adminController.js`: Doctor approval/rejection (atomic sync of `user.isDoctor` and `user.role`), user governance, immutable `AuditLog` feed, and MongoDB executive analytics aggregations.
5. **Centralized Error Handling (`middleware/errorMiddleware.js`)**: Unified JSON formatting for Mongoose `CastError`, `ValidationError`, duplicate key `11000` (HTTP 409), Multer size errors, and 404 routes.

---

## Week 3 — Milestone 3: Database Integration

| Attribute | Details |
| :--- | :--- |
| **Phase Objective** | Integrate MongoDB Atlas with resilient connection caching, relational Mongoose schemas, compound indexes, aggregation pipelines, and idempotent demo seeding. |
| **Status** | Completed (100%) |
| **Estimated vs. Actual Hours** | 10h Estimated / 9.5h Actual |

### Completed Tasks & Verification Evidence
1. **Resilient Atlas Connector (`Server/config/db.js`)**: Implemented cached connection promise for serverless reuse and Windows local SRV DNS resolution fix (`dns.setServers(['8.8.8.8', '1.1.1.1'])` with `family: 4` and 20s timeout) connected to `/project4`.
2. **Structured Schemas & ER Relationships**:
   - `User` (`users`): Patient/doctor/admin identities, health profile (`bloodGroup`, `allergies`, `emergencyContact`), `notifications[]`, `seenNotifications[]`, `documents[]`.
   - `Doctor` (`doctors`): One-to-one `userId` FK → `User`, hospital/city/address, specialization, license number, experience, fees, clinic timings, `availableSlots[]`, `status`.
   - `Appointment` (`appointments`): Many-to-one `userId` → `User` and `doctorId` → `Doctor`, `bookingCode`, live `date` + `timeSlot`, server-calculated fees, `triageUrgency`, uploaded `document`, and `visitSummary` (with `prescription[]` and SHA-256 `verificationHash`).
   - `AuditLog` (`auditlogs`): Chronological governance trail across all sensitive mutations.
3. **Indexing & Aggregations**: Added indexes on `(specialization, status)`, `(doctorId, date, timeSlot)`, `(userId, createdAt)`, and implemented multi-stage `$group`/`$match`/`$sort` pipelines for Doctor Studio and Admin Console analytics.
4. **Idempotent Seeder (`Server/seed.js`)**: Populates 14 users, 10 doctors (8 approved across 8 specialties + 2 pending for Admin verification queue), 12 historical/upcoming appointments (with signed E-Prescriptions), and 4 audit logs; verified all 8 remote doctor portrait URLs return HTTP 200.

---

## Week 4 — Milestone 4: Frontend Development

| Attribute | Details |
| :--- | :--- |
| **Phase Objective** | Build a responsive, WCAG 2.1 AA accessible multi-role React application integrating all backend APIs, analytics charts, and clinical workflows. |
| **Status** | Completed (100%) |
| **Estimated vs. Actual Hours** | 14h Estimated / 13.5h Actual |

### Completed Tasks & Verification Evidence
1. **Application Shell & Routing (`App.jsx`, `Navbar.jsx`, `AuthContext.jsx`)**: Implemented JWT-persisted auth context, `ProtectedRoute` RBAC wrapper, role-aware sticky navigation bar with live unread notification badge, and mobile drawer.
2. **Accessible Auth & One-Click Evaluation (`AuthPage.jsx`)**: Sign In / Register tabs with explicit `<label>` associations, `autocomplete`, password visibility toggle (`aria-pressed`), and 3 One-Click Demo Login buttons (Patient, Doctor, Admin).
3. **Patient Portal (`PatientDashboard.jsx`, `BookingModal.jsx`, `SymptomTriagePanel.jsx`, `PrescriptionModal.jsx`)**:
   - Semantic `<search>` doctor directory with live specialty, city, consultation mode, and sort filters + Fee Fairness badges.
   - Interactive **Smart Symptom Triage** panel with urgency advisory and Match Score ranking.
   - Native HTML `<dialog>` booking modal with real-time booked-slot locking, multipart file upload, and server-aligned fee breakdown.
   - Appointment history table (container-query responsive), Doctor Application form, Notification center, Medical Profile editor, and Printable SHA-256 E-Prescription dialog.
4. **Doctor Practice Studio (`DoctorDashboard.jsx`)**: Appointment approval/rejection queue, patient document downloads, dynamic **E-Prescription & Visit Summary Composer** (`<dialog>`), Recharts practice revenue/status charts, CSV schedule export, and clinic settings editor.
5. **Admin Governance Console (`AdminDashboard.jsx`)**: 4 KPI cards, 3 Recharts visualizations (Specialty BarChart, Monthly Volume AreaChart, Status PieChart), CSV exports, Doctor Verification Queue, User account suspension toggle, and Immutable Audit Log feed.

---

## Week 5 — Milestone 5: Project Implementation, Testing & Deployment

| Attribute | Details |
| :--- | :--- |
| **Phase Objective** | Execute end-to-end automated testing, optimize production builds, deploy backend and frontend live to Vercel, verify live CORS/API health, and package submission deliverables. |
| **Status** | Completed (100%) |
| **Estimated vs. Actual Hours** | 8h Estimated / 7.5h Actual |

### Completed Tasks & Verification Evidence
1. **Automated API Integration Suite (`Server/tests/api.test.js`)**: Verified 15/15 end-to-end assertions covering `/api/health`, multi-role login, duplicate email 409, RBAC 401/403 guards, Fee Fairness, Smart Triage Match Scoring, server-side pricing, double-booking 409 conflict, live booked slots, SHA-256 E-Prescription issuance, notification lifecycle, doctor application + admin approval sync, and MongoDB analytics aggregations.
2. **Production Build Verification**: Executed `npm run build` in `Client/` with **0 errors and 0 warnings** via Vite `manualChunks` code-splitting.
3. **Live Cloud Deployment (Vercel)**: Deployed Express Serverless API (`mediconnect-api`) and React SPA (`mediconnect-app`) to Vercel production, verifying live `/api/health`, `/api/doctors`, frontend HTTP 200, and cross-origin login.
4. **Clean Deliverable Packaging**: Synced repository safely with Skill Wallet (preserving `deliverables/` and `tasks/`), updated `README.md` with Live Demo URL, and generated clean archive + PDF deliverables outside the repo.

---

## Effort Summary Matrix

| Milestone | Estimated Hours | Actual Hours | Utilization | Status |
| :--- | :---: | :---: | :---: | :---: |
| Milestone 1: Setup & Configuration | 8.0h | 7.5h | 93.8% | Done |
| Milestone 2: Backend Development | 14.0h | 13.5h | 96.4% | Done |
| Milestone 3: Database Integration | 10.0h | 9.5h | 95.0% | Done |
| Milestone 4: Frontend Development | 14.0h | 13.5h | 96.4% | Done |
| Milestone 5: Implementation & Deployment | 8.0h | 7.5h | 93.8% | Done |
| **Total Capstone Effort** | **54.0h** | **51.5h** | **95.4%** | **100% Complete** |

