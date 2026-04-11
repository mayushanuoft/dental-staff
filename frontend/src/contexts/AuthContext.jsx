import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

function decodeJWT(token) {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return decoded;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [role, setRole] = useState(() => localStorage.getItem('role'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (storedRole) => {
    try {
      if (storedRole === 'REGULAR') {
        const res = await api.get('/users/me');
        setUser(res.data);
      } else if (storedRole === 'BUSINESS') {
        const res = await api.get('/businesses/me');
        setUser(res.data);
      } else if (storedRole === 'ADMIN') {
        setUser({ role: 'ADMIN' });
      }
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedRole = localStorage.getItem('role');
    if (storedToken && storedRole) {
      setToken(storedToken);
      setRole(storedRole);
      fetchProfile(storedRole).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [fetchProfile]);

  const login = useCallback(async (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);

    const decoded = decodeJWT(newToken);
    let detectedRole = null;

    if (decoded && decoded.role) {
      detectedRole = decoded.role.toUpperCase();
    } else {
      try {
        const res = await api.get('/users/me', {
          headers: { Authorization: `Bearer ${newToken}` },
        });
        if (res.data) {
          detectedRole = (res.data.role || 'regular').toUpperCase();
        }
      } catch {
        try {
          const res = await api.get('/businesses/me', {
            headers: { Authorization: `Bearer ${newToken}` },
          });
          if (res.data) {
            detectedRole = 'BUSINESS';
          }
        } catch {
          detectedRole = 'ADMIN';
        }
      }
    }

    localStorage.setItem('role', detectedRole);
    setRole(detectedRole);

    if (detectedRole === 'REGULAR') {
      const res = await api.get('/users/me');
      setUser(res.data);
    } else if (detectedRole === 'BUSINESS') {
      const res = await api.get('/businesses/me');
      setUser(res.data);
    } else {
      setUser({ role: 'ADMIN' });
    }

    return detectedRole;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((data) => {
    setUser((prev) => ({ ...prev, ...data }));
  }, []);

  const value = {
    token,
    role,
    user,
    loading,
    isAuthenticated: !!token,
    login,
    logout,
    updateUser,
    fetchProfile: () => fetchProfile(role),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
