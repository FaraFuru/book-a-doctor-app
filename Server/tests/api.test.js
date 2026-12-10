import assert from 'node:assert/strict';
import http from 'node:http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
dotenv.config();

import app from '../server.js';
import connectDB from '../config/db.js';
import { seedDatabase } from '../seed.js';

let server;
let baseUrl;
let passed = 0;

const request = async (method, path, { token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json };
};

const runTest = async (name, fn) => {
  try {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    throw err;
  }
};

const main = async () => {
  console.log('\n=== MediConnect Automated End-to-End API Integration Tests ===\n');
  await connectDB();
  await seedDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  let patientToken;
  let doctorToken;
  let adminToken;
  let newApplicantToken;
  let approvedDoctorId;
  let createdAppointmentId;
  let appliedDoctorId;

  const futureSlotDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 12);
    return d.toISOString().slice(0, 10);
  })();

  await runTest('1. GET /api/health returns 200 and connected DB counts', async () => {
    const res = await request('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.database, 'connected');
    assert.ok(res.data.counts.approvedDoctors >= 8);
  });

  await runTest('2. POST /api/auth/login authenticates demo Patient, Doctor, and Admin', async () => {
    const [p, d, a] = await Promise.all([
      request('POST', '/api/auth/login', {
        body: { email: 'patient@mediconnect.health', password: 'Password123!' },
      }),
      request('POST', '/api/auth/login', {
        body: { email: 'doctor@mediconnect.health', password: 'Password123!' },
      }),
      request('POST', '/api/auth/login', {
        body: { email: 'admin@mediconnect.health', password: 'Password123!' },
      }),
    ]);
    assert.equal(p.status, 200);
    assert.equal(p.data.user.role, 'patient');
    assert.equal(d.status, 200);
    assert.equal(d.data.user.role, 'doctor');
    assert.equal(a.status, 200);
    assert.equal(a.data.user.role, 'admin');
    patientToken = p.data.token;
    doctorToken = d.data.token;
    adminToken = a.data.token;
  });

  await runTest('3. POST /api/auth/register creates new user and prevents duplicate email (409)', async () => {
    const payload = {
      fullName: 'Test Applicant',
      email: 'applicant.test@mediconnect.health',
      password: 'Password123!',
      phone: '+1 (555) 900-1234',
    };
    const res1 = await request('POST', '/api/auth/register', { body: payload });
    assert.equal(res1.status, 201);
    assert.equal(res1.data.user.role, 'patient');
    newApplicantToken = res1.data.token;

    const res2 = await request('POST', '/api/auth/register', { body: payload });
    assert.equal(res2.status, 409);
  });

  await runTest('4. RBAC blocks unauthenticated (401) and non-admin (403) access to Admin Analytics', async () => {
    const unauth = await request('GET', '/api/admin/analytics');
    assert.equal(unauth.status, 401);

    const forbidden = await request('GET', '/api/admin/analytics', { token: patientToken });
    assert.equal(forbidden.status, 403);
  });

  await runTest('5. GET /api/doctors returns approved doctors with Specialty Fee Fairness metadata', async () => {
    const res = await request('GET', '/api/doctors?specialization=Cardiology');
    assert.equal(res.status, 200);
    assert.ok(res.data.data.length >= 1);
    assert.ok(res.data.data[0].feeFairness?.label);
    approvedDoctorId = res.data.data[0]._id;
  });

  await runTest('6. Innovation #1: POST /api/doctors/recommend computes Urgent Cardiology triage & Match Score', async () => {
    const res = await request('POST', '/api/doctors/recommend', {
      body: {
        symptoms: ['chest_pain', 'shortness_breath'],
        reason: 'Chest tightness when walking upstairs',
        city: 'San Francisco',
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.triage.triageUrgency, 'urgent');
    assert.equal(res.data.triage.recommendedSpecialties[0], 'Cardiology');
    assert.ok(res.data.recommendations[0].matchScore >= 85);
    assert.equal(res.data.recommendations[0].specialization, 'Cardiology');
  });

  await runTest('7. POST /api/appointments calculates server-side fees & books slot', async () => {
    const res = await request('POST', '/api/appointments', {
      token: patientToken,
      body: {
        doctorId: approvedDoctorId,
        date: futureSlotDate,
        timeSlot: '11:30',
        consultationType: 'In-Person',
        reasonForVisit: 'Cardiac checkup',
        symptoms: ['high_bp'],
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.data.consultationFee, 165);
    assert.equal(res.data.data.platformFee, 13);
    assert.equal(res.data.data.totalAmount, 178);
    assert.equal(res.data.data.status, 'pending');
    createdAppointmentId = res.data.data._id;
  });

  await runTest('8. Double-booking the same doctor/date/slot is blocked with HTTP 409 Conflict', async () => {
    const res = await request('POST', '/api/appointments', {
      token: newApplicantToken,
      body: {
        doctorId: approvedDoctorId,
        date: futureSlotDate,
        timeSlot: '11:30',
        consultationType: 'In-Person',
        reasonForVisit: 'Conflicting slot booking',
      },
    });
    assert.equal(res.status, 409);
  });

  await runTest('9. GET /api/doctors/:id?date=... reflects live bookedSlots', async () => {
    const res = await request('GET', `/api/doctors/${approvedDoctorId}?date=${futureSlotDate}`);
    assert.equal(res.status, 200);
    assert.ok(res.data.data.bookedSlots.includes('11:30'));
  });

  await runTest('10. RBAC blocks Patient from approving appointments (403)', async () => {
    const res = await request('PATCH', `/api/appointments/${createdAppointmentId}/status`, {
      token: patientToken,
      body: { status: 'approved' },
    });
    assert.equal(res.status, 403);
  });

  await runTest('11. Innovation #2: Doctor completes appointment & issues SHA-256 signed E-Prescription', async () => {
    const res = await request('PATCH', `/api/appointments/${createdAppointmentId}/status`, {
      token: doctorToken,
      body: {
        status: 'completed',
        doctorNotes: 'Stable vitals.',
        visitSummary: {
          diagnosis: 'Controlled Stage 1 Hypertension',
          prescription: [
            {
              medicine: 'Lisinopril 10mg',
              dosage: '1 tablet daily',
              duration: '30 days',
              instructions: 'Take in morning',
            },
          ],
          followUpNotes: 'Continue daily walks and recheck in 4 weeks.',
          followUpDate: futureSlotDate,
        },
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.status, 'completed');
    assert.equal(res.data.data.visitSummary.prescription.length, 1);
    assert.equal(res.data.data.visitSummary.verificationHash.length, 16);
  });

  await runTest('12. Patient receives notification and can mark notifications as read', async () => {
    const me = await request('GET', '/api/auth/me', { token: patientToken });
    assert.equal(me.status, 200);
    assert.ok(me.data.user.notifications.length >= 1);

    const readRes = await request('POST', '/api/auth/notifications/mark-read', { token: patientToken });
    assert.equal(readRes.status, 200);
    assert.equal(readRes.data.user.notifications.length, 0);
    assert.ok(readRes.data.user.seenNotifications.length >= 1);
  });

  await runTest('13. User applies as Doctor (201), duplicate blocked (409), Admin approves & syncs role', async () => {
    const apply1 = await request('POST', '/api/doctors/apply', {
      token: newApplicantToken,
      body: {
        hospital: 'City Clinic',
        city: 'Denver',
        address: '100 Main St, Denver, CO',
        specialization: 'Dermatology',
        experience: 6,
        fees: 105,
        licenseNumber: 'CO-MED-55102',
      },
    });
    assert.equal(apply1.status, 201);
    assert.equal(apply1.data.data.status, 'pending');
    appliedDoctorId = apply1.data.data._id;

    const applyDup = await request('POST', '/api/doctors/apply', {
      token: newApplicantToken,
      body: {
        hospital: 'City Clinic',
        city: 'Denver',
        address: '100 Main St, Denver, CO',
        specialization: 'Dermatology',
        experience: 6,
        fees: 105,
      },
    });
    assert.equal(applyDup.status, 409);

    const approveRes = await request('PATCH', `/api/admin/doctors/${appliedDoctorId}/status`, {
      token: adminToken,
      body: { status: 'approved' },
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.data.status, 'approved');

    const applicantMe = await request('GET', '/api/auth/me', { token: newApplicantToken });
    assert.equal(applicantMe.data.user.isDoctor, true);
    assert.equal(applicantMe.data.user.role, 'doctor');
  });

  await runTest('14. Doctor Studio Analytics aggregation returns earnings and status breakdown', async () => {
    const res = await request('GET', '/api/doctors/me/analytics', { token: doctorToken });
    assert.equal(res.status, 200);
    assert.ok(res.data.data.overview.totalAppointments >= 2);
    assert.ok(res.data.data.overview.totalEarnings > 0);
  });

  await runTest('15. Admin Analytics MongoDB Aggregation & Immutable Audit Logs return live telemetry', async () => {
    const [analytics, logs] = await Promise.all([
      request('GET', '/api/admin/analytics', { token: adminToken }),
      request('GET', '/api/admin/audit-logs', { token: adminToken }),
    ]);
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.data.overview.grossVolume > 0);
    assert.ok(analytics.data.data.bySpecialty.length >= 4);
    assert.ok(analytics.data.data.monthlyTrend.length >= 2);
    assert.equal(logs.status, 200);
    assert.ok(logs.data.data.length >= 4);
  });

  console.log(`\nALL ${passed} INTEGRATION TESTS PASSED!\n`);
};

main()
  .then(async () => {
    if (server) server.close();
    await mongoose.connection.close();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('\nTEST SUITE FAILED:', err);
    if (server) server.close();
    await mongoose.connection.close();
    process.exit(1);
  });

