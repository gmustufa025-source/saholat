import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Briefcase, PlusCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const NEXT_STATUS_MAP = {
  Requested: 'Accepted',
  Accepted: 'On the way',
  'On the way': 'In Progress',
  'In Progress': 'Completed',
};

const ProviderDashboard = () => {
  const { providerProfile, refreshUser } = useAuth();
  const { latestEvent } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      category: 'Home',
      description: '',
      price: '',
    },
  });

  const isVerified = providerProfile?.verificationStatus === 'verified';

  const loadData = async () => {
    try {
      const [bookingsRes, servicesRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/services'),
      ]);
      setBookings(bookingsRes.data.bookings || []);
      setServices(servicesRes.data.services || []);
    } catch (err) {
      console.error('Error loading provider dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    loadData();
  }, [latestEvent]);

  const handleAdvanceStatus = async (bookingId, nextStatus) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status: nextStatus });
      setStatusMsg(`Booking updated to "${nextStatus}"`);
      await loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not update booking status');
    }
  };

  const onCreateService = async (values) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await api.post('/services', values);
      setStatusMsg('New service published successfully!');
      reset();
      await loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to publish service');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Provider Dashboard</h1>
          <p className="text-sm text-slate-500">
            Manage incoming jobs, advance live booking statuses, and publish services
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
              isVerified
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            Status: {providerProfile?.verificationStatus || 'pending'}
          </span>
          <Link
            to="/provider/apply"
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Verification Docs
          </Link>
        </div>
      </div>

      {!isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 text-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Verification Required to Publish Services</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Submit your verification documents on the Verification page so an Admin can approve your account.
            </p>
          </div>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-700" />
            <span>Service Bookings ({bookings.length})</span>
          </h2>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No bookings assigned yet.
            </div>
          ) : (
            bookings.map((b) => {
              const nextStatus = NEXT_STATUS_MAP[b.status];
              return (
                <div
                  key={b._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                        {b.trackingNumber}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {b.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1.5">
                      {b.service?.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <span className="font-medium">{b.customer?.name}</span> • Area:{' '}
                      <span className="font-medium">{b.area}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{b.address}</p>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900 mb-2">
                      PKR {Number(b.amount).toLocaleString()}
                    </div>
                    {nextStatus ? (
                      <button
                        type="button"
                        onClick={() => handleAdvanceStatus(b._id, nextStatus)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark as "{nextStatus}"
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">
                        {b.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <PlusCircle className="w-4 h-4 text-emerald-700" />
              <span>Add New Service</span>
            </h2>

            <form onSubmit={handleSubmit(onCreateService)} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Service Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Split AC Installation"
                  {...register('title', { required: 'Title is required' })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                {errors.title && (
                  <p className="text-xs text-rose-600 mt-0.5">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  {...register('category')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Home">Home</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Cleaning">Cleaning</option>
                  <option value="Health">Health</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Price (PKR)
                </label>
                <input
                  type="number"
                  placeholder="2000"
                  {...register('price', { required: 'Price is required', min: 1 })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Short details of what is included..."
                  {...register('description')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={!isVerified}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
              >
                {isVerified ? 'Publish Service' : 'Verify Account First'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Active Platform Services ({services.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {services.map((srv) => (
                <div
                  key={srv._id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                >
                  <span className="font-medium text-slate-800 truncate pr-2">
                    {srv.title}
                  </span>
                  <span className="font-semibold text-emerald-700 shrink-0">
                    PKR {Number(srv.price).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboard;