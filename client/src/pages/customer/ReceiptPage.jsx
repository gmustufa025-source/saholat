import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, CheckCircle2, ArrowLeft } from 'lucide-react';
import api from '../../api/axios';

const ReceiptPage = () => {
  const { bookingId } = useParams();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadReceipt = async () => {
      try {
        const { data } = await api.get(`/payments/booking/${bookingId}`);
        setPayment(data.payment);
      } catch (err) {
        setError(err.response?.data?.message || 'Receipt not found');
      } finally {
        setLoading(false);
      }
    };
    loadReceipt();
  }, [bookingId]);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading receipt...</div>;
  }

  if (error || !payment) {
    return (
      <div className="max-w-lg mx-auto p-8 text-center">
        <p className="text-rose-600 font-medium">{error || 'Receipt unavailable'}</p>
        <Link
          to="/customer/bookings"
          className="inline-block mt-4 text-sm text-emerald-700 font-semibold hover:underline"
        >
          ← Back to My Bookings
        </Link>
      </div>
    );
  }

  const booking = payment.booking;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="mb-4 flex items-center justify-between no-print">
        <Link
          to="/customer/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bookings</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Receipt</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center justify-between pb-5 border-b border-slate-200">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Sahulat Official Receipt
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">
              {payment.receiptNumber}
            </h1>
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>PAID</span>
          </div>
        </div>

        <div className="py-5 space-y-3 text-sm border-b border-slate-200">
          <div className="flex justify-between">
            <span className="text-slate-500">Tracking Number</span>
            <span className="font-mono font-bold text-slate-900">
              {booking?.trackingNumber}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Service</span>
            <span className="font-semibold text-slate-900">
              {booking?.service?.title}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Customer</span>
            <span className="text-slate-800">{booking?.customer?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Provider</span>
            <span className="text-slate-800">
              {booking?.provider?.name || 'Assigned Specialist'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Service Area</span>
            <span className="text-slate-800">{booking?.area}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method</span>
            <span className="text-slate-800">Sahulat Digital Wallet</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Paid On</span>
            <span className="text-slate-800">
              {new Date(payment.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="pt-5 flex items-center justify-between">
          <span className="text-base font-bold text-slate-900">Total Paid</span>
          <span className="text-2xl font-bold text-emerald-700">
            PKR {Number(payment.amount).toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReceiptPage;