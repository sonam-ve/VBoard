import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { post, get } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const saveToken = useCallback((t) => {
    setToken(t);
    if (t) localStorage.setItem('token', t);
    else localStorage.removeItem('token');
  }, []);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    get('/auth/me')
      .then(u => { setUser(u); setLoading(false); })
      .catch(() => { saveToken(null); setUser(null); setLoading(false); });
  }, [token, saveToken]);

  const login = async (email, password) => {
    const res = await post('/auth/login', { email, password });
    saveToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    saveToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
