import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Wallet, LogOut, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const homePath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'provider'
      ? '/provider'
      : '/customer';

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to={user ? homePath : '/login'} className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              Sahulat
            </span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Home Services
            </span>
          </div>
        </Link>

        {user ? (
          <div className="flex items-center gap-2 sm:gap-4">
            {user.role === 'customer' && (
              <>
                <Link
                  to="/customer"
                  className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
                >
                  Services
                </Link>
                <Link
                  to="/customer/book"
                  className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
                >
                  Book Service
                </Link>
                <Link
                  to="/customer/bookings"
                  className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
                >
                  My Bookings
                </Link>
                <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                  <Wallet className="w-3.5 h-3.5" />
                  <span>PKR {Number(user.walletBalance || 0).toLocaleString()}</span>
                </div>
              </>
            )}

            {user.role === 'provider' && (
              <>
                <Link
                  to="/provider"
                  className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
                >
                  Dashboard
                </Link>
                <Link
                  to="/provider/apply"
                  className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 flex items-center gap-1"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verification</span>
                </Link>
              </>
            )}

            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="text-sm font-medium text-slate-700 hover:text-emerald-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
              >
                Admin Console
              </Link>
            )}

            <NotificationBell />

            <div className="hidden sm:block text-right leading-tight">
              <div className="text-xs font-semibold text-slate-900">{user.name}</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500">
                {user.role}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;