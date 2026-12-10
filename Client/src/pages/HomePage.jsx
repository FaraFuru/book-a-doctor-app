import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react';
import api, { FALLBACK_AVATAR } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/doctors'), api.get('/health')])
      .then(([docRes, healthRes]) => {
        setDoctors((docRes.data?.data || []).slice(0, 6));
        setHealth(healthRes.data?.counts || null);
      })
      .catch(() => {});
  }, []);

  const primaryCta = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'doctor'
      ? '/doctor'
      : '/dashboard'
    : '/auth';

  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Smart Symptom Triage • Real-Time Slot Locking • Verifiable E-Prescriptions
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-tight">
              Book Verified Doctors <span className="text-teal-300">Without the Wait.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base text-slate-200 sm:text-lg leading-relaxed">
              MediConnect centralizes specialist discovery, real-time schedule availability, secure medical record uploads, and cryptographically signed digital after-visit prescriptions for patients, clinicians, and hospital administrators.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={primaryCta}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-teal-300"
              >
                {user ? 'Open My Workspace' : 'Book Your Doctor Now'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to={user ? '/dashboard?tab=triage' : '/auth'}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <Activity className="h-4 w-4 text-teal-300" aria-hidden="true" />
                Try Smart Symptom Triage
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-7 max-w-lg">
              <div>
                <p className="text-2xl font-extrabold text-white">
                  {health?.approvedDoctors ?? '8'}+
                </p>
                <p className="text-xs text-teal-200">Verified Specialists</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">
                  {health?.appointments ?? '12'}+
                </p>
                <p className="text-xs text-teal-200">Managed Visits</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">100%</p>
                <p className="text-xs text-teal-200">Conflict-Free Slots</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                    Multi-Role Healthcare Architecture
                  </p>
                  <h2 className="text-lg font-bold text-white">Built for Every Care Stakeholder</h2>
                </div>
                <ShieldCheck className="h-7 w-7 text-teal-300" aria-hidden="true" />
              </div>

              <div className="mt-5 space-y-3.5">
                {[
                  {
                    icon: Users,
                    title: 'Patient Care Portal',
                    desc: 'Symptom triage matching, live availability picker, medical document uploads, and printable E-Prescriptions.',
                  },
                  {
                    icon: Stethoscope,
                    title: 'Doctor Practice Studio',
                    desc: 'Approve/complete bookings, review uploaded patient labs, issue SHA-256 signed E-Rx, and monitor earnings.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Admin Governance Console',
                    desc: 'Verify clinician credentials, explore MongoDB aggregation charts, export CSVs, and inspect audit trails.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl bg-slate-950/35 p-4 border border-white/10"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Verified Medical Network
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              Top Approved Specialists Ready Today
            </h2>
          </div>
          <Link
            to={user ? '/dashboard' : '/auth'}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-900"
          >
            Browse All Specialists
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doc) => (
            <article
              key={doc._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start gap-4">
                  <img
                    src={doc.avatar || FALLBACK_AVATAR}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_AVATAR;
                    }}
                    alt={doc.fullName}
                    className="h-16 w-16 rounded-2xl object-cover ring-2 ring-teal-50"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                        {doc.specialization}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doc.rating}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-base font-bold text-slate-900">
                      {doc.fullName}
                    </h3>
                    <p className="truncate text-xs text-slate-500">{doc.qualifications}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {doc.hospital}, {doc.city}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      {doc.timings?.start} – {doc.timings?.end} • {doc.experience} yrs experience
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span className="text-lg font-extrabold text-slate-900">${doc.fees}</span>
                  <span className="ml-1 text-xs text-slate-500">/ visit</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/dashboard' : '/auth')}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
                >
                  Book Appointment
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              End-to-End Clinical Workflow
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              From Symptoms to Signed E-Prescription in 3 Steps
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Sparkles,
                step: '01',
                title: 'Smart Symptom Triage',
                text: 'Run our clinical triage engine to estimate urgency and rank specialists by specialty fit, ratings, and fee fairness.',
              },
              {
                icon: CalendarCheck,
                step: '02',
                title: 'Conflict-Free Booking & Upload',
                text: 'Pick live open time slots, choose In-Person or Telehealth, and securely attach prior lab reports or insurance documents.',
              },
              {
                icon: FileCheck2,
                step: '03',
                title: 'Verifiable Digital E-Prescription',
                text: 'Receive real-time confirmation alerts and access a printable, SHA-256 verified After-Visit Summary after your consultation.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-3xl font-extrabold text-slate-200">{item.step}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-900 py-10 text-slate-300 no-print">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-teal-400" aria-hidden="true" />
            <span className="font-bold text-white">MediConnect</span>
            <span className="text-xs text-slate-400">• Book a Doctor Healthcare Platform</span>
          </div>
          <p className="text-xs text-slate-400">
            MERN Stack Healthcare Capstone • Secured with JWT, bcryptjs & Role-Based Access Control
          </p>
        </div>
      </footer>
    </main>
  );
}

