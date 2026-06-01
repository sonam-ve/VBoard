import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Leaves from './pages/Leaves';
import Tasks from './pages/Tasks';
import SASProducts from './pages/SASProducts';
import ProductDetail from './pages/ProductDetail';
import Delayed from './pages/Delayed';
import Calls from './pages/Calls';
import Login from './pages/Login';

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-[#F0F4FF]">
      <Sidebar />
      <main className="ml-[340px] min-h-screen flex flex-col bg-[#F0F4FF]">
        {children}
      </main>
    </div>
  );
}

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center text-gray-400 text-sm">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Layout>
      <Routes>
        <Route path="/dashboard"   element={<Dashboard />} />
        <Route path="/members"     element={<Members />} />
        <Route path="/leaves"      element={<Leaves />} />
        <Route path="/tasks"       element={<Tasks />} />
        <Route path="/sas"         element={<SASProducts />} />
        <Route path="/product/:pid" element={<ProductDetail />} />
        <Route path="/delayed"     element={<Delayed />} />
        <Route path="/calls"       element={<Calls />} />
        <Route path="*"            element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

function AuthGate({ children }) {
  const location = useLocation();
  const token = localStorage.getItem('token');
  if (!token && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthGate>
      <AuthProvider>
        <AppProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </AuthGate>
  );
}
