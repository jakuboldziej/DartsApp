import type { User } from '@dartsapp/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '@/lib/auth';

export const RequireAuth = ({ children }: { children: (user: User) => ReactNode }) => {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) return <p className='text-muted-foreground'>{t('auth.loading')}</p>;
  if (!user) return <Navigate to='/login' replace state={{ from: pathname }} />;
  return children(user);
};
