import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, Receipt, Clock, XCircle, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const STATUS_STEPS = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];

const badgeColor = (status) => {
  switch (status) {
    case 'Requested':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Accepted':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'On the way':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'In Progress':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const MyBookings = () => {
  const { updateWalletBalance } = useAuth();
  const { latestEvent } = useSocket();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const fetchBookings = async () => {
    try {
      const { data } = await api.get('/bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [latestEvent]);

  const handleWalletPay = async (booking) => {
    setFeedback('');
    setPayingId(booking._id);
    try {
      const idempotencyKey = `wallet-${booking._id}-${booking.trackingNumber}`;
      const { data } = await api.post(
        '/payments/wallet',
        { bookingId: booking._id, idempotencyKey },
        { headers: { 'x-idempotency-key': idempotencyKey } }
      );

      if (typeof data.walletBalance === 'number') {
        updateWalletBalance(data.walletBalance);
      }

      await fetchBookings();
      navigate(`/customer/receipt/${booking._id}`);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Wallet payment failed');
    } finally {
      setPayingId(null);
    }
  };

  const handleCancel = async (bookingId) => {
    setFeedback('');
    try {
      await api.patch(`/bookings/${bookingId}/status`, {
        status: 'Cancelled',
        note: 'Cancelled by customer',
      });
      await fetchBookings();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to cancel booking');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-500">
            Track real-time service progress, pay via wallet, and view receipts
          </p>
        </div>
        <Link
          to="/customer/book"
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
        >
          + New Booking
        </Link>
      </div>

      {feedback && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-slate-700 font-medium">You have no bookings yet.</p>
          <Link
            to="/customer"
            className="inline-block mt-3 text-sm font-semibold text-emerald-700 hover:underline"
          >
            Browse available services →
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const currentStepIdx = STATUS_STEPS.indexOf(booking.status);

            return (
              <div
                key={booking._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                        {booking.trackingNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeColor(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          booking.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {booking.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 mt-2">
                      {booking.service?.title || 'Service'}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Area: <span className="font-medium">{booking.area}</span> — {booking.address}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        Scheduled: {new Date(booking.scheduledDate).toLocaleString()}
                      </span>
                      {booking.provider && (
                        <span> • Provider: {booking.provider.name}</span>
                      )}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-bold text-slate-900">
                      PKR {Number(booking.amount).toLocaleString()}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      {booking.paymentStatus !== 'paid' &&
                        booking.status !== 'Cancelled' && (
                          <button
                            type="button"
                            disabled={payingId === booking._id}
                            onClick={() => handleWalletPay(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>
                              {payingId === booking._id
                                ? 'Processing...'
                                : 'Pay with Wallet'}
                            </span>
                          </button>
                        )}

                      {booking.paymentStatus === 'paid' && (
                        <Link
                          to={`/customer/receipt/${booking._id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>View Receipt</span>
                        </Link>
                      )}

                      {['Requested', 'Accepted'].includes(booking.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancel(booking._id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {booking.status !== 'Cancelled' && (
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="grid grid-cols-5 gap-2">
                      {STATUS_STEPS.map((step, idx) => {
                        const completed = idx <= currentStepIdx;
                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`h-1.5 rounded-full mb-1.5 ${
                                completed ? 'bg-emerald-600' : 'bg-slate-200'
                              }`}
                            />
                            <span
                              className={`text-[11px] font-medium block truncate ${
                                completed ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {booking.statusHistory && booking.statusHistory.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-600 mb-1.5">
                      Immutable Status History:
                    </p>
                    <div className="space-y-1">
                      {booking.statusHistory.map((entry, i) => (
                        <div
                          key={i}
                          className="text-xs text-slate-500 flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-slate-700">
                            {entry.status}
                          </span>
                          <span>— {entry.note}</span>
                          <span className="text-slate-400">
                            ({new Date(entry.changedAt).toLocaleString()})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyBookings;