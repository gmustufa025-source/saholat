import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CalendarCheck, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

const KARACHI_AREAS = [
  'Karsaz',
  'DHA',
  'Clifton',
  'Gulshan-e-Iqbal',
  'PECHS',
  'Korangi',
  'North Nazimabad',
  'Bahria Town Karachi',
];

const BookService = () => {
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('serviceId') || '';
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      serviceId: preselectedServiceId,
      area: 'Karsaz',
      address: '',
      scheduledDate: '',
    },
  });

  const selectedServiceId = watch('serviceId');
  const selectedService = services.find((s) => s._id === selectedServiceId);

  useEffect(() => {
    const loadServices = async () => {
      try {
        const { data } = await api.get('/services');
        const list = data.services || [];
        setServices(list);
        if (!preselectedServiceId && list.length > 0) {
          setValue('serviceId', list[0]._id);
        }
      } catch (err) {
        console.error('Failed to load services:', err);
      }
    };
    loadServices();
  }, [preselectedServiceId, setValue]);

  const onSubmit = async (values) => {
    setServerError('');
    setSubmitting(true);
    try {
      await api.post('/bookings', values);
      navigate('/customer/bookings');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Book a Home Service</h1>
            <p className="text-xs text-slate-500">
              Schedule an appointment and get an instant SH-tracking ID
            </p>
          </div>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Select Service
            </label>
            <select
              {...register('serviceId', { required: 'Please select a service' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Choose a Service --</option>
              {services.map((srv) => (
                <option key={srv._id} value={srv._id}>
                  {srv.title} ({srv.category}) — PKR {Number(srv.price).toLocaleString()}
                </option>
              ))}
            </select>
            {errors.serviceId && (
              <p className="text-xs text-rose-600 mt-1">{errors.serviceId.message}</p>
            )}
          </div>

          {selectedService && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-sm">
              <div className="flex items-center justify-between font-semibold text-emerald-900">
                <span>{selectedService.title}</span>
                <span>PKR {Number(selectedService.price).toLocaleString()}</span>
              </div>
              <p className="text-xs text-emerald-700 mt-1">
                {selectedService.description}
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Area / Locality
            </label>
            <select
              {...register('area', { required: 'Area is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {KARACHI_AREAS.map((areaName) => (
                <option key={areaName} value={areaName}>
                  {areaName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Complete Street Address
            </label>
            <input
              type="text"
              placeholder="House #, Street #, Block / Sector, Landmark"
              {...register('address', { required: 'Complete address is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.address && (
              <p className="text-xs text-rose-600 mt-1">{errors.address.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Preferred Date & Time
            </label>
            <input
              type="datetime-local"
              {...register('scheduledDate', { required: 'Date & time is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.scheduledDate && (
              <p className="text-xs text-rose-600 mt-1">{errors.scheduledDate.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? 'Confirming Booking...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookService;