import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { get } from '../utils/api';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { token } = useAuth();
  const fetched = useRef(false);
  const [members,  setMembers]  = useState([]);
  const [products, setProducts] = useState([]);
  const [tasks,    setTasks]    = useState([]);
  const [calls,    setCalls]    = useState([]);
  const [leaves,   setLeaves]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [m, p, t, c, l] = await Promise.all([
        get('/members'),
        get('/products'),
        get('/tasks'),
        get('/calls'),
        get('/leaves'),
      ]);
      setMembers(m);
      setProducts(p);
      setTasks(t);
      setCalls(c);
      setLeaves(l);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Individual refresh helpers
  const refreshMembers  = useCallback(() => get('/members').then(setMembers),  []);
  const refreshProducts = useCallback(() => get('/products').then(setProducts), []);
  const refreshTasks    = useCallback(() => get('/tasks').then(setTasks),       []);
  const refreshCalls    = useCallback(() => get('/calls').then(setCalls),       []);
  const refreshLeaves   = useCallback(() => get('/leaves').then(setLeaves),     []);

  useEffect(() => {
    if (!token) return;
    fetched.current = true;
    fetchAll();
    const id = setInterval(fetchAll, 30000);
    return () => clearInterval(id);
  }, [fetchAll, token]);

  return (
    <AppContext.Provider value={{
      members, products, tasks, calls, leaves,
      loading, error,
      refreshAll: fetchAll,
      refreshMembers, refreshProducts, refreshTasks, refreshCalls, refreshLeaves,
      setTasks, setLeaves, setCalls, setProducts, setMembers,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
