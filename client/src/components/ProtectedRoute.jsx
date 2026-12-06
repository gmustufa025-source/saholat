import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const roleHomeMap = {
  customer: '/customer',
  provider: '/provider',
  admin: '/admin',
};

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-600 text-sm">
        Loading Sahulat...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallbackRoute = roleHomeMap[user.role] || '/login';
    return <Navigate to={fallbackRoute} replace />;
  }

  return children;
};

export default ProtectedRoute;