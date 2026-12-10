import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Patient Demo',
    name: 'Daniel Morgan',
    email: 'patient@mediconnect.health',
    password: 'Password123!',
    role: 'patient',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: User,
  },
  {
    label: 'Doctor Demo',
    name: 'Dr. Clara Vance',
    email: 'doctor@mediconnect.health',
    password: 'Password123!',
    role: 'doctor',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    icon: Stethoscope,
  },
  {
    label: 'Admin Demo',
    name: 'Evelyn Carter',
    email: 'admin@mediconnect.health',
    password: 'Password123!',
    role: 'admin',
    badge: 'bg-violet-50 text-violet-800 border-violet-200',
    icon: ShieldCheck,
  },
];

export default function AuthPage({ defaultMode = 'login' }) {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : defaultMode;

  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    bloodGroup: '',
  });

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const redirectByRole = (user) => {
    if (user.role === 'admin') navigate('/admin');
    else if (user.role === 'doctor' || user.isDoctor) navigate('/doctor');
    else navigate('/dashboard');
  };

  const handleDemoLogin = async (account) => {
    setSubmitting(true);
    try {
      const data = await login(account.email, account.password);
      toast.success(`Signed in as ${data.user.fullName} (${data.user.role})`);
      redirectByRole(data.user);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const data = await login(form.email, form.password);
        toast.success(`Welcome back, ${data.user.fullName}!`);
        redirectByRole(data.user);
      } else {
        const data = await register(form);
        toast.success('Account created! Welcome to MediConnect.');
        redirectByRole(data.user);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left column: Quick Demo Panel */}
        <section className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-teal-900 to-slate-900 p-7 text-white shadow-xl">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400 text-slate-950">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xl font-extrabold">MediConnect</span>
            </div>
            <h1 className="mt-5 text-2xl font-extrabold leading-tight">
              Secure Healthcare Access for Patients, Doctors & Admins
            </h1>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">
              Protected by bcryptjs password hashing, stateless JWT authentication, and Role-Based Access Control (RBAC).
            </p>

            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-300">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                One-Click Demo Login (Instant Evaluation)
              </p>
              <div className="mt-3 space-y-2.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(acc)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-slate-950/40 px-4 py-3 text-left transition hover:border-teal-300 hover:bg-slate-950/65 disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                        <acc.icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{acc.label}</p>
                        <p className="text-xs text-slate-300">{acc.name} • {acc.email}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-teal-400 px-2.5 py-1 text-xs font-bold text-slate-950">
                      Sign In
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-300">
                All demo accounts use password <code className="rounded bg-white/15 px-1.5 py-0.5 text-white">Password123!</code>
              </p>
            </div>
          </div>
        </section>

        {/* Right column: Auth Form */}
        <section className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-9 shadow-sm">
            <div className="flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => setMode('login')}
                className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                  mode === 'login' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => setMode('register')}
                className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                  mode === 'register' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Patient Account
              </button>
            </div>

            <div className="mt-6">
              <h2 className="text-2xl font-extrabold text-slate-900">
                {mode === 'login' ? 'Sign in to your account' : 'Register for MediConnect'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {mode === 'login'
                  ? 'Enter your credentials to access appointments, triage, or clinic dashboards.'
                  : 'New accounts start as Patients. Clinicians can submit a Doctor Application immediately after sign-up.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-semibold text-slate-800">
                    Full Name <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-name"
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="e.g. Jordan Taylor"
                      className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-slate-800">
                  Email Address <span aria-hidden="true" className="text-rose-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-phone" className="block text-sm font-semibold text-slate-800">
                      Phone Number <span aria-hidden="true" className="text-rose-600">*</span>
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        id="auth-phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+1 (555) 234-5678"
                        className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-blood" className="block text-sm font-semibold text-slate-800">
                      Blood Group (Optional)
                    </label>
                    <select
                      id="auth-blood"
                      name="bloodGroup"
                      value={form.bloodGroup}
                      onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-teal-600"
                    >
                      <option value="">Select blood group</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-sm font-semibold text-slate-800">
                    Password <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    aria-describedby="password-hint"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm text-slate-900 focus:border-teal-600"
                  />
                </div>
                <p id="password-hint" className="mt-1 text-xs text-slate-500">
                  Minimum 6 characters. Passwords are salted and hashed with bcryptjs.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-xl bg-teal-700 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to MediConnect'
                  : 'Create Patient Account'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

