import { loginSchema, MIN_PASSWORD_LENGTH, registerSchema } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, NavLink, useLocation } from 'react-router';
import { z } from 'zod';
import { AuthForm } from '@/components/AuthForm';
import { useAuth } from '@/lib/auth';

const tabs = [
  { to: '/login', label: 'auth.login' },
  { to: '/register', label: 'auth.register' },
] as const;

const loginFormSchema = z
  .object({ email: loginSchema.shape.email, currentPassword: loginSchema.shape.password })
  .transform(({ email, currentPassword }) => ({ email, password: currentPassword }));

const returnPath = (state: unknown) =>
  typeof state === 'object' && state && 'from' in state && typeof state.from === 'string'
    ? state.from
    : '/';

export const AuthPage = ({ mode }: { mode: 'login' | 'register' }) => {
  const { t } = useTranslation();
  const { state } = useLocation() as { state: unknown };
  const { user, send } = useAuth();
  const isRegistration = mode === 'register';

  if (user) return <Navigate to={returnPath(state)} replace />;

  return (
    <div className='mx-auto flex max-w-sm flex-col gap-6 lg:pt-10'>
      <div className='text-center'>
        <h1 className='font-display text-3xl font-bold'>
          {t(isRegistration ? 'auth.registerTitle' : 'auth.loginTitle')}
        </h1>
        <p className='mt-2 text-muted-foreground'>{t('auth.intro')}</p>
      </div>

      <nav aria-label={t('auth.mode')} className='flex rounded-xl border border-border bg-card p-1'>
        {tabs.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            replace
            state={state}
            className='flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold text-muted-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-foreground'
          >
            {t(label)}
          </NavLink>
        ))}
      </nav>

      <AuthForm
        key={mode}
        fields={isRegistration ? ['email', 'nick', 'password'] : ['email', 'currentPassword']}
        schema={isRegistration ? registerSchema : loginFormSchema}
        submitLabel={t(isRegistration ? 'auth.submitRegister' : 'auth.submitLogin')}
        passwordLabel={t('auth.registerPassword', { min: MIN_PASSWORD_LENGTH })}
        onSend={(values) => send(mode, values)}
      />

      <div className='text-center text-sm text-muted-foreground'>
        {!isRegistration && (
          <Link
            to='/forgot-password'
            className='inline-flex min-h-11 items-center font-semibold text-primary'
          >
            {t('auth.forgot')}
          </Link>
        )}
        <p>
          {t('auth.guestHint')}{' '}
          <Link to='/play' className='inline-flex min-h-11 items-center font-semibold text-primary'>
            {t('auth.guest')}
          </Link>
        </p>
      </div>
    </div>
  );
};
