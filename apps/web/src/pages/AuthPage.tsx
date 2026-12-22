import {
  loginSchema,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  registerSchema,
} from '@dartsapp/shared';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, NavLink, useLocation } from 'react-router';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { useAuth, type AuthFailure } from '@/lib/auth';

const tabs = [
  { to: '/login', label: 'auth.login' },
  { to: '/register', label: 'auth.register' },
] as const;

const returnPath = (state: unknown) =>
  typeof state === 'object' && state && 'from' in state && typeof state.from === 'string'
    ? state.from
    : '/';

export const AuthPage = ({ mode }: { mode: 'login' | 'register' }) => {
  const { t } = useTranslation();
  const { state } = useLocation() as { state: unknown };
  const { user, logIn, register } = useAuth();
  const [email, setEmail] = useState('');
  const [nick, setNick] = useState('');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<PropertyKey[]>([]);
  const [error, setError] = useState<AuthFailure | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isRegistration = mode === 'register';

  if (user) return <Navigate to={returnPath(state)} replace />;

  const send = async () => {
    const input = isRegistration
      ? registerSchema.safeParse({ email, nick, password })
      : loginSchema.safeParse({ email, password });
    setInvalid(input.success ? [] : input.error.issues.map(({ path }) => path[0] ?? ''));
    setError(null);
    if (!input.success) return;

    setIsSending(true);
    const result = await (isRegistration
      ? register({ email, nick, password })
      : logIn({ email, password }));
    setIsSending(false);
    if ('error' in result) setError(result.error);
  };

  const fieldError = (field: 'email' | 'nick' | 'password') => {
    if (error === 'email-taken' && field === 'email') return t('auth.errors.email-taken');
    if (error === 'nick-taken' && field === 'nick') return t('auth.errors.nick-taken');
    if (!invalid.includes(field)) return undefined;
    return field === 'password' && !isRegistration
      ? t('auth.invalid.passwordMissing')
      : t(`auth.invalid.${field}`, { min: MIN_PASSWORD_LENGTH });
  };

  const isFieldError = error === 'email-taken' || error === 'nick-taken';

  return (
    <div className='mx-auto flex max-w-sm flex-col gap-6 lg:pt-10'>
      <div className='text-center'>
        <h1 className='font-display text-3xl font-bold'>
          {t(isRegistration ? 'auth.registerTitle' : 'auth.loginTitle')}
        </h1>
        <p className='mt-2 text-muted'>{t('auth.intro')}</p>
      </div>

      <nav
        aria-label={t('auth.mode')}
        className='flex rounded-xl border border-line bg-surface p-1'
      >
        {tabs.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            replace
            state={state}
            onClick={() => {
              setInvalid([]);
              setError(null);
            }}
            className='flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold text-muted aria-[current=page]:bg-raised aria-[current=page]:text-ink'
          >
            {t(label)}
          </NavLink>
        ))}
      </nav>

      <form
        noValidate
        className='flex flex-col gap-4'
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault();
          void send();
        }}
      >
        <Field
          label={t('auth.email')}
          type='email'
          autoComplete='email'
          value={email}
          error={fieldError('email')}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
        {isRegistration && (
          <Field
            label={t('auth.nick')}
            autoComplete='nickname'
            maxLength={30}
            value={nick}
            error={fieldError('nick')}
            onChange={(event) => {
              setNick(event.target.value);
            }}
          />
        )}
        <Field
          label={
            isRegistration
              ? t('auth.newPassword', { min: MIN_PASSWORD_LENGTH })
              : t('auth.password')
          }
          type='password'
          autoComplete={isRegistration ? 'new-password' : 'current-password'}
          maxLength={MAX_PASSWORD_LENGTH}
          value={password}
          error={fieldError('password')}
          onChange={(event) => {
            setPassword(event.target.value);
          }}
        />
        {error && !isFieldError && (
          <p role='alert' className='text-sm font-semibold text-danger'>
            {error === 'invalid-credentials'
              ? t('auth.errors.invalid-credentials')
              : t('auth.errors.unavailable')}
          </p>
        )}
        <Button type='submit' disabled={isSending}>
          {t(isRegistration ? 'auth.submitRegister' : 'auth.submitLogin')}
        </Button>
      </form>

      <p className='text-center text-sm text-muted'>
        {t('auth.guestHint')}{' '}
        <Link to='/play' className='inline-flex min-h-11 items-center font-semibold text-accent'>
          {t('auth.guest')}
        </Link>
      </p>
    </div>
  );
};
