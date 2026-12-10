import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Plus,
  Settings,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { exportToCsv } from '../api/client';
import { useAuth } from '../context/AuthContext';
import NativeDialog from '../components/NativeDialog';
import PrescriptionModal from '../components/PrescriptionModal';

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function DoctorDashboard() {
  const { user, setUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'appointments';
  const setTab = (tab) => setSearchParams({ tab });

  const [appointments, setAppointments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [profile, setProfile] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  // E-Prescription Composer Dialog State
  const [rxTarget, setRxTarget] = useState(null);
  const [viewRx, setViewRx] = useState(null);
  const [rxForm, setRxForm] = useState({
    diagnosis: '',
    followUpNotes: '',
    followUpDate: '',
    prescription: [{ medicine: '', dosage: '', duration: '', instructions: '' }],
  });
  const [savingRx, setSavingRx] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [apptRes, anaRes, profRes] = await Promise.all([
        api.get('/appointments/doctor'),
        api.get('/doctors/me/analytics'),
        api.get('/doctors/me/profile'),
      ]);
      setAppointments(apptRes.data.data || []);
      setAnalytics(anaRes.data.data || null);
      setProfile(profRes.data.data || null);
    } catch {
      toast.error('Failed to load Doctor Studio data.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusUpdate = async (id, status) => {
    try {
      const { data } = await api.patch(`/appointments/${id}/status`, { status });
      toast.success(data.message || `Marked as ${status}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    }
  };

  const openPrescriptionComposer = (appt) => {
    setRxTarget(appt);
    setRxForm({
      diagnosis: appt.visitSummary?.diagnosis || '',
      followUpNotes: appt.visitSummary?.followUpNotes || '',
      followUpDate: appt.visitSummary?.followUpDate || '',
      prescription:
        appt.visitSummary?.prescription?.length > 0
          ? appt.visitSummary.prescription
          : [{ medicine: '', dosage: '', duration: '', instructions: '' }],
    });
  };

  const handleSubmitPrescription = async (e) => {
    e.preventDefault();
    if (!rxTarget) return;
    setSavingRx(true);
    try {
      const { data } = await api.patch(`/appointments/${rxTarget._id}/status`, {
        status: 'completed',
        visitSummary: rxForm,
      });
      toast.success('Consultation completed & SHA-256 E-Prescription signed!');
      setRxTarget(null);
      setViewRx(data.data);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not issue E-Prescription.');
    } finally {
      setSavingRx(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profile) return;
    try {
      const { data } = await api.put('/doctors/me/profile', {
        phone: profile.phone,
        hospital: profile.hospital,
        city: profile.city,
        address: profile.address,
        fees: Number(profile.fees),
        experience: Number(profile.experience),
        timings: profile.timings,
        bio: profile.bio,
      });
      setProfile(data.data);
      toast.success('Doctor profile & consultation fee updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const handleDownloadDocument = async (appt) => {
    try {
      const res = await api.get(`/appointments/${appt._id}/document`, { responseType: 'blob' });
      const contentType = res.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        const json = JSON.parse(await res.data.text());
        toast(json.message || 'Document verified.');
        return;
      }
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = appt.document?.originalName || 'patient-record';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Unable to download patient document.');
    }
  };

  const handleMarkNotificationsRead = async () => {
    const { data } = await api.post('/auth/notifications/mark-read');
    setUser(data.user);
    toast.success('Notifications marked as read.');
  };

  const filteredAppointments =
    statusFilter === 'all' ? appointments : appointments.filter((a) => a.status === statusFilter);

  const overview = analytics?.overview || {};

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Doctor Practice Studio
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {profile?.fullName || user?.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {profile?.specialization} • {profile?.hospital} ({profile?.licenseNumber})
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-teal-800">{overview.totalAppointments ?? 0}</p>
            <p className="text-[11px] font-medium text-slate-500">Total Bookings</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-amber-50/70 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-amber-800">{overview.pendingCount ?? 0}</p>
            <p className="text-[11px] font-medium text-amber-700">Pending Review</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-emerald-50/70 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-emerald-800">${overview.totalEarnings ?? 0}</p>
            <p className="text-[11px] font-medium text-emerald-700">Practice Revenue</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-sky-50/70 px-4 py-2.5 text-center">
            <p className="text-lg font-extrabold text-sky-800">{overview.uniquePatients ?? 0}</p>
            <p className="text-[11px] font-medium text-sky-700">Unique Patients</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
        {[
          { id: 'appointments', label: `Appointments (${appointments.length})`, icon: CalendarCheck },
          { id: 'analytics', label: 'Practice Analytics', icon: BarChart3 },
          { id: 'profile', label: 'Profile & Schedule', icon: Settings },
          { id: 'notifications', label: `Notifications (${user?.notifications?.length || 0})`, icon: Bell },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === t.id
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: APPOINTMENTS QUEUE */}
      {activeTab === 'appointments' && (
        <section className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'approved', 'completed', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    statusFilter === st
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'doctor-appointments.csv',
                  appointments.map((a) => ({
                    BookingCode: a.bookingCode,
                    Patient: a.userInfo?.fullName,
                    Date: a.date,
                    TimeSlot: a.timeSlot,
                    Mode: a.consultationType,
                    Triage: a.triageUrgency,
                    FeeUSD: a.consultationFee,
                    Status: a.status,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Schedule CSV
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Doctor appointments management table"
            className="mc-table-wrapper border border-slate-200 bg-white shadow-xs"
          >
            <table className="mc-table text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref / Patient</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Triage & Concern</th>
                  <th className="px-4 py-3 font-semibold">Document</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Clinical Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAppointments.map((appt) => (
                  <tr key={appt._id} className="hover:bg-slate-50/70">
                    <td data-label="Ref / Patient" className="px-4 py-3.5">
                      <p className="font-mono text-xs font-bold text-teal-800">{appt.bookingCode}</p>
                      <p className="font-bold text-slate-900">{appt.userInfo?.fullName}</p>
                      <p className="text-xs text-slate-500">{appt.userInfo?.phone}</p>
                    </td>
                    <td data-label="Schedule" className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{appt.date}</p>
                      <p className="text-xs text-slate-500">
                        {appt.timeSlot} • {appt.consultationType}
                      </p>
                    </td>
                    <td data-label="Triage & Concern" className="px-4 py-3.5 max-w-xs">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                          appt.triageUrgency === 'urgent'
                            ? 'bg-rose-100 text-rose-800'
                            : appt.triageUrgency === 'moderate'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {appt.triageUrgency}
                      </span>
                      <p className="mt-1 text-xs text-slate-700">{appt.reasonForVisit}</p>
                    </td>
                    <td data-label="Document" className="px-4 py-3.5">
                      {appt.document?.filename ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(appt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {appt.document.originalName?.slice(0, 18) || 'Record'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">None attached</span>
                      )}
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
                    <td data-label="Clinical Actions" className="px-4 py-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5 sm:justify-start">
                        {appt.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(appt._id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(appt._id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}
                        {(appt.status === 'approved' || appt.status === 'pending') && (
                          <button
                            type="button"
                            onClick={() => openPrescriptionComposer(appt)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            <FilePlus2 className="h-3.5 w-3.5" />
                            Complete & E-Rx
                          </button>
                        )}
                        {appt.visitSummary?.verificationHash && (
                          <button
                            type="button"
                            onClick={() => setViewRx(appt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            View E-Rx
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: PRACTICE ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Monthly Consultation Earnings ($)</h2>
            <p className="text-xs text-slate-500">MongoDB aggregation across approved & completed visits</p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthlyTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#0f766e" fill="#99f6e4" name="Earnings ($)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Appointments by Status</h2>
            <p className="text-xs text-slate-500">Live workflow distribution</p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.statusBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0284c7" radius={[8, 8, 0, 0]} name="Appointments" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: PROFILE & SCHEDULE */}
      {activeTab === 'profile' && profile && (
        <form
          onSubmit={handleProfileSave}
          className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs max-w-3xl"
        >
          <h2 className="text-lg font-bold text-slate-900">Update Clinic Profile & Consultation Fee</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dp-hospital" className="block text-sm font-semibold text-slate-800">
                Hospital / Clinic
              </label>
              <input
                id="dp-hospital"
                value={profile.hospital}
                onChange={(e) => setProfile({ ...profile, hospital: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="dp-city" className="block text-sm font-semibold text-slate-800">
                City
              </label>
              <input
                id="dp-city"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="dp-address" className="block text-sm font-semibold text-slate-800">
                Address
              </label>
              <input
                id="dp-address"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="dp-fee" className="block text-sm font-semibold text-slate-800">
                Consultation Fee (USD)
              </label>
              <input
                id="dp-fee"
                type="number"
                min={10}
                value={profile.fees}
                onChange={(e) => setProfile({ ...profile, fees: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="dp-start" className="block text-sm font-semibold text-slate-800">
                  Opens
                </label>
                <input
                  id="dp-start"
                  type="time"
                  value={profile.timings?.start || '09:00'}
                  onChange={(e) =>
                    setProfile({ ...profile, timings: { ...profile.timings, start: e.target.value } })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="dp-end" className="block text-sm font-semibold text-slate-800">
                  Closes
                </label>
                <input
                  id="dp-end"
                  type="time"
                  value={profile.timings?.end || '17:00'}
                  onChange={(e) =>
                    setProfile({ ...profile, timings: { ...profile.timings, end: e.target.value } })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="dp-bio" className="block text-sm font-semibold text-slate-800">
                Biography
              </label>
              <textarea
                id="dp-bio"
                rows={3}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
          >
            Save Practice Settings
          </button>
        </form>
      )}

      {/* TAB 4: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-900">Doctor Notifications</h2>
            {(user?.notifications?.length || 0) > 0 && (
              <button
                type="button"
                onClick={handleMarkNotificationsRead}
                className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800"
              >
                Mark All Read
              </button>
            )}
          </div>
          <div className="mt-4 space-y-3">
            {(user?.notifications?.length || 0) === 0 ? (
              <p className="text-sm text-slate-500">No unread notifications.</p>
            ) : (
              user.notifications.map((n, i) => (
                <div key={n._id || i} className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5">
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="mt-1 text-xs text-slate-700">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* E-Prescription Composer Dialog */}
      <NativeDialog
        open={Boolean(rxTarget)}
        onClose={() => setRxTarget(null)}
        title="Complete Visit & Issue Digital E-Prescription"
        subtitle={
          rxTarget
            ? `${rxTarget.bookingCode} • Patient: ${rxTarget.userInfo?.fullName}`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmitPrescription} className="space-y-4">
          <div>
            <label htmlFor="rx-diag" className="block text-sm font-semibold text-slate-800">
              Clinical Diagnosis *
            </label>
            <input
              id="rx-diag"
              required
              value={rxForm.diagnosis}
              onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
              placeholder="e.g. Controlled Essential Hypertension"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Prescribed Medications</span>
              <button
                type="button"
                onClick={() =>
                  setRxForm({
                    ...rxForm,
                    prescription: [
                      ...rxForm.prescription,
                      { medicine: '', dosage: '', duration: '', instructions: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Medication
              </button>
            </div>
            <div className="mt-2 space-y-2.5">
              {rxForm.prescription.map((med, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12">
                  <input
                    aria-label="Medicine name"
                    placeholder="Medicine (e.g. Amoxicillin 500mg)"
                    value={med.medicine}
                    onChange={(e) => {
                      const next = [...rxForm.prescription];
                      next[idx] = { ...next[idx], medicine: e.target.value };
                      setRxForm({ ...rxForm, prescription: next });
                    }}
                    className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    aria-label="Dosage"
                    placeholder="Dosage (1 tab 2x/day)"
                    value={med.dosage}
                    onChange={(e) => {
                      const next = [...rxForm.prescription];
                      next[idx] = { ...next[idx], dosage: e.target.value };
                      setRxForm({ ...rxForm, prescription: next });
                    }}
                    className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    aria-label="Duration"
                    placeholder="Duration (7 days)"
                    value={med.duration}
                    onChange={(e) => {
                      const next = [...rxForm.prescription];
                      next[idx] = { ...next[idx], duration: e.target.value };
                      setRxForm({ ...rxForm, prescription: next });
                    }}
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <div className="sm:col-span-3 flex gap-1.5">
                    <input
                      aria-label="Instructions"
                      placeholder="After meals"
                      value={med.instructions}
                      onChange={(e) => {
                        const next = [...rxForm.prescription];
                        next[idx] = { ...next[idx], instructions: e.target.value };
                        setRxForm({ ...rxForm, prescription: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    />
                    {rxForm.prescription.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove medication"
                        onClick={() =>
                          setRxForm({
                            ...rxForm,
                            prescription: rxForm.prescription.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="rx-notes" className="block text-sm font-semibold text-slate-800">
                Follow-Up Advice & Lifestyle Instructions
              </label>
              <textarea
                id="rx-notes"
                rows={2}
                value={rxForm.followUpNotes}
                onChange={(e) => setRxForm({ ...rxForm, followUpNotes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rx-date" className="block text-sm font-semibold text-slate-800">
                Next Follow-Up Date
              </label>
              <input
                id="rx-date"
                type="date"
                value={rxForm.followUpDate}
                onChange={(e) => setRxForm({ ...rxForm, followUpDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRxTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRx}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {savingRx ? 'Signing E-Prescription...' : 'Complete Visit & Sign E-Rx'}
            </button>
          </div>
        </form>
      </NativeDialog>

      <PrescriptionModal
        appointment={viewRx}
        open={Boolean(viewRx)}
        onClose={() => setViewRx(null)}
      />
    </main>
  );
}

