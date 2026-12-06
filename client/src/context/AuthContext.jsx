import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sahulat_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('sahulat_token') || null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistSession = (newToken, newUser) => {
    if (newToken) {
      localStorage.setItem('sahulat_token', newToken);
      setToken(newToken);
    }
    if (newUser) {
      localStorage.setItem('sahulat_user', JSON.stringify(newUser));
      setUser(newUser);
    }
  };

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('sahulat_token');
    if (!activeToken) {
      setUser(null);
      setProviderProfile(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProviderProfile(data.providerProfile || null);
      localStorage.setItem('sahulat_user', JSON.stringify(data.user));
    } catch {
      localStorage.removeItem('sahulat_token');
      localStorage.removeItem('sahulat_user');
      setToken(null);
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    persistSession(data.token, data.user);
    await refreshUser();
    return data.user;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    persistSession(data.token, data.user);
    await refreshUser();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('sahulat_token');
    localStorage.removeItem('sahulat_user');
    setToken(null);
    setUser(null);
    setProviderProfile(null);
  };

  const updateWalletBalance = (newBalance) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, walletBalance: newBalance };
      localStorage.setItem('sahulat_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        providerProfile,
        loading,
        login,
        register,
        logout,
        refreshUser,
        updateWalletBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);