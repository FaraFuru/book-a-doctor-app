import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, Star, Stethoscope } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { FALLBACK_AVATAR } from '../api/client';

export default function SymptomTriagePanel({ onSelectDoctor }) {
  const [catalog, setCatalog] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [reason, setReason] = useState('');
  const [city, setCity] = useState('');
  const [consultationType, setConsultationType] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api
      .get('/doctors/symptoms')
      .then(({ data }) => setCatalog(data.data || []))
      .catch(() => {});
  }, []);

  const toggleSymptom = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0 && !reason.trim()) {
      toast.error('Select at least one symptom or describe how you feel.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/doctors/recommend', {
        symptoms: selectedIds,
        reason,
        city,
        consultationType,
      });
      setResult(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to run clinical triage.');
    } finally {
      setLoading(false);
    }
  };

  const urgencyStyles = {
    urgent: 'border-rose-300 bg-rose-50 text-rose-900',
    moderate: 'border-amber-300 bg-amber-50 text-amber-900',
    routine: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-sky-50 p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Clinical Innovation #1
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900">
              Smart Symptom Triage & Specialist Match Engine
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select your current symptoms to compute clinical urgency, identify the right specialty, and rank verified specialists by match score and fee fairness.
            </p>
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="mt-5 space-y-4">
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">
              1. Select Symptoms You Are Experiencing
            </legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {catalog.map((item) => {
                const active = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSymptom(item.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-1">
              <label htmlFor="triage-city" className="block text-sm font-semibold text-slate-800">
                Preferred City (Optional)
              </label>
              <select
                id="triage-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value="">Any City</option>
                <option value="San Francisco">San Francisco</option>
                <option value="Seattle">Seattle</option>
                <option value="Boston">Boston</option>
                <option value="Chicago">Chicago</option>
                <option value="Austin">Austin</option>
              </select>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="triage-mode" className="block text-sm font-semibold text-slate-800">
                Preferred Mode (Optional)
              </label>
              <select
                id="triage-mode"
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value="">In-Person or Telehealth</option>
                <option value="In-Person">In-Person Visit</option>
                <option value="Telehealth">Telehealth Video</option>
              </select>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="triage-reason" className="block text-sm font-semibold text-slate-800">
                Additional Symptom Notes
              </label>
              <input
                id="triage-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. started 2 days ago after running"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">
              Informational clinical triage — for life-threatening emergencies, always call emergency services.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Analyzing Symptoms...' : 'Run Smart Triage & Match Doctors'}
            </button>
          </div>
        </form>
      </div>

      {result && (
        <div className="space-y-4" aria-live="polite">
          <div
            className={`rounded-2xl border p-5 ${
              urgencyStyles[result.triage.triageUrgency] || urgencyStyles.routine
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {result.triage.triageUrgency === 'urgent' ? (
                  <AlertTriangle className="h-5 w-5 text-rose-700" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
                )}
                <h3 className="text-base font-extrabold uppercase tracking-wide">
                  Triage Level: {result.triage.triageUrgency} (Score {result.triage.triageScore}/100)
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.triage.recommendedSpecialties.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-slate-900 shadow-2xs"
                  >
                    Recommended: {spec}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm">{result.triage.advisory}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {result.recommendations.map((doc) => (
              <article
                key={doc._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={doc.avatar || FALLBACK_AVATAR}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_AVATAR;
                        }}
                        alt={doc.fullName}
                        className="h-12 w-12 rounded-xl object-cover"
                      />
                      <div>
                        <h4 className="font-bold text-slate-900">{doc.fullName}</h4>
                        <p className="text-xs font-semibold text-teal-700">{doc.specialization}</p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-teal-700 px-2.5 py-1 text-xs font-extrabold text-white">
                      {doc.matchScore}% Match
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-600">
                    {doc.hospital} • {doc.city}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 font-semibold text-amber-800">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {doc.rating}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                      ${doc.fees} / visit
                    </span>
                    {doc.feeFairness && (
                      <span className="rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">
                        {doc.feeFairness.label}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectDoctor?.(
                      doc,
                      catalog.filter((c) => selectedIds.includes(c.id)).map((c) => c.label)
                    )
                  }
                  className="mt-4 w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Book Matched Specialist
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

