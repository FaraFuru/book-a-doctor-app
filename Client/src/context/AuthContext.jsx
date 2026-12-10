import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('mc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [doctorApplication, setDoctorApplication] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistUser = useCallback((u) => {
    setUser(u);
    if (u) {
      localStorage.setItem('mc_user', JSON.stringify(u));
    } else {
      localStorage.removeItem('mc_user');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('mc_token');
    if (!token) {
      persistUser(null);
      setDoctorApplication(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data.success) {
        persistUser(data.user);
        setDoctorApplication(data.doctorApplication || null);
        return data.user;
      }
    } catch {
      localStorage.removeItem('mc_token');
      persistUser(null);
      setDoctorApplication(null);
    } finally {
      setLoading(false);
    }
    return null;
  }, [persistUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('mc_token', data.token);
    persistUser(data.user);
    setDoctorApplication(data.doctorApplication || null);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('mc_token', data.token);
    persistUser(data.user);
    setDoctorApplication(null);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Stateless JWT logout
    }
    localStorage.removeItem('mc_token');
    persistUser(null);
    setDoctorApplication(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        doctorApplication,
        loading,
        login,
        register,
        logout,
        refreshUser,
        setUser: persistUser,
        setDoctorApplication,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

