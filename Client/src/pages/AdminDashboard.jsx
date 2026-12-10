import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Download,
  FileText,
  ShieldCheck,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { exportToCsv } from '../api/client';
import PrescriptionModal from '../components/PrescriptionModal';

const PIE_COLORS = ['#0f766e', '#0284c7', '#f59e0b', '#e11d48', '#64748b'];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [rxModal, setRxModal] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [anaRes, docRes, userRes, apptRes, logRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/doctors'),
        api.get('/admin/users'),
        api.get('/admin/appointments'),
        api.get('/admin/audit-logs'),
      ]);
      setAnalytics(anaRes.data.data);
      setDoctors(docRes.data.data || []);
      setUsers(userRes.data.data || []);
      setAppointments(apptRes.data.data || []);
      setAuditLogs(logRes.data.data || []);
    } catch {
      toast.error('Failed to load Admin Governance Console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDoctorDecision = async (doctorId, status) => {
    try {
      const { data } = await api.patch(`/admin/doctors/${doctorId}/status`, { status });
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not toggle user status.');
    }
  };

  const ov = analytics?.overview || {};

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-teal-950 p-6 text-white shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Platform Governance & Clinical Analytics
          </span>
          <h1 className="mt-2 text-2xl font-extrabold">Hospital Admin Console</h1>
          <p className="mt-0.5 text-sm text-slate-300">
            Verify clinician credentials, track MongoDB aggregation KPIs, and audit every platform event.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            exportToCsv(
              'mediconnect-specialty-analytics.csv',
              (analytics?.bySpecialty || []).map((s) => ({
                Specialty: s.specialty,
                TotalBookings: s.bookings,
                GrossRevenueUSD: s.revenue,
              }))
            )
          }
          className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm hover:bg-teal-300"
        >
          <Download className="h-4 w-4" />
          Export Analytics CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Gross Healthcare Volume',
            value: `$${ov.grossVolume ?? 0}`,
            sub: `Platform Care Revenue: $${ov.platformRevenue ?? 0}`,
            icon: DollarSign,
            color: 'text-emerald-700 bg-emerald-50',
          },
          {
            label: 'Total Appointments',
            value: ov.totalAppointments ?? 0,
            sub: `${ov.completedVisits ?? 0} completed with E-Rx`,
            icon: Calendar,
            color: 'text-sky-700 bg-sky-50',
          },
          {
            label: 'Verified Doctors',
            value: `${ov.approvedDoctors ?? 0} / ${ov.totalDoctors ?? 0}`,
            sub: `${ov.pendingDoctors ?? 0} pending credential review`,
            icon: Stethoscope,
            color: 'text-teal-700 bg-teal-50',
          },
          {
            label: 'Registered Users',
            value: ov.totalUsers ?? 0,
            sub: `${auditLogs.length} governance audit records`,
            icon: Users,
            color: 'text-violet-700 bg-violet-50',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {kpi.label}
              </p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.color}`}>
                <kpi.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.value}</p>
            <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
        {[
          { id: 'analytics', label: 'Executive Analytics', icon: BarChart3 },
          { id: 'doctors', label: `Doctor Approvals (${ov.pendingDoctors ?? 0} pending)`, icon: Stethoscope },
          { id: 'appointments', label: `All Appointments (${appointments.length})`, icon: Calendar },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ClipboardList },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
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

      {loading && (
        <div className="py-12 text-center text-sm text-slate-500">Loading real-time aggregations...</div>
      )}

      {/* TAB 1: ANALYTICS */}
      {!loading && activeTab === 'analytics' && analytics && (
        <section className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Bookings & Volume by Specialty</h2>
              <p className="text-xs text-slate-500">Aggregated directly from MongoDB appointments collection</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.bySpecialty || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="specialty" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="bookings" fill="#0f766e" radius={[6, 6, 0, 0]} name="Bookings" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Monthly Gross Revenue Trend ($)</h2>
              <p className="text-xs text-slate-500">Confirmed & completed healthcare transactions</p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.monthlyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0284c7"
                      fill="#bae6fd"
                      name="Gross Volume ($)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Appointment Status Distribution</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.byStatus || []}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label={({ status, count }) => `${status} (${count})`}
                    >
                      {(analytics.byStatus || []).map((entry, idx) => (
                        <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Top Specialists by Patient Demand</h2>
              <div className="mt-4 space-y-3">
                {(analytics.topDoctors || []).map((doc, i) => (
                  <div
                    key={doc.fullName}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-xs font-extrabold text-white">
                        #{i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{doc.fullName}</p>
                        <p className="text-xs text-teal-700">{doc.specialization}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-900">{doc.bookings} visits</p>
                      <p className="text-xs text-slate-500">${doc.revenue} generated</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: DOCTOR VERIFICATION QUEUE */}
      {!loading && activeTab === 'doctors' && (
        <section className="mt-6">
          <div
            tabIndex={0}
            role="region"
            aria-label="Doctor approval queue table"
            className="mc-table-wrapper border border-slate-200 bg-white shadow-xs"
          >
            <table className="mc-table text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Doctor & License</th>
                  <th className="px-4 py-3 font-semibold">Specialty</th>
                  <th className="px-4 py-3 font-semibold">Hospital & City</th>
                  <th className="px-4 py-3 font-semibold">Fee / Exp</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Governance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((doc) => (
                  <tr key={doc._id} className={doc.status === 'pending' ? 'bg-amber-50/35' : ''}>
                    <td data-label="Doctor & License" className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{doc.fullName}</p>
                      <p className="font-mono text-xs text-slate-500">{doc.licenseNumber}</p>
                    </td>
                    <td data-label="Specialty" className="px-4 py-3.5 font-semibold text-teal-800">
                      {doc.specialization}
                    </td>
                    <td data-label="Hospital & City" className="px-4 py-3.5">
                      <p className="text-slate-800">{doc.hospital}</p>
                      <p className="text-xs text-slate-500">{doc.city}</p>
                    </td>
                    <td data-label="Fee / Exp" className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">${doc.fees}</p>
                      <p className="text-xs text-slate-500">{doc.experience} yrs</p>
                    </td>
                    <td data-label="Status" className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          doc.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-800'
                            : doc.status === 'pending'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td data-label="Governance" className="px-4 py-3.5">
                      <div className="flex flex-wrap justify-end gap-2 sm:justify-start">
                        {doc.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleDoctorDecision(doc._id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        {doc.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleDoctorDecision(doc._id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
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

      {/* TAB 3: ALL APPOINTMENTS */}
      {!loading && activeTab === 'appointments' && (
        <section className="mt-6 space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'mediconnect-all-appointments.csv',
                  appointments.map((a) => ({
                    BookingCode: a.bookingCode,
                    Patient: a.userInfo?.fullName,
                    Doctor: a.doctorInfo?.fullName,
                    Specialty: a.doctorInfo?.specialization,
                    Date: a.date,
                    TimeSlot: a.timeSlot,
                    TotalUSD: a.totalAmount,
                    Status: a.status,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export All Appointments CSV
            </button>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="Platform appointments oversight table"
            className="mc-table-wrapper border border-slate-200 bg-white shadow-xs"
          >
            <table className="mc-table text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref</th>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Doctor</th>
                  <th className="px-4 py-3 font-semibold">Date & Slot</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td data-label="Ref" className="px-4 py-3 font-mono text-xs font-bold">
                      {a.bookingCode}
                    </td>
                    <td data-label="Patient" className="px-4 py-3 font-semibold text-slate-900">
                      {a.userInfo?.fullName}
                    </td>
                    <td data-label="Doctor" className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{a.doctorInfo?.fullName}</p>
                      <p className="text-xs text-teal-700">{a.doctorInfo?.specialization}</p>
                    </td>
                    <td data-label="Date & Slot" className="px-4 py-3 text-xs">
                      {a.date} • {a.timeSlot}
                    </td>
                    <td data-label="Total" className="px-4 py-3 font-bold">
                      ${a.totalAmount}
                    </td>
                    <td data-label="Status" className="px-4 py-3 capitalize font-semibold">
                      {a.status}
                    </td>
                    <td data-label="Record" className="px-4 py-3">
                      {a.visitSummary?.verificationHash ? (
                        <button
                          type="button"
                          onClick={() => setRxModal(a)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          E-Rx
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: USERS */}
      {!loading && activeTab === 'users' && (
        <section className="mt-6">
          <div
            tabIndex={0}
            role="region"
            aria-label="Registered users directory"
            className="mc-table-wrapper border border-slate-200 bg-white shadow-xs"
          >
            <table className="mc-table text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Full Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Account State</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td data-label="Full Name" className="px-4 py-3 font-bold text-slate-900">
                      {u.fullName}
                    </td>
                    <td data-label="Email" className="px-4 py-3 text-slate-600">
                      {u.email}
                    </td>
                    <td data-label="Phone" className="px-4 py-3 text-slate-600">
                      {u.phone}
                    </td>
                    <td data-label="Role" className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td data-label="Account State" className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td data-label="Action" className="px-4 py-3">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u._id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {u.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: IMMUTABLE AUDIT LOGS */}
      {!loading && activeTab === 'audit' && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Immutable Governance Audit Trail</h2>
          <p className="text-xs text-slate-500">
            Chronological log of credential approvals, E-Prescription issuances, and booking actions.
          </p>
          <div className="mt-4 divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div className="flex items-start gap-3">
                  <Activity className="mt-0.5 h-4 w-4 text-teal-700 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-teal-800">
                        {log.action}
                      </span>{' '}
                      by {log.actorName} ({log.actorRole})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{log.details}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <PrescriptionModal
        appointment={rxModal}
        open={Boolean(rxModal)}
        onClose={() => setRxModal(null)}
      />
    </main>
  );
}

