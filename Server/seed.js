import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Doctor from './models/Doctor.js';
import Appointment from './models/Appointment.js';
import AuditLog from './models/AuditLog.js';
import {
  calculateAppointmentPricing,
  computePrescriptionHash,
} from './utils/prescriptionCrypto.js';

dotenv.config();

const DEMO_PASSWORD = 'Password123!';

export const DOCTOR_AVATARS = [
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?auto=format&fit=crop&w=400&q=80',
];

const futureDate = (daysFromNow) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

const pastMonthDate = (monthsAgo, day = 12) => {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.min(day, 26));
  return d.toISOString().slice(0, 10);
};

export const seedDatabase = async () => {
  await connectDB();

  // Clear existing collections for deterministic idempotent seed
  await Promise.all([
    AuditLog.deleteMany({}),
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({}),
  ]);

  // 1. Create Admin Account
  const admin = await User.create({
    fullName: 'Evelyn Carter',
    email: 'admin@mediconnect.health',
    password: DEMO_PASSWORD,
    phone: '+1 (555) 100-0001',
    role: 'admin',
    isDoctor: false,
    bloodGroup: 'O+',
    notifications: [
      {
        type: 'doctor-application',
        title: '2 Pending Doctor Verifications',
        message: 'Dr. Lucas Bennett (Orthopedics) and Dr. Nadia Okafor (Pediatrics) are awaiting credential review.',
        onClickPath: '/admin',
      },
    ],
  });

  // 2. Create Demo Patients
  const patients = await User.create([
    {
      fullName: 'Daniel Morgan',
      email: 'patient@mediconnect.health',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 201-4410',
      role: 'patient',
      isDoctor: false,
      dateOfBirth: '1993-06-14',
      bloodGroup: 'A+',
      allergies: 'Penicillin (mild rash)',
      emergencyContact: 'Rachel Morgan — +1 (555) 201-9988',
      notifications: [
        {
          type: 'appointment-completed',
          title: 'E-Prescription Ready',
          message: 'Dr. Clara Vance signed your Digital After-Visit Summary for booking MC-2026-10001.',
          onClickPath: '/dashboard',
        },
        {
          type: 'appointment-approved',
          title: 'Upcoming Visit Confirmed',
          message: 'Your appointment with Dr. Marcus Chen is confirmed for next week.',
          onClickPath: '/dashboard',
        },
      ],
    },
    {
      fullName: 'Sophia Patel',
      email: 'sophia.patel@mediconnect.health',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 201-4411',
      role: 'patient',
      isDoctor: false,
      dateOfBirth: '1988-11-02',
      bloodGroup: 'B+',
      allergies: 'None reported',
      emergencyContact: 'Rohan Patel — +1 (555) 201-7712',
    },
    {
      fullName: 'Liam Anderson',
      email: 'liam.anderson@mediconnect.health',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 201-4412',
      role: 'patient',
      isDoctor: false,
      dateOfBirth: '1999-03-21',
      bloodGroup: 'O-',
      allergies: 'Dust mites',
      emergencyContact: 'Claire Anderson — +1 (555) 201-8834',
    },
  ]);

  // 3. Create Approved Doctor Users & Profiles
  const approvedDoctorSpecs = [
    {
      fullName: 'Dr. Clara Vance',
      email: 'doctor@mediconnect.health',
      phone: '+1 (555) 310-1001',
      hospital: 'St. Jude Cardiac & Vascular Institute',
      city: 'San Francisco',
      address: '450 Medical Plaza, Suite 310, San Francisco, CA',
      specialization: 'Cardiology',
      qualifications: 'MD, FACC — Johns Hopkins University',
      licenseNumber: 'CA-MED-88412',
      experience: 14,
      fees: 165,
      timings: { start: '09:00', end: '17:00' },
      availableSlots: ['09:00', '10:00', '11:30', '14:00', '15:30', '16:30'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'Spanish'],
      bio: 'Board-certified interventional cardiologist specializing in preventive heart care, arrhythmia management, and non-invasive diagnostics.',
      avatar: DOCTOR_AVATARS[0],
      rating: 4.9,
      reviewCount: 184,
    },
    {
      fullName: 'Dr. Marcus Chen',
      email: 'marcus.chen@mediconnect.health',
      phone: '+1 (555) 310-1002',
      hospital: 'Pacific Neuroscience Center',
      city: 'Seattle',
      address: '1200 Madison Ave, Floor 5, Seattle, WA',
      specialization: 'Neurology',
      qualifications: 'MD, PhD — Stanford Medicine',
      licenseNumber: 'WA-MED-74290',
      experience: 11,
      fees: 155,
      timings: { start: '08:30', end: '16:30' },
      availableSlots: ['08:30', '09:30', '11:00', '13:30', '15:00'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'Mandarin'],
      bio: 'Clinical neurologist treating complex migraines, peripheral neuropathy, and sleep disorders with evidence-based therapies.',
      avatar: DOCTOR_AVATARS[1],
      rating: 4.9,
      reviewCount: 142,
    },
    {
      fullName: 'Dr. Amara Osei',
      email: 'amara.osei@mediconnect.health',
      phone: '+1 (555) 310-1003',
      hospital: 'Harborview Dermatology Clinic',
      city: 'Boston',
      address: '88 Boylston St, Suite 402, Boston, MA',
      specialization: 'Dermatology',
      qualifications: 'MD, FAAD — Harvard Medical School',
      licenseNumber: 'MA-MED-61904',
      experience: 9,
      fees: 110,
      timings: { start: '09:00', end: '17:30' },
      availableSlots: ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'French'],
      bio: 'Specialist in clinical dermatology, autoimmune skin conditions, allergic dermatitis, and digital dermoscopy screening.',
      avatar: DOCTOR_AVATARS[2],
      rating: 4.8,
      reviewCount: 129,
    },
    {
      fullName: 'Dr. Ethan Brooks',
      email: 'ethan.brooks@mediconnect.health',
      phone: '+1 (555) 310-1004',
      hospital: 'Metro Orthopedic & Sports Medicine',
      city: 'Chicago',
      address: '675 N Michigan Ave, Suite 900, Chicago, IL',
      specialization: 'Orthopedics',
      qualifications: 'MD, FAAOS — Northwestern University',
      licenseNumber: 'IL-MED-50381',
      experience: 16,
      fees: 145,
      timings: { start: '08:00', end: '16:00' },
      availableSlots: ['08:00', '09:30', '11:00', '13:00', '14:30'],
      consultationTypes: ['In-Person'],
      languages: ['English'],
      bio: 'Orthopedic surgeon and sports injury specialist focusing on knee arthroscopy, joint preservation, and spine rehabilitation.',
      avatar: DOCTOR_AVATARS[3],
      rating: 4.8,
      reviewCount: 167,
    },
    {
      fullName: 'Dr. Priya Sharma',
      email: 'priya.sharma@mediconnect.health',
      phone: '+1 (555) 310-1005',
      hospital: 'Sunrise Family & Children Hospital',
      city: 'San Francisco',
      address: '2100 Webster St, Suite 210, San Francisco, CA',
      specialization: 'Pediatrics',
      qualifications: 'MD, FAAP — UCSF School of Medicine',
      licenseNumber: 'CA-MED-91834',
      experience: 10,
      fees: 95,
      timings: { start: '08:30', end: '17:00' },
      availableSlots: ['08:30', '09:30', '10:30', '13:30', '15:00', '16:00'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'Hindi'],
      bio: 'Compassionate pediatrician dedicated to newborn wellness, childhood immunization schedules, and adolescent preventive medicine.',
      avatar: DOCTOR_AVATARS[5],
      rating: 5.0,
      reviewCount: 211,
    },
    {
      fullName: 'Dr. David Alvarez',
      email: 'david.alvarez@mediconnect.health',
      phone: '+1 (555) 310-1006',
      hospital: 'Summit General Health Center',
      city: 'Austin',
      address: '300 Congress Ave, Suite 120, Austin, TX',
      specialization: 'General Medicine',
      qualifications: 'MD, FACP — Baylor College of Medicine',
      licenseNumber: 'TX-MED-44821',
      experience: 12,
      fees: 80,
      timings: { start: '08:00', end: '18:00' },
      availableSlots: ['08:00', '09:00', '10:00', '11:00', '14:00', '16:00', '17:00'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'Spanish'],
      bio: 'Internal medicine physician providing comprehensive annual physicals, chronic disease coordination, and acute respiratory care.',
      avatar: DOCTOR_AVATARS[4],
      rating: 4.8,
      reviewCount: 198,
    },
    {
      fullName: 'Dr. Hannah Lindqvist',
      email: 'hannah.lindqvist@mediconnect.health',
      phone: '+1 (555) 310-1007',
      hospital: 'ClearView ENT & Allergy Institute',
      city: 'Seattle',
      address: '509 Olive Way, Suite 600, Seattle, WA',
      specialization: 'ENT',
      qualifications: 'MD — University of Washington',
      licenseNumber: 'WA-MED-66320',
      experience: 8,
      fees: 115,
      timings: { start: '09:00', end: '16:30' },
      availableSlots: ['09:00', '10:30', '13:00', '14:30', '16:00'],
      consultationTypes: ['In-Person', 'Telehealth'],
      languages: ['English', 'Swedish'],
      bio: 'Otolaryngologist specializing in chronic sinusitis, hearing diagnostics, voice therapy, and minimally invasive nasal procedures.',
      avatar: DOCTOR_AVATARS[6],
      rating: 4.7,
      reviewCount: 94,
    },
    {
      fullName: 'Dr. Kenji Takahashi',
      email: 'kenji.takahashi@mediconnect.health',
      phone: '+1 (555) 310-1008',
      hospital: 'OptiCare Vision & Retina Center',
      city: 'Boston',
      address: '243 Charles St, Suite 305, Boston, MA',
      specialization: 'Ophthalmology',
      qualifications: 'MD, PhD — Columbia University',
      licenseNumber: 'MA-MED-82915',
      experience: 13,
      fees: 130,
      timings: { start: '09:00', end: '17:00' },
      availableSlots: ['09:00', '10:00', '11:30', '14:00', '15:30'],
      consultationTypes: ['In-Person'],
      languages: ['English', 'Japanese'],
      bio: 'Retinal and refractive ophthalmologist offering digital ocular imaging, glaucoma screening, and precision vision care.',
      avatar: DOCTOR_AVATARS[7],
      rating: 4.9,
      reviewCount: 115,
    },
  ];

  const createdDoctors = [];
  for (const spec of approvedDoctorSpecs) {
    const docUser = await User.create({
      fullName: spec.fullName.replace(/^Dr\.\s+/, ''),
      email: spec.email,
      password: DEMO_PASSWORD,
      phone: spec.phone,
      role: 'doctor',
      isDoctor: true,
      avatar: spec.avatar,
      notifications:
        spec.email === 'doctor@mediconnect.health'
          ? [
              {
                type: 'appointment-request',
                title: 'New URGENT Appointment Request',
                message: 'Daniel Morgan requested a Cardiology consultation for next week.',
                onClickPath: '/doctor',
              },
            ]
          : [],
    });

    const docProfile = await Doctor.create({
      ...spec,
      userId: docUser._id,
      status: 'approved',
    });

    createdDoctors.push({ user: docUser, doctor: docProfile });
  }

  // 4. Create 2 Pending Doctor Applications (for Admin Approval Queue demo)
  const pendingApplicants = [
    {
      user: {
        fullName: 'Lucas Bennett',
        email: 'lucas.bennett@mediconnect.health',
        password: DEMO_PASSWORD,
        phone: '+1 (555) 410-2001',
        role: 'patient',
        isDoctor: false,
      },
      doctor: {
        fullName: 'Dr. Lucas Bennett',
        email: 'lucas.bennett@mediconnect.health',
        phone: '+1 (555) 410-2001',
        hospital: 'Bay Area Joint & Spine Institute',
        city: 'San Francisco',
        address: '720 Market St, Suite 410, San Francisco, CA',
        specialization: 'Orthopedics',
        qualifications: 'MD — UCLA School of Medicine',
        licenseNumber: 'CA-MED-99210',
        experience: 7,
        fees: 135,
        timings: { start: '09:00', end: '17:00' },
        availableSlots: ['09:00', '10:30', '13:30', '15:00'],
        consultationTypes: ['In-Person', 'Telehealth'],
        languages: ['English'],
        bio: 'Fellowship-trained sports medicine and orthopedic rehabilitation specialist.',
        avatar: DOCTOR_AVATARS[3],
        status: 'pending',
      },
    },
    {
      user: {
        fullName: 'Nadia Okafor',
        email: 'nadia.okafor@mediconnect.health',
        password: DEMO_PASSWORD,
        phone: '+1 (555) 410-2002',
        role: 'patient',
        isDoctor: false,
      },
      doctor: {
        fullName: 'Dr. Nadia Okafor',
        email: 'nadia.okafor@mediconnect.health',
        phone: '+1 (555) 410-2002',
        hospital: 'Capital Heart & Wellness Clinic',
        city: 'Austin',
        address: '910 Lavaca St, Suite 220, Austin, TX',
        specialization: 'Cardiology',
        qualifications: 'MD, MPH — Duke University',
        licenseNumber: 'TX-MED-88103',
        experience: 6,
        fees: 140,
        timings: { start: '08:30', end: '16:30' },
        availableSlots: ['08:30', '10:00', '13:00', '15:00'],
        consultationTypes: ['In-Person', 'Telehealth'],
        languages: ['English'],
        bio: 'Preventive cardiologist focused on hypertension, lipid disorders, and telehealth follow-ups.',
        avatar: DOCTOR_AVATARS[2],
        status: 'pending',
      },
    },
  ];

  for (const item of pendingApplicants) {
    const u = await User.create(item.user);
    await Doctor.create({ ...item.doctor, userId: u._id });
  }

  // 5. Seed Historical & Upcoming Appointments (with E-Prescriptions for Completed Visits)
  const [p1, p2, p3] = patients;
  const [dCardio, dNeuro, dDerma, dOrtho, dPedia, dGen, dEnt, dOphth] = createdDoctors.map((x) => x.doctor);

  const makeAppointment = ({
    bookingCode,
    patient,
    doctor,
    date,
    timeSlot,
    consultationType = 'In-Person',
    reasonForVisit,
    symptoms = [],
    triageUrgency = 'routine',
    triageScore = 30,
    status = 'completed',
    visitSummary = null,
    documentName = '',
  }) => {
    const pricing = calculateAppointmentPricing(doctor.fees);
    let signedSummary = undefined;
    if (visitSummary) {
      const signedAt = new Date(`${date}T16:00:00Z`);
      signedSummary = {
        ...visitSummary,
        signedBy: doctor.fullName,
        signedAt,
        verificationHash: computePrescriptionHash({
          bookingCode,
          doctorName: doctor.fullName,
          licenseNumber: doctor.licenseNumber,
          diagnosis: visitSummary.diagnosis,
          signedAt,
        }),
      };
    }

    return {
      bookingCode,
      userId: patient._id,
      doctorId: doctor._id,
      userInfo: {
        fullName: patient.fullName,
        email: patient.email,
        phone: patient.phone,
        bloodGroup: patient.bloodGroup || '',
      },
      doctorInfo: {
        fullName: doctor.fullName,
        specialization: doctor.specialization,
        hospital: doctor.hospital,
        city: doctor.city,
        address: doctor.address,
        phone: doctor.phone,
        licenseNumber: doctor.licenseNumber,
        fees: doctor.fees,
      },
      date,
      timeSlot,
      consultationType,
      reasonForVisit,
      symptoms,
      triageUrgency,
      triageScore,
      ...pricing,
      document: documentName
        ? {
            filename: documentName,
            originalName: documentName,
            mimeType: 'application/pdf',
            size: 245120,
            path: documentName,
          }
        : undefined,
      status,
      ...(signedSummary ? { visitSummary: signedSummary } : {}),
    };
  };

  const seededAppointments = [
    makeAppointment({
      bookingCode: 'MC-2026-10001',
      patient: p1,
      doctor: dCardio,
      date: pastMonthDate(3, 14),
      timeSlot: '10:00',
      consultationType: 'In-Person',
      reasonForVisit: 'Intermittent palpitations & blood pressure screening',
      symptoms: ['chest_pain', 'high_bp'],
      triageUrgency: 'urgent',
      triageScore: 90,
      status: 'completed',
      documentName: 'ECG_Lab_Panel_Daniel.pdf',
      visitSummary: {
        diagnosis: 'Mild Essential Hypertension & Benign Sinus Tachycardia (Stress-Induced)',
        prescription: [
          {
            medicine: 'Amlodipine 5mg',
            dosage: '1 tablet once daily',
            duration: '30 days',
            instructions: 'Take in the morning with water; log home BP twice weekly.',
          },
          {
            medicine: 'Magnesium Glycinate 200mg',
            dosage: '1 capsule nightly',
            duration: '30 days',
            instructions: 'Take after dinner to support autonomic relaxation.',
          },
        ],
        followUpNotes: 'Reduce sodium intake below 2,000mg/day, limit caffeine after 2 PM, and return for 30-day Holter & BP review.',
        followUpDate: futureDate(14),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10002',
      patient: p2,
      doctor: dDerma,
      date: pastMonthDate(3, 22),
      timeSlot: '14:00',
      consultationType: 'Telehealth',
      reasonForVisit: 'Seasonal eczema flare-up on forearms',
      symptoms: ['skin_rash'],
      triageUrgency: 'routine',
      triageScore: 38,
      status: 'completed',
      visitSummary: {
        diagnosis: 'Atopic Dermatitis (Mild-to-Moderate Flare)',
        prescription: [
          {
            medicine: 'Hydrocortisone 1% Cream',
            dosage: 'Apply thin layer twice daily',
            duration: '10 days',
            instructions: 'Apply to affected patches after bathing.',
          },
        ],
        followUpNotes: 'Use fragrance-free ceramide moisturizer daily; avoid hot showers.',
        followUpDate: futureDate(21),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10003',
      patient: p3,
      doctor: dOrtho,
      date: pastMonthDate(2, 10),
      timeSlot: '09:30',
      consultationType: 'In-Person',
      reasonForVisit: 'Right knee stiffness after half-marathon',
      symptoms: ['joint_pain'],
      triageUrgency: 'moderate',
      triageScore: 56,
      status: 'completed',
      documentName: 'Knee_MRI_Summary_Liam.pdf',
      visitSummary: {
        diagnosis: 'Patellofemoral Pain Syndrome (Runner’s Knee)',
        prescription: [
          {
            medicine: 'Naproxen 250mg',
            dosage: '1 tablet twice daily with food',
            duration: '7 days',
            instructions: 'Discontinue if stomach discomfort occurs.',
          },
        ],
        followUpNotes: 'Begin 4-week quadriceps & glute physical therapy protocol; resume light jogging only when pain-free.',
        followUpDate: futureDate(28),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10004',
      patient: p1,
      doctor: dGen,
      date: pastMonthDate(2, 19),
      timeSlot: '09:00',
      consultationType: 'Telehealth',
      reasonForVisit: 'Annual preventive health screening & vitamin D panel',
      symptoms: ['general_checkup'],
      triageUrgency: 'routine',
      triageScore: 25,
      status: 'completed',
      visitSummary: {
        diagnosis: 'Routine Annual Physical — Mild Vitamin D Insufficiency',
        prescription: [
          {
            medicine: 'Cholecalciferol (Vitamin D3) 2000 IU',
            dosage: '1 softgel daily',
            duration: '90 days',
            instructions: 'Take with largest meal of the day.',
          },
        ],
        followUpNotes: 'Lipid and HbA1c panels are within optimal reference ranges.',
        followUpDate: futureDate(90),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10005',
      patient: p2,
      doctor: dPedia,
      date: pastMonthDate(1, 8),
      timeSlot: '10:30',
      consultationType: 'In-Person',
      reasonForVisit: 'Pediatric wellness exam & flu vaccination',
      symptoms: ['child_fever'],
      triageUrgency: 'moderate',
      triageScore: 65,
      status: 'completed',
      visitSummary: {
        diagnosis: 'Healthy Pediatric Growth Milestone — Quadrivalent Influenza Vaccine Administered',
        prescription: [
          {
            medicine: 'Pediatric Acetaminophen Suspension',
            dosage: 'As per weight chart if fever > 100.4°F',
            duration: '3 days PRN',
            instructions: 'Hydrate well for 24 hours post-vaccination.',
          },
        ],
        followUpNotes: 'Next well-child checkup scheduled in 6 months.',
        followUpDate: futureDate(180),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10006',
      patient: p3,
      doctor: dEnt,
      date: pastMonthDate(1, 18),
      timeSlot: '13:00',
      consultationType: 'In-Person',
      reasonForVisit: 'Recurring sinus pressure and ear fullness',
      symptoms: ['ear_sinus'],
      triageUrgency: 'routine',
      triageScore: 45,
      status: 'completed',
      visitSummary: {
        diagnosis: 'Allergic Rhinosinusitis with Mild Eustachian Tube Dysfunction',
        prescription: [
          {
            medicine: 'Fluticasone Propionate Nasal Spray',
            dosage: '2 sprays per nostril once daily',
            duration: '14 days',
            instructions: 'Aim nozzle slightly outward away from nasal septum.',
          },
        ],
        followUpNotes: 'Daily isotonic saline rinse recommended.',
        followUpDate: futureDate(15),
      },
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10007',
      patient: p1,
      doctor: dNeuro,
      date: futureDate(3),
      timeSlot: '11:00',
      consultationType: 'Telehealth',
      reasonForVisit: 'Frequent afternoon tension migraines with visual aura',
      symptoms: ['migraine'],
      triageUrgency: 'moderate',
      triageScore: 72,
      status: 'approved',
      documentName: 'Headache_Diary_Q4.pdf',
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10008',
      patient: p1,
      doctor: dCardio,
      date: futureDate(2),
      timeSlot: '14:00',
      consultationType: 'In-Person',
      reasonForVisit: 'Follow-up blood pressure log & chest tightness evaluation',
      symptoms: ['chest_pain', 'high_bp'],
      triageUrgency: 'urgent',
      triageScore: 88,
      status: 'pending',
      documentName: 'BP_Log_Recent.pdf',
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10009',
      patient: p2,
      doctor: dCardio,
      date: futureDate(4),
      timeSlot: '09:00',
      consultationType: 'In-Person',
      reasonForVisit: 'Preventive lipid & cardiac stress screening',
      symptoms: ['high_bp'],
      triageUrgency: 'moderate',
      triageScore: 55,
      status: 'approved',
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10010',
      patient: p3,
      doctor: dOphth,
      date: futureDate(5),
      timeSlot: '10:00',
      consultationType: 'In-Person',
      reasonForVisit: 'Digital eye strain and blurred distance vision',
      symptoms: ['blurred_vision'],
      triageUrgency: 'moderate',
      triageScore: 62,
      status: 'pending',
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10011',
      patient: p2,
      doctor: dGen,
      date: futureDate(6),
      timeSlot: '16:00',
      consultationType: 'Telehealth',
      reasonForVisit: 'Persistent dry cough and mild fatigue',
      symptoms: ['persistent_fever'],
      triageUrgency: 'moderate',
      triageScore: 64,
      status: 'pending',
    }),
    makeAppointment({
      bookingCode: 'MC-2026-10012',
      patient: p3,
      doctor: dDerma,
      date: pastMonthDate(1, 24),
      timeSlot: '17:00',
      consultationType: 'Telehealth',
      reasonForVisit: 'Minor allergic hives (resolved before visit)',
      symptoms: ['acne_allergy'],
      triageUrgency: 'routine',
      triageScore: 40,
      status: 'cancelled',
    }),
  ];

  await Appointment.insertMany(seededAppointments);

  // 6. Seed Immutable Governance Audit Logs
  await AuditLog.insertMany([
    {
      actorId: admin._id,
      actorName: admin.fullName,
      actorRole: 'admin',
      action: 'DOCTOR_APPROVED',
      targetType: 'Doctor',
      targetId: String(dCardio._id),
      details: 'Verified medical license CA-MED-88412 for Dr. Clara Vance (Cardiology)',
    },
    {
      actorId: admin._id,
      actorName: admin.fullName,
      actorRole: 'admin',
      action: 'DOCTOR_APPROVED',
      targetType: 'Doctor',
      targetId: String(dNeuro._id),
      details: 'Verified medical license WA-MED-74290 for Dr. Marcus Chen (Neurology)',
    },
    {
      actorId: createdDoctors[0].user._id,
      actorName: dCardio.fullName,
      actorRole: 'doctor',
      action: 'PRESCRIPTION_ISSUED',
      targetType: 'Appointment',
      targetId: 'MC-2026-10001',
      details: 'Signed Digital E-Prescription and After-Visit Summary for Daniel Morgan',
    },
    {
      actorId: p1._id,
      actorName: p1.fullName,
      actorRole: 'patient',
      action: 'APPOINTMENT_BOOKED',
      targetType: 'Appointment',
      targetId: 'MC-2026-10008',
      details: 'Booked URGENT Cardiology consultation with Dr. Clara Vance ($178 total)',
    },
  ]);

  console.log('Seed complete:');
  console.log(`- Users: ${await User.countDocuments()}`);
  console.log(`- Doctors: ${await Doctor.countDocuments()} (8 approved, 2 pending)`);
  console.log(`- Appointments: ${await Appointment.countDocuments()}`);
  console.log(`- Audit Logs: ${await AuditLog.countDocuments()}`);
};

const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  seedDatabase()
    .then(async () => {
      await mongoose.connection.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await mongoose.connection.close();
      process.exit(1);
    });
}

