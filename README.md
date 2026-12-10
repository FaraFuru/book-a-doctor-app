# MediConnect — Book a Doctor App (MERN Healthcare Platform)

**Status:** completed  
**Domain:** Healthcare  
**Progress:** 100%  

[![MediConnect CI](https://github.com/FaraFuru/book-a-doctor-app/actions/workflows/ci.yml/badge.svg)](https://github.com/FaraFuru/book-a-doctor-app/actions)

**Live Demo (Vercel Frontend):** https://mediconnect-app-one.vercel.app  
**Live API (Vercel Serverless):** https://mediconnect-api.vercel.app  
**Live API Health Check:** https://mediconnect-api.vercel.app/api/health  

---

## Overview

**MediConnect** is a full-stack MERN healthcare appointment scheduling and clinical workflow platform built to eliminate long waiting times, scheduling collisions, and manual paperwork for **Patients**, **Doctors**, and **Hospital Administrators**.

### Key Features & Clinical Innovations
- **Multi-Role Dashboards (RBAC)**:
  - **Patient Portal**: Browse/filter approved specialists, real-time slot locking (prevents double-booking), multipart medical record upload, appointment tracking/cancellation, Apply as Doctor workflow, notification center, and medical profile management.
  - **Doctor Practice Studio**: Approve/reject/complete patient bookings, download uploaded patient medical documents, issue verifiable digital prescriptions, configure clinic fees/timings, and view Recharts practice earnings analytics + CSV export.
  - **Admin Governance Console**: Verify pending doctor applications (atomically syncing user roles & sending notifications), oversee all users and bookings, inspect MongoDB aggregation analytics (Recharts + CSV export), and audit every mutation via an immutable Audit Log.
- **Clinical Innovation #1 — Smart Symptom Triage & Specialist Match Engine + Specialty Fee Fairness**: Evaluates patient symptoms into clinical urgency levels (`Routine` / `Moderate` / `Urgent`), recommends target specialties, ranks approved doctors by a 0–100% Match Score, and benchmarks consultation fees against real-time specialty medians.
- **Clinical Innovation #2 — Cryptographically Signed Digital After-Visit Summary & Printable E-Prescription**: Doctors issue structured diagnoses and medication plans signed with a deterministic SHA-256 verification hash; patients and clinicians can print clean medical receipts/prescriptions via native `<dialog>` print styling.
- **WCAG 2.1 AA Accessibility**: Native HTML `<dialog>` modals, semantic `<search>` landmarks, container-query responsive tables (`@container`), `aria-pressed` password visibility toggles, and high-contrast focus indicators.

---

## One-Click Demo Accounts

All pre-seeded demo accounts are available via **1-Click Demo Login** on `/auth` (password: `Password123!`):

| Role | Name | Email | Workspace |
| :--- | :--- | :--- | :--- |
| **Patient** | Daniel Morgan | `patient@mediconnect.health` | `/dashboard` |
| **Doctor** | Dr. Clara Vance (Cardiology) | `doctor@mediconnect.health` | `/doctor` |
| **Admin** | Evelyn Carter | `admin@mediconnect.health` | `/admin` |

---

## Tech Stack

- **Frontend (`Client/`)**: React 18, Vite 6 (`manualChunks` code-splitting), Tailwind CSS v4, React Router v6, Axios, Lucide React, Recharts, React Hot Toast.
- **Backend (`Server/`)**: Node.js (ES Modules), Express 4 (MVC), Mongoose 8, MongoDB Atlas (`project4`), `bcryptjs`, `jsonwebtoken`, `multer` (serverless-safe `os.tmpdir()`), CORS.
- **Testing & CI**: 15 automated end-to-end API integration assertions (`npm test` in `Server/`) + GitHub Actions CI (`.github/workflows/ci.yml`).

---

## Local Development Setup

### 1. Configure Backend (`Server/`)
```bash
cd Server
npm install
# Copy .env.example to .env and configure MONGO_URI & JWT_SECRET
npm run seed
npm test
npm run dev
```

### 2. Configure Frontend (`Client/`)
```bash
cd Client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` (proxying `/api` to `http://localhost:5000`).

---

## Documentation
- [Project Documentation](docs/PROJECT_DOCUMENTATION.md)
- [Phase-Wise Templates (Weeks 1–5)](docs/PHASE_WISE_TEMPLATES.md)
- [Work Breakdown Structure](tasks/WBS.md)
