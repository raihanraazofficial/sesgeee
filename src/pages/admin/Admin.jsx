import React, { lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Loading } from '@/components/common';
import AdminLogin from './AdminLogin';

const AdminApp = lazy(() => import('./AdminApp'));

function Protected({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading text="Checking your sign-in..." />;
  return isAuthenticated ? children : <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
}

/** Everything under /admin. Sign-in code is only downloaded here. */
export default function Admin() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route path="*" element={<Protected><AdminApp /></Protected>} />
      </Routes>
    </AuthProvider>
  );
}
