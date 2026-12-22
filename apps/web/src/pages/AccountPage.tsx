import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useAuth } from '@/lib/auth';

export const AccountPage = () => {
  const { t } = useTranslation();
  const { user, logOut } = useAuth();
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <Card className='flex max-w-xl flex-col gap-5'>
      <div className='min-w-0'>
        <h1 className='font-display text-2xl font-semibold break-words'>{user?.nick}</h1>
        <p className='break-words text-muted'>{user?.email}</p>
      </div>
      <Button
        variant='secondary'
        onClick={() => {
          void logOut().then((hasEnded) => {
            setHasFailed(!hasEnded);
          });
        }}
      >
        {t('auth.logOut')}
      </Button>
      {hasFailed && (
        <p role='alert' className='text-sm font-semibold text-danger'>
          {t('auth.errors.unavailable')}
        </p>
      )}
    </Card>
  );
};
