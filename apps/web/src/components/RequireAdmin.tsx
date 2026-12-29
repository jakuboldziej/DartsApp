import { Navigate, Outlet } from 'react-router';
import { RequireAuth } from '@/components/RequireAuth';

export const RequireAdmin = () => (
  <RequireAuth>
    {(user) => (user.role === 'admin' ? <Outlet /> : <Navigate to='/' replace />)}
  </RequireAuth>
);
