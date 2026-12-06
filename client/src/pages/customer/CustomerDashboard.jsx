import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import api from '../../api/axios';

const CATEGORIES = ['All', 'Home', 'Maintenance', 'Cleaning', 'Health'];

const CustomerDashboard = () => {
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();
      if (area.trim()) params.area = area.trim();

      const { data } = await api.get('/services', { params });
      setServices(data.services || []);
    } catch (err) {
      console.error('Error loading services:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchServices();
    }, 250);
    return () => clearTimeout(timer);
  }, [category, search, area]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-gradient-to-r from-emerald-700 to-teal-700 rounded-2xl p-6 sm:p-8 text-white mb-8 shadow-sm">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Verified Technicians & Home Care</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Reliable Household Services at Your Doorstep
          </h1>
          <p className="text-emerald-100 text-sm mt-2">
            Browse verified providers across Karachi, book instantly with live status tracking, and pay safely with your Sahulat Wallet.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search AC repair, plumbing, cleaning..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm focus:outline-none"
            />
          </div>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Filter by area (e.g. Karsaz, DHA, Gulshan)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition cursor-pointer ${
              category === cat
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-slate-600 font-medium">No matching services found.</p>
          <p className="text-slate-400 text-sm mt-1">
            Try clearing your area filter or switching categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((service) => (
            <div
              key={service._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {service.category}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    PKR {Number(service.price).toLocaleString()}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900">{service.title}</h2>
                <p className="text-sm text-slate-600 mt-1.5 line-clamp-2">
                  {service.description || 'Professional doorstep service by verified expert.'}
                </p>

                {service.provider && (
                  <p className="text-xs text-slate-500 mt-3">
                    Provider: <span className="font-semibold text-slate-700">{service.provider.name}</span>
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to={`/customer/book?serviceId=${service._id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                >
                  <span>Book Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;