import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/lib/auth';

export const RequireAuth = () => {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) return <p className='text-muted'>{t('auth.loading')}</p>;
  if (!user) return <Navigate to='/login' replace state={{ from: pathname }} />;
  return <Outlet />;
};
