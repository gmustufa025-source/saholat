import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ShieldCheck, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const ProviderApply = () => {
  const { refreshUser } = useAuth();
  const { latestEvent } = useSocket();

  const [profile, setProfile] = useState(null);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      bio: '',
      categories: 'Home, Maintenance',
      areas: 'Karsaz, DHA, Gulshan',
    },
  });

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/providers/me');
      setProfile(data.profile);
      if (data.profile) {
        setValue('bio', data.profile.bio || '');
        if (data.profile.categories?.length) {
          setValue('categories', data.profile.categories.join(', '));
        }
        if (data.profile.areas?.length) {
          setValue('areas', data.profile.areas.join(', '));
        }
      }
    } catch (err) {
      console.error('Failed to load provider profile:', err);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [latestEvent]);

  const onSubmit = async (values) => {
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('bio', values.bio);
      formData.append('categories', values.categories);
      formData.append('areas', values.areas);

      for (const file of files) {
        formData.append('documents', file);
      }

      const { data } = await api.post('/providers/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setProfile(data.profile);
      setFiles([]);
      setMessage('Verification application submitted! Status is now pending admin review.');
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'verified') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'rejected') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Provider Verification & Profile
              </h1>
              <p className="text-xs text-slate-500">
                Upload CNIC / skill documents to get verified by Sahulat Admin
              </p>
            </div>
          </div>

          {profile?.verificationStatus && (
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${statusBadge(
                profile.verificationStatus
              )}`}
            >
              {profile.verificationStatus}
            </span>
          )}
        </div>

        {profile?.verificationStatus === 'rejected' && profile.rejectionReason && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <span className="font-semibold">Rejection Reason:</span> {profile.rejectionReason}
          </div>
        )}

        {message && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Professional Bio & Experience
            </label>
            <textarea
              rows={3}
              placeholder="Describe your years of experience, tools, and specialties..."
              {...register('bio', { required: 'Bio is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {errors.bio && (
              <p className="text-xs text-rose-600 mt-1">{errors.bio.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Service Categories (comma-separated)
            </label>
            <input
              type="text"
              placeholder="Home, Maintenance, Cleaning"
              {...register('categories', { required: 'At least one category is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Covered Areas in Karachi (comma-separated)
            </label>
            <input
              type="text"
              placeholder="Karsaz, DHA, Clifton, Gulshan-e-Iqbal"
              {...register('areas', { required: 'At least one area is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Verification Documents (CNIC / Certificate / Photo)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-5 cursor-pointer transition bg-slate-50/60">
              <Upload className="w-6 h-6 text-slate-500 mb-1.5" />
              <span className="text-xs font-medium text-slate-700">
                Click to choose files (JPG, PNG, WEBP, PDF)
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>
            {files.length > 0 && (
              <div className="mt-2 text-xs text-emerald-700 font-medium">
                Selected {files.length} file(s): {files.map((f) => f.name).join(', ')}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit for Verification'}
          </button>
        </form>

        {profile?.documents?.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800 mb-2">
              Uploaded Documents ({profile.documents.length})
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {profile.documents.map((doc, idx) => (
                <li key={idx} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg">
                  <span className="truncate font-medium">{doc.fileName}</span>
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 font-semibold hover:underline ml-3 shrink-0"
                  >
                    Preview
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderApply;