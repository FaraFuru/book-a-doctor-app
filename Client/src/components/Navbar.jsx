import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = user?.notifications?.length || 0;

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out safely');
    setMobileOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900 focus-visible:rounded-lg"
          aria-label="MediConnect Home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900 leading-none">
              Medi<span className="text-teal-700">Connect</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Healthcare Booking Platform
            </span>
          </div>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={linkClass}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Patient Portal
            </NavLink>
          )}
          {(user?.role === 'doctor' || user?.isDoctor) && (
            <NavLink to="/doctor" className={linkClass}>
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              Doctor Studio
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={linkClass}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Console
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    user.role === 'admin'
                      ? '/admin'
                      : user.role === 'doctor'
                      ? '/doctor?tab=notifications'
                      : '/dashboard?tab=notifications'
                  )
                }
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-teal-700"
                aria-label={`Notifications (${unreadCount} unread)`}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <UserCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900">
                    {user.isDoctor && !user.fullName.startsWith('Dr.') ? `Dr. ${user.fullName}` : user.fullName}
                  </p>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
                    {user.role}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
              >
                Book a Doctor
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={linkClass}>
              Home
            </NavLink>
            {user && (
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={linkClass}>
                Patient Portal
              </NavLink>
            )}
            {(user?.role === 'doctor' || user?.isDoctor) && (
              <NavLink to="/doctor" onClick={() => setMobileOpen(false)} className={linkClass}>
                Doctor Studio
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={linkClass}>
                Admin Console
              </NavLink>
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                  <p className="text-xs uppercase text-teal-700">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-xl bg-teal-700 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

