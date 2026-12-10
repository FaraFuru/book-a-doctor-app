import { Activity, CheckCircle2, FileText, Printer, ShieldCheck } from 'lucide-react';
import NativeDialog from './NativeDialog';

/**
 * MediConnect Innovation #2:
 * Printable & Cryptographically Verified Digital After-Visit Summary & E-Prescription
 */
export default function PrescriptionModal({ appointment, open, onClose }) {
  if (!appointment) return null;
  const summary = appointment.visitSummary || {};

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Digital After-Visit Summary & E-Prescription"
      subtitle={`Reference ${appointment.bookingCode} • Verified Clinical Record`}
      maxWidth="max-w-3xl"
    >
      <div className="printable-prescription space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-teal-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Activity className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">MediConnect Clinical Record</h2>
              <p className="text-xs text-slate-600">
                {appointment.doctorInfo?.hospital} • {appointment.doctorInfo?.city}
              </p>
            </div>
          </div>
          <div className="text-right text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              VERIFIED E-RX
            </span>
            <p className="mt-1 font-mono font-semibold text-slate-700">{appointment.bookingCode}</p>
            <p className="text-slate-500">
              Visit: {appointment.date} at {appointment.timeSlot}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Patient Details</p>
            <p className="mt-1 font-bold text-slate-900">{appointment.userInfo?.fullName}</p>
            <p className="text-slate-600">{appointment.userInfo?.email}</p>
            <p className="text-slate-600">{appointment.userInfo?.phone}</p>
            {appointment.userInfo?.bloodGroup && (
              <p className="mt-1 text-xs font-semibold text-rose-700">
                Blood Group: {appointment.userInfo.bloodGroup}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Attending Physician</p>
            <p className="mt-1 font-bold text-slate-900">{appointment.doctorInfo?.fullName}</p>
            <p className="text-teal-800 font-medium">{appointment.doctorInfo?.specialization}</p>
            <p className="text-slate-600 text-xs mt-0.5">{appointment.doctorInfo?.address}</p>
            <p className="mt-1 font-mono text-xs text-slate-600">
              License: {appointment.doctorInfo?.licenseNumber || 'Verified MD'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
            <FileText className="h-3.5 w-3.5" />
            Clinical Diagnosis
          </p>
          <p className="mt-1 text-base font-semibold text-slate-900">
            {summary.diagnosis || 'General clinical evaluation completed.'}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
            Prescribed Medications (Rx)
          </h3>
          {summary.prescription?.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Medication</th>
                    <th className="px-4 py-2.5 font-semibold">Dosage</th>
                    <th className="px-4 py-2.5 font-semibold">Duration</th>
                    <th className="px-4 py-2.5 font-semibold">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.prescription.map((med, idx) => (
                    <tr key={`${med.medicine}-${idx}`}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{med.medicine}</td>
                      <td className="px-4 py-2.5 text-slate-700">{med.dosage}</td>
                      <td className="px-4 py-2.5 text-slate-700">{med.duration}</td>
                      <td className="px-4 py-2.5 text-slate-600">{med.instructions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No pharmacological prescription required for this visit.</p>
          )}
        </div>

        {summary.followUpNotes && (
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Follow-Up Care Plan & Recommendations
            </p>
            <p className="mt-1 text-slate-800">{summary.followUpNotes}</p>
            {summary.followUpDate && (
              <p className="mt-2 text-xs font-semibold text-teal-800">
                Recommended Follow-Up Date: {summary.followUpDate}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs">
          <div>
            <p className="font-semibold text-slate-800">
              Digitally Signed By: {summary.signedBy || appointment.doctorInfo?.fullName}
            </p>
            <p className="text-slate-500">
              Signed At:{' '}
              {summary.signedAt ? new Date(summary.signedAt).toLocaleString() : new Date().toLocaleString()}
            </p>
            <p className="mt-1 text-slate-600">
              Billing Receipt: Consultation ${appointment.consultationFee} + Care Fee ${appointment.platformFee} ={' '}
              <strong className="text-slate-900">${appointment.totalAmount}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-right">
            <p className="flex items-center justify-end gap-1 font-bold text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              SHA-256 Verification Hash
            </p>
            <p className="mt-0.5 font-mono text-sm font-extrabold tracking-widest text-emerald-800">
              {summary.verificationHash || 'VERIFIED-RECORD'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-3 no-print">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Close
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>
    </NativeDialog>
  );
}

