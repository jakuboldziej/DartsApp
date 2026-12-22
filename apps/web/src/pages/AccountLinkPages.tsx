import { forgotPasswordSchema, resetPasswordSchema } from '@dartsapp/shared';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { AuthForm } from '@/components/AuthForm';
import { useAuth } from '@/lib/auth';

const newPasswordSchema = resetPasswordSchema.pick({ password: true });

const useLinkToken = () => useState(() => window.location.hash.slice(1))[0];

const LinkPage = ({
  title,
  intro,
  next = '/login',
  children,
}: {
  title: string;
  intro: string;
  next?: string;
  children: ReactNode;
}) => {
  const { t } = useTranslation();

  return (
    <div className='mx-auto flex max-w-sm flex-col gap-6 lg:pt-10'>
      <div className='text-center'>
        <h1 className='font-display text-3xl font-bold'>{title}</h1>
        <p className='mt-2 text-muted-foreground'>{intro}</p>
      </div>
      {children}
      <Link to={next} className='inline-flex min-h-11 items-center self-center text-primary'>
        {t(next === '/login' ? 'auth.backToLogin' : 'auth.backToAccount')}
      </Link>
    </div>
  );
};

export const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const { send } = useAuth();

  return (
    <LinkPage title={t('auth.forgot')} intro={t('auth.forgotIntro')}>
      <AuthForm
        fields={['email']}
        schema={forgotPasswordSchema}
        submitLabel={t('auth.sendLink')}
        doneText={t('auth.resetSent')}
        onSend={(values) => send('forgot-password', values)}
      />
    </LinkPage>
  );
};

export const ResetPasswordPage = () => {
  const { t } = useTranslation();
  const { send } = useAuth();
  const token = useLinkToken();

  return (
    <LinkPage title={t('auth.resetTitle')} intro={t('auth.resetIntro')}>
      <AuthForm
        fields={['password']}
        schema={newPasswordSchema}
        submitLabel={t('auth.savePassword')}
        doneText={t('auth.passwordReset')}
        isOneTime
        onSend={(values) => send('reset-password', { ...values, token })}
      />
    </LinkPage>
  );
};

export const VerifyEmailPage = () => {
  const { t } = useTranslation();
  const { user, send } = useAuth();
  const token = useLinkToken();

  return (
    <LinkPage
      title={t('auth.verifyTitle')}
      intro={t('auth.verifyIntro')}
      next={user ? '/account' : '/login'}
    >
      <AuthForm
        fields={[]}
        schema={z.object({})}
        submitLabel={t('auth.confirmEmail')}
        doneText={t('auth.emailConfirmed')}
        isOneTime
        onSend={() => send('verify-email', { token })}
      />
    </LinkPage>
  );
};
