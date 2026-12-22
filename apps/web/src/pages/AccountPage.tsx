import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  type User,
} from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { AuthForm } from '@/components/AuthForm';
import { Card } from '@/components/Card';
import { useAuth } from '@/lib/auth';

const nothingSchema = z.object({});

export const AccountPage = ({ user }: { user: User }) => {
  const { t } = useTranslation();
  const { send } = useAuth();

  return (
    <div className='mx-auto grid max-w-xl gap-5 xl:max-w-5xl xl:grid-cols-2 xl:items-start'>
      <div className='flex flex-col gap-5'>
        <Card className='flex flex-col gap-5'>
          <div className='min-w-0'>
            <h1 className='font-display text-2xl font-semibold break-words'>{user.nick}</h1>
            <p className='break-words text-muted'>{user.email}</p>
          </div>
          {!user.isEmailVerified && (
            <div className='flex flex-col gap-3'>
              <p className='text-sm text-double'>{t('auth.notVerified')}</p>
              <AuthForm
                fields={[]}
                schema={nothingSchema}
                variant='secondary'
                submitLabel={t('auth.resend')}
                doneText={t('auth.linkSent')}
                onSend={() => send('resend-verification')}
              />
            </div>
          )}
          <AuthForm
            fields={[]}
            schema={nothingSchema}
            variant='secondary'
            submitLabel={t('auth.logOut')}
            onSend={() => send('logout')}
          />
        </Card>

        <Card className='flex flex-col gap-4'>
          <h2 className='text-lg font-semibold'>{t('auth.changePassword')}</h2>
          <AuthForm
            fields={['currentPassword', 'password']}
            schema={changePasswordSchema}
            variant='secondary'
            submitLabel={t('auth.savePassword')}
            doneText={t('auth.passwordChanged')}
            onSend={(values) => send('change-password', values)}
          />
        </Card>
      </div>
      <div className='flex flex-col gap-5'>
        <Card className='flex flex-col gap-4'>
          <h2 className='text-lg font-semibold'>{t('auth.changeEmail')}</h2>
          <AuthForm
            fields={['email', 'currentPassword']}
            schema={changeEmailSchema}
            variant='secondary'
            submitLabel={t('auth.sendLink')}
            doneText={t('auth.changeEmailSent')}
            onSend={(values) => send('change-email', values)}
          />
        </Card>

        <Card className='border-danger'>
          <details>
            <summary className='flex min-h-11 cursor-pointer items-center text-lg font-semibold text-danger'>
              {t('auth.deleteAccount')}
            </summary>
            <p className='mb-4 text-sm text-muted'>{t('auth.deleteHint')}</p>
            <AuthForm
              fields={['currentPassword']}
              schema={deleteAccountSchema}
              variant='secondary'
              submitLabel={t('auth.deleteForever')}
              onSend={(values) => send('delete-account', values)}
            />
          </details>
        </Card>
      </div>
    </div>
  );
};
