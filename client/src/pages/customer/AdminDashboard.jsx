import React, { useState, useEffect } from 'react';
import { ShieldCheck, Search, CheckCircle, XCircle, ClipboardList } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';

const AdminDashboard = () => {
  const { latestEvent } = useSocket();

  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [providerFilter, setProviderFilter] = useState('All');
  const [bookingFilter, setBookingFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    try {
      const [provRes, bookRes] = await Promise.all([
        api.get('/admin/providers', {
          params: { status: providerFilter, search },
        }),
        api.get('/admin/bookings', {
          params: { status: bookingFilter, search },
        }),
      ]);
      setProviders(provRes.data.providers || []);
      setBookings(bookRes.data.bookings || []);
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [providerFilter, bookingFilter, search, latestEvent]);

  const handleVerify = async (profileId, status) => {
    setFeedback('');
    const reason = rejectionReasons[profileId] || '';

    if (status === 'rejected' && !reason.trim()) {
      setFeedback('Please enter a rejection reason before rejecting a provider.');
      return;
    }

    try {
      await api.patch(`/admin/providers/${profileId}/verify`, {
        status,
        rejectionReason: reason,
      });
      setFeedback(`Provider marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500">
            Review provider verification documents, approve/reject applications, and monitor bookings
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, area, SH-ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {feedback}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span>Provider Verification Queue ({providers.length})</span>
          </h2>

          <div className="flex items-center gap-2">
            {['All', 'pending', 'verified', 'rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setProviderFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                  providerFilter === st
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-6 text-center">Loading providers...</p>
        ) : providers.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No provider profiles match this filter.
          </p>
        ) : (
          <div className="space-y-4">
            {providers.map((prof) => (
              <div
                key={prof._id}
                className="border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">
                      {prof.user?.name || 'Provider'}
                    </span>
                    <span className="text-xs text-slate-500">({prof.user?.email})</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                        prof.verificationStatus === 'verified'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : prof.verificationStatus === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {prof.verificationStatus}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">{prof.bio || 'No bio provided.'}</p>
                  <p className="text-xs text-slate-500">
                    Areas: <span className="font-medium">{prof.areas?.join(', ') || '—'}</span>{' '}
                    • Categories:{' '}
                    <span className="font-medium">{prof.categories?.join(', ') || '—'}</span>
                  </p>

                  {prof.documents?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {prof.documents.map((doc, i) => (
                        <a
                          key={i}
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-emerald-800 font-medium"
                        >
                          Doc: {doc.fileName}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                  <input
                    type="text"
                    placeholder="Rejection reason (if rejecting)"
                    value={rejectionReasons[prof._id] || ''}
                    onChange={(e) =>
                      setRejectionReasons((prev) => ({
                        ...prev,
                        [prof._id]: e.target.value,
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-full sm:w-56"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerify(prof._id, 'verified')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleVerify(prof._id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-emerald-700" />
            <span>All Platform Bookings ({bookings.length})</span>
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingFilter(st)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    bookingFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Tracking</th>
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Area</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id} className="text-slate-700">
                  <td className="py-3 pr-4 font-mono text-xs font-bold text-slate-900">
                    {b.trackingNumber}
                  </td>
                  <td className="py-3 pr-4 font-medium">{b.service?.title}</td>
                  <td className="py-3 pr-4 text-xs">{b.customer?.name}</td>
                  <td className="py-3 pr-4 text-xs">{b.area}</td>
                  <td className="py-3 pr-4 font-semibold">
                    PKR {Number(b.amount).toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold">{b.status}</td>
                  <td className="py-3 text-xs uppercase">{b.paymentStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;