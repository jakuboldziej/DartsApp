import { loginSchema, MIN_PASSWORD_LENGTH, registerSchema } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { AuthForm } from '@/components/AuthForm';
import { TabLinks } from '@/components/TabLinks';
import { useAuth } from '@/lib/auth';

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

      <TabLinks
        label={t('auth.mode')}
        tabs={[
          { to: '/login', label: t('auth.login') },
          { to: '/register', label: t('auth.register') },
        ]}
        state={state}
      />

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
