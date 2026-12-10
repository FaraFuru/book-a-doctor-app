import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  FileUp,
  MapPin,
  ShieldCheck,
  Sparkles,
  Video,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { FALLBACK_AVATAR } from '../api/client';
import NativeDialog from './NativeDialog';

const QUICK_SYMPTOMS = [
  'Chest Tightness / Palpitations',
  'High Blood Pressure Monitoring',
  'Severe Migraine / Dizziness',
  'Persistent Skin Rash / Eczema',
  'Joint Stiffness / Knee Injury',
  'Earache / Chronic Sinusitis',
  'Blurred Vision / Eye Strain',
  'Annual Health Checkup / Fatigue',
];

export default function BookingModal({ doctor, open, onClose, onBooked, preselectedSymptoms = [] }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [timeSlot, setTimeSlot] = useState('');
  const [consultationType, setConsultationType] = useState('In-Person');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && doctor) {
      setConsultationType(doctor.consultationTypes?.[0] || 'In-Person');
      setSelectedSymptoms(preselectedSymptoms || []);
      setReasonForVisit('');
      setFile(null);
    }
  }, [open, doctor, preselectedSymptoms]);

  useEffect(() => {
    if (!open || !doctor?._id || !date) return;
    let active = true;
    setLoadingSlots(true);
    api
      .get(`/doctors/${doctor._id}?date=${date}`)
      .then(({ data }) => {
        if (!active) return;
        const taken = data.data?.bookedSlots || [];
        setBookedSlots(taken);
        const firstFree = (doctor.availableSlots || []).find((s) => !taken.includes(s));
        setTimeSlot(firstFree || '');
      })
      .catch(() => {
        if (active) setBookedSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [open, doctor, date]);

  if (!doctor) return null;

  const consultationFee = Math.round(Number(doctor.fees) || 0);
  const platformFee = Math.max(5, Math.round(consultationFee * 0.08));
  const totalAmount = consultationFee + platformFee;

  const toggleSymptom = (sym) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!timeSlot) {
      toast.error('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('doctorId', doctor._id);
      formData.append('date', date);
      formData.append('timeSlot', timeSlot);
      formData.append('consultationType', consultationType);
      formData.append('reasonForVisit', reasonForVisit.trim() || 'Clinical consultation');
      formData.append('symptoms', JSON.stringify(selectedSymptoms));
      if (file) {
        formData.append('document', file);
      }

      const { data } = await api.post('/appointments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(data.message || 'Appointment booked successfully!');
      onBooked?.(data.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={`Book Consultation with ${doctor.fullName}`}
      subtitle={`${doctor.specialization} • ${doctor.hospital}, ${doctor.city}`}
    >
      <div className="mb-5 flex items-center gap-4 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
        <img
          src={doctor.avatar || FALLBACK_AVATAR}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_AVATAR;
          }}
          alt={doctor.fullName}
          className="h-14 w-14 rounded-xl object-cover ring-2 ring-white"
        />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-900">{doctor.fullName}</p>
          <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
            <MapPin className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            {doctor.address}
          </p>
          <p className="text-xs text-teal-800 font-medium mt-1">
            Clinic Hours: {doctor.timings?.start || '09:00'} – {doctor.timings?.end || '17:00'} •{' '}
            {doctor.experience} yrs experience
          </p>
        </div>
        <div className="text-right">
          <span className="text-xl font-extrabold text-teal-800">${consultationFee}</span>
          <span className="block text-[11px] text-slate-500">Consultation</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="book-date" className="block text-sm font-semibold text-slate-800">
              Appointment Date <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <div className="relative mt-1.5">
              <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="book-date"
                name="date"
                type="date"
                min={todayStr}
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-teal-600"
              />
            </div>
          </div>

          <fieldset>
            <legend className="block text-sm font-semibold text-slate-800">
              Consultation Mode
            </legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(doctor.consultationTypes?.length ? doctor.consultationTypes : ['In-Person', 'Telehealth']).map(
                (mode) => (
                  <label
                    key={mode}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      consultationType === mode
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="consultationType"
                      value={mode}
                      checked={consultationType === mode}
                      onChange={() => setConsultationType(mode)}
                      className="sr-only"
                    />
                    {mode === 'Telehealth' ? (
                      <Video className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {mode}
                  </label>
                )
              )}
            </div>
          </fieldset>
        </div>

        <fieldset>
          <legend className="flex items-center justify-between text-sm font-semibold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Live Available Time Slots <span aria-hidden="true" className="text-rose-600">*</span>
            </span>
            {loadingSlots && <span className="text-xs font-normal text-slate-500">Checking schedule...</span>}
          </legend>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(doctor.availableSlots || ['09:00', '10:00', '11:00', '14:00', '15:30']).map((slot) => {
              const isBooked = bookedSlots.includes(slot);
              const isSelected = timeSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={isBooked}
                  onClick={() => setTimeSlot(slot)}
                  className={`rounded-xl border px-2 py-2 text-sm font-semibold transition ${
                    isBooked
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                      : isSelected
                      ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                      : 'border-slate-300 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Crossed-out slots are already reserved to prevent double-booking conflicts.
          </p>
        </fieldset>

        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Symptoms for Automated Clinical Triage (Optional)
          </span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_SYMPTOMS.map((sym) => {
              const active = selectedSymptoms.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleSymptom(sym)}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="book-reason" className="block text-sm font-semibold text-slate-800">
            Reason for Visit / Clinical Notes
          </label>
          <textarea
            id="book-reason"
            name="reasonForVisit"
            rows={2}
            value={reasonForVisit}
            onChange={(e) => setReasonForVisit(e.target.value)}
            placeholder="Describe your primary concern, duration of symptoms, or current medications..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600"
          />
        </div>

        <div>
          <label htmlFor="book-doc" className="block text-sm font-semibold text-slate-800">
            Upload Medical Record / Insurance Card (Optional, PDF/Image max 5MB)
          </label>
          <label
            htmlFor="book-doc"
            className="mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 transition hover:border-teal-500 hover:bg-teal-50/40"
          >
            <span className="flex items-center gap-2 truncate">
              <FileUp className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
              {file ? file.name : 'Choose PDF, PNG, JPG, or lab report...'}
            </span>
            <span className="ml-2 shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 shadow-xs">
              Browse
            </span>
          </label>
          <input
            id="book-doc"
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp,.txt"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="sr-only"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Specialist Consultation Fee</span>
            <span className="font-semibold text-slate-900">${consultationFee}</span>
          </div>
          <div className="mt-1 flex justify-between text-slate-600">
            <span>MediConnect Digital Care & Scheduling Fee (8%)</span>
            <span className="font-semibold text-slate-900">${platformFee}</span>
          </div>
          <div className="mt-2.5 flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
            <span>Authoritative Total</span>
            <span className="text-teal-800">${totalAmount}</span>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Verified server-side pricing. No upfront charge until clinic confirmation.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !timeSlot}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
          >
            {submitting ? 'Confirming Slot...' : `Confirm Booking ($${totalAmount})`}
          </button>
        </div>
      </form>
    </NativeDialog>
  );
}

