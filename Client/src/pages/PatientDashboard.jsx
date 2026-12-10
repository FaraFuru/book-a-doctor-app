import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  Search,
  Sparkles,
  Star,
  Stethoscope,
  Trash2,
  UserPlus,
  UserRound,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { FALLBACK_AVATAR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';
import PrescriptionModal from '../components/PrescriptionModal';
import SymptomTriagePanel from '../components/SymptomTriagePanel';

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

const FAIRNESS_BADGES = {
  value: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  fair: 'bg-sky-50 text-sky-800 border-sky-200',
  premium: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function PatientDashboard() {
  const { user, doctorApplication, refreshUser, setUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'doctors';

  const setTab = (tab) => setSearchParams({ tab });

  // Doctors State
  const [doctors, setDoctors] = useState([]);
  const [meta, setMeta] = useState({ specialties: [], cities: [] });
  const [filters, setFilters] = useState({
    search: '',
    specialization: 'All',
    city: 'All',
    consultationType: 'All',
    sort: 'rating',
  });
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Appointments State
  const [appointments, setAppointments] = useState([]);
  const [apptFilter, setApptFilter] = useState('all');

  // Modals State
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [bookingSymptoms, setBookingSymptoms] = useState([]);
  const [rxAppointment, setRxAppointment] = useState(null);

  // Apply as Doctor Form State
  const [docForm, setDocForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    hospital: '',
    city: '',
    address: '',
    specialization: 'Cardiology',
    qualifications: 'MD, Board Certified',
    licenseNumber: '',
    experience: 5,
    fees: 110,
    start: '09:00',
    end: '17:00',
    bio: '',
  });
  const [submittingDoc, setSubmittingDoc] = useState(false);

  // Medical Profile Form State
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth || '',
    bloodGroup: user?.bloodGroup || '',
    allergies: user?.allergies || 'None reported',
    emergencyContact: user?.emergencyContact || '',
  });

  const fetchDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.specialization !== 'All') params.set('specialization', filters.specialization);
      if (filters.city !== 'All') params.set('city', filters.city);
      if (filters.consultationType !== 'All') params.set('consultationType', filters.consultationType);
      params.set('sort', filters.sort);

      const { data } = await api.get(`/doctors?${params.toString()}`);
      setDoctors(data.data || []);
      if (data.meta) setMeta(data.meta);
    } catch {
      toast.error('Failed to load doctors directory.');
    } finally {
      setLoadingDoctors(false);
    }
  }, [filters]);

  const fetchAppointments = useCallback(async () => {
    try {
      const { data } = await api.get('/appointments/my');
      setAppointments(data.data || []);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleCancelAppointment = async (id) => {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      toast.success('Appointment cancelled.');
      fetchAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel appointment.');
    }
  };

  const handleDownloadDocument = async (appt) => {
    try {
      const res = await api.get(`/appointments/${appt._id}/document`, { responseType: 'blob' });
      const contentType = res.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        const text = await res.data.text();
        const json = JSON.parse(text);
        toast(json.message || 'Document metadata verified.');
        return;
      }
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = appt.document?.originalName || 'medical-record';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Unable to download document.');
    }
  };

  const handleApplyDoctor = async (e) => {
    e.preventDefault();
    setSubmittingDoc(true);
    try {
      const { data } = await api.post('/doctors/apply', {
        ...docForm,
        timings: { start: docForm.start, end: docForm.end },
      });
      toast.success(data.message || 'Application submitted!');
      await refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit doctor application.');
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      setUser(data.user);
      toast.success('Medical profile updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Profile update failed.');
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const { data } = await api.post('/auth/notifications/mark-read');
      setUser(data.user);
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not update notifications.');
    }
  };

  const handleClearReadNotifications = async () => {
    try {
      const { data } = await api.delete('/auth/notifications');
      setUser(data.user);
      toast.success('Read notifications cleared.');
    } catch {
      toast.error('Could not clear notifications.');
    }
  };

  const filteredAppointments =
    apptFilter === 'all' ? appointments : appointments.filter((a) => a.status === apptFilter);

  const unreadCount = user?.notifications?.length || 0;

  const tabs = [
    { id: 'doctors', label: 'Find Doctors', icon: Stethoscope },
    { id: 'triage', label: 'Smart Symptom Triage', icon: Sparkles },
    { id: 'appointments', label: `My Appointments (${appointments.length})`, icon: Calendar },
    ...(!user?.isDoctor ? [{ id: 'apply', label: 'Apply as Doctor', icon: UserPlus }] : []),
    { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
    { id: 'profile', label: 'Medical Profile', icon: UserRound },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Patient Care Portal</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Browse verified specialists, check live slots, run triage matching, and access signed E-Prescriptions.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-teal-800">{appointments.length}</p>
            <p className="text-[11px] font-medium text-slate-500">Total Visits</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-emerald-700">
              {appointments.filter((a) => a.status === 'completed').length}
            </p>
            <p className="text-[11px] font-medium text-slate-500">E-Prescriptions</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-amber-700">
              {appointments.filter((a) => a.status === 'pending' || a.status === 'approved').length}
            </p>
            <p className="text-[11px] font-medium text-slate-500">Upcoming</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <t.icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FIND DOCTORS */}
      {activeTab === 'doctors' && (
        <section className="mt-6 space-y-6">
          <search>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-12"
            >
              <div className="md:col-span-4">
                <label htmlFor="doc-search" className="sr-only">
                  Search doctors, specialties, or hospitals
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="doc-search"
                    type="search"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    placeholder="Search doctor, specialty, hospital..."
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-spec" className="sr-only">
                  Specialty
                </label>
                <select
                  id="filter-spec"
                  value={filters.specialization}
                  onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
                >
                  <option value="All">All Specialties</option>
                  {meta.specialties.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-city" className="sr-only">
                  City
                </label>
                <select
                  id="filter-city"
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
                >
                  <option value="All">All Cities</option>
                  {meta.cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-mode" className="sr-only">
                  Consultation Mode
                </label>
                <select
                  id="filter-mode"
                  value={filters.consultationType}
                  onChange={(e) => setFilters({ ...filters, consultationType: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
                >
                  <option value="All">Any Mode</option>
                  <option value="In-Person">In-Person</option>
                  <option value="Telehealth">Telehealth</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="filter-sort" className="sr-only">
                  Sort By
                </label>
                <select
                  id="filter-sort"
                  value={filters.sort}
                  onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
                >
                  <option value="rating">Top Rated</option>
                  <option value="fee_asc">Fee: Low to High</option>
                  <option value="fee_desc">Fee: High to Low</option>
                  <option value="experience">Most Experienced</option>
                </select>
              </div>
            </form>
          </search>

          {loadingDoctors ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading verified specialists...</div>
          ) : doctors.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-800">No specialists matched your filters.</p>
              <button
                type="button"
                onClick={() =>
                  setFilters({ search: '', specialization: 'All', city: 'All', consultationType: 'All', sort: 'rating' })
                }
                className="mt-3 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doc) => (
                <article
                  key={doc._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-md"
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
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                            {doc.specialization}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {doc.rating} ({doc.reviewCount})
                          </span>
                        </div>
                        <h2 className="mt-1.5 truncate text-base font-bold text-slate-900">
                          {doc.fullName}
                        </h2>
                        <p className="truncate text-xs text-slate-500">{doc.qualifications}</p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-600 line-clamp-2">{doc.bio}</p>

                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                        <span className="truncate">
                          {doc.hospital} • {doc.city}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                        <span>
                          {doc.timings?.start} – {doc.timings?.end} • {doc.experience} yrs exp
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {doc.feeFairness && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            FAIRNESS_BADGES[doc.feeFairness.tier] || FAIRNESS_BADGES.fair
                          }`}
                        >
                          {doc.feeFairness.label} (Median ${doc.specialtyMedian})
                        </span>
                      )}
                      {doc.consultationTypes?.map((ct) => (
                        <span
                          key={ct}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {ct}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-xl font-extrabold text-slate-900">${doc.fees}</span>
                      <span className="ml-1 text-xs text-slate-500">/ visit</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingSymptoms([]);
                        setBookingDoctor(doc);
                      }}
                      className="rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
                    >
                      Book Now
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: SMART SYMPTOM TRIAGE */}
      {activeTab === 'triage' && (
        <section className="mt-6">
          <SymptomTriagePanel
            onSelectDoctor={(doc, symptomsList) => {
              setBookingSymptoms(symptomsList || []);
              setBookingDoctor(doc);
            }}
          />
        </section>
      )}

      {/* TAB 3: MY APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Appointment History & Upcoming Visits</h2>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'approved', 'completed', 'cancelled', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setApptFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    apptFilter === st
                      ? 'bg-teal-700 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Patient appointments table"
            className="mc-table-wrapper border border-slate-200 bg-white shadow-xs"
          >
            <table className="mc-table text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Booking Ref</th>
                  <th className="px-4 py-3 font-semibold">Specialist</th>
                  <th className="px-4 py-3 font-semibold">Date & Slot</th>
                  <th className="px-4 py-3 font-semibold">Triage / Mode</th>
                  <th className="px-4 py-3 font-semibold">Total Fee</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No appointments found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((appt) => (
                    <tr key={appt._id} className="hover:bg-slate-50/70">
                      <td data-label="Booking Ref" className="px-4 py-3.5 font-mono text-xs font-bold text-slate-800">
                        {appt.bookingCode}
                      </td>
                      <td data-label="Specialist" className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{appt.doctorInfo?.fullName}</p>
                        <p className="text-xs text-teal-700">{appt.doctorInfo?.specialization}</p>
                      </td>
                      <td data-label="Date & Slot" className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{appt.date}</p>
                        <p className="text-xs text-slate-500">{appt.timeSlot}</p>
                      </td>
                      <td data-label="Triage / Mode" className="px-4 py-3.5">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {appt.consultationType}
                        </span>
                        <span className="ml-1.5 text-xs capitalize text-slate-500">
                          • {appt.triageUrgency}
                        </span>
                      </td>
                      <td data-label="Total Fee" className="px-4 py-3.5 font-bold text-slate-900">
                        ${appt.totalAmount}
                      </td>
                      <td data-label="Status" className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${
                            STATUS_BADGES[appt.status] || STATUS_BADGES.pending
                          }`}
                        >
                          {appt.status}
                        </span>
                      </td>
                      <td data-label="Actions" className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-2 sm:justify-start">
                          {appt.visitSummary?.verificationHash && (
                            <button
                              type="button"
                              onClick={() => setRxAppointment(appt)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              E-Prescription
                            </button>
                          )}
                          {appt.document?.filename && (
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(appt)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Record
                            </button>
                          )}
                          {(appt.status === 'pending' || appt.status === 'approved') && (
                            <button
                              type="button"
                              onClick={() => handleCancelAppointment(appt._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: APPLY AS DOCTOR */}
      {activeTab === 'apply' && !user?.isDoctor && (
        <section className="mt-6">
          {doctorApplication && doctorApplication.status === 'pending' ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="text-lg font-bold text-amber-950">Doctor Application Under Review</h2>
              <p className="mt-1 text-sm text-amber-900">
                Your application for <strong>{doctorApplication.specialization}</strong> at{' '}
                <strong>{doctorApplication.hospital}</strong> (License: {doctorApplication.licenseNumber}) is currently pending administrator verification.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleApplyDoctor}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Apply as a Verified Doctor</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Submit your clinical credentials and practice details. Once verified by Hospital Admin, your Doctor Studio unlocks automatically.
                </p>
              </div>

              <fieldset className="space-y-4">
                <legend className="text-sm font-bold uppercase tracking-wider text-teal-700">
                  1. Personal & Clinic Details
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label htmlFor="doc-name" className="block text-sm font-semibold text-slate-800">
                      Full Name *
                    </label>
                    <input
                      id="doc-name"
                      required
                      value={docForm.fullName}
                      onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-phone" className="block text-sm font-semibold text-slate-800">
                      Clinic Phone *
                    </label>
                    <input
                      id="doc-phone"
                      required
                      value={docForm.phone}
                      onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-hospital" className="block text-sm font-semibold text-slate-800">
                      Hospital / Clinic Name *
                    </label>
                    <input
                      id="doc-hospital"
                      required
                      placeholder="e.g. City General Medical Center"
                      value={docForm.hospital}
                      onChange={(e) => setDocForm({ ...docForm, hospital: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-city" className="block text-sm font-semibold text-slate-800">
                      City *
                    </label>
                    <input
                      id="doc-city"
                      required
                      placeholder="e.g. San Francisco"
                      value={docForm.city}
                      onChange={(e) => setDocForm({ ...docForm, city: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="doc-address" className="block text-sm font-semibold text-slate-800">
                      Street Address *
                    </label>
                    <input
                      id="doc-address"
                      required
                      placeholder="Suite, Building, Street, State"
                      value={docForm.address}
                      onChange={(e) => setDocForm({ ...docForm, address: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </fieldset>

              <fieldset className="space-y-4">
                <legend className="text-sm font-bold uppercase tracking-wider text-teal-700">
                  2. Professional Credentials & Timings
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label htmlFor="doc-spec" className="block text-sm font-semibold text-slate-800">
                      Specialization *
                    </label>
                    <select
                      id="doc-spec"
                      value={docForm.specialization}
                      onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    >
                      {[
                        'Cardiology',
                        'Neurology',
                        'Dermatology',
                        'Orthopedics',
                        'Pediatrics',
                        'General Medicine',
                        'ENT',
                        'Ophthalmology',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="doc-lic" className="block text-sm font-semibold text-slate-800">
                      Medical License Number *
                    </label>
                    <input
                      id="doc-lic"
                      required
                      placeholder="e.g. CA-MED-88412"
                      value={docForm.licenseNumber}
                      onChange={(e) => setDocForm({ ...docForm, licenseNumber: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-qual" className="block text-sm font-semibold text-slate-800">
                      Qualifications
                    </label>
                    <input
                      id="doc-qual"
                      value={docForm.qualifications}
                      onChange={(e) => setDocForm({ ...docForm, qualifications: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-exp" className="block text-sm font-semibold text-slate-800">
                      Experience (Years) *
                    </label>
                    <input
                      id="doc-exp"
                      type="number"
                      min={0}
                      max={60}
                      required
                      value={docForm.experience}
                      onChange={(e) => setDocForm({ ...docForm, experience: Number(e.target.value) })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-fees" className="block text-sm font-semibold text-slate-800">
                      Consultation Fee (USD) *
                    </label>
                    <input
                      id="doc-fees"
                      type="number"
                      min={20}
                      max={1000}
                      required
                      value={docForm.fees}
                      onChange={(e) => setDocForm({ ...docForm, fees: Number(e.target.value) })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="doc-start" className="block text-sm font-semibold text-slate-800">
                        Start Time
                      </label>
                      <input
                        id="doc-start"
                        type="time"
                        value={docForm.start}
                        onChange={(e) => setDocForm({ ...docForm, start: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="doc-end" className="block text-sm font-semibold text-slate-800">
                        End Time
                      </label>
                      <input
                        id="doc-end"
                        type="time"
                        value={docForm.end}
                        onChange={(e) => setDocForm({ ...docForm, end: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="doc-bio" className="block text-sm font-semibold text-slate-800">
                    Clinical Bio
                  </label>
                  <textarea
                    id="doc-bio"
                    rows={3}
                    value={docForm.bio}
                    onChange={(e) => setDocForm({ ...docForm, bio: e.target.value })}
                    placeholder="Summarize your sub-specialties, clinical approach, and training..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </fieldset>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingDoc}
                  className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
                >
                  {submittingDoc ? 'Submitting Application...' : 'Submit Doctor Application'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB 5: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900">Unread Notifications ({unreadCount})</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkNotificationsRead}
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark All Read
                </button>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {unreadCount === 0 ? (
                <p className="text-sm text-slate-500">You are all caught up.</p>
              ) : (
                user.notifications.map((n, i) => (
                  <div key={n._id || i} className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5">
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                    <p className="mt-1 text-xs text-slate-700">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900">
                Read Notifications ({user?.seenNotifications?.length || 0})
              </h2>
              {(user?.seenNotifications?.length || 0) > 0 && (
                <button
                  type="button"
                  onClick={handleClearReadNotifications}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Read
                </button>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {(user?.seenNotifications?.length || 0) === 0 ? (
                <p className="text-sm text-slate-500">No archived notifications.</p>
              ) : (
                user.seenNotifications.map((n, i) => (
                  <div key={n._id || i} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: MEDICAL PROFILE */}
      {activeTab === 'profile' && (
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleUpdateProfile}
            className="lg:col-span-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 className="text-lg font-bold text-slate-900">Patient Health Profile</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-semibold text-slate-800">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-sm font-semibold text-slate-800">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-dob" className="block text-sm font-semibold text-slate-800">
                  Date of Birth
                </label>
                <input
                  id="prof-dob"
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-blood" className="block text-sm font-semibold text-slate-800">
                  Blood Group
                </label>
                <select
                  id="prof-blood"
                  value={profileForm.bloodGroup}
                  onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="">Not specified</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prof-allergies" className="block text-sm font-semibold text-slate-800">
                  Known Allergies
                </label>
                <input
                  id="prof-allergies"
                  value={profileForm.allergies}
                  onChange={(e) => setProfileForm({ ...profileForm, allergies: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prof-emergency" className="block text-sm font-semibold text-slate-800">
                  Emergency Contact
                </label>
                <input
                  id="prof-emergency"
                  value={profileForm.emergencyContact}
                  onChange={(e) => setProfileForm({ ...profileForm, emergencyContact: e.target.value })}
                  placeholder="Name & phone number"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
            >
              Save Medical Profile
            </button>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Uploaded Medical Records</h2>
            <p className="mt-1 text-xs text-slate-500">
              Documents uploaded during appointment bookings are tracked securely here.
            </p>
            <div className="mt-4 space-y-2.5">
              {(user?.documents?.length || 0) === 0 ? (
                <p className="text-sm text-slate-500">No medical files uploaded yet.</p>
              ) : (
                user.documents.map((doc, idx) => (
                  <div
                    key={doc._id || idx}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="truncate font-semibold text-slate-800">{doc.originalName}</span>
                    <span className="text-slate-500">{Math.round((doc.size || 0) / 1024)} KB</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* Native <dialog> Modals */}
      <BookingModal
        doctor={bookingDoctor}
        open={Boolean(bookingDoctor)}
        preselectedSymptoms={bookingSymptoms}
        onClose={() => setBookingDoctor(null)}
        onBooked={() => {
          fetchAppointments();
          setTab('appointments');
        }}
      />

      <PrescriptionModal
        appointment={rxAppointment}
        open={Boolean(rxAppointment)}
        onClose={() => setRxAppointment(null)}
      />
    </main>
  );
}

