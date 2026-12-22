import type { RoomAccess } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TextField } from '@/components/TextField';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

type ViewerPanelProps = {
  code: string;
  access: RoomAccess;
  wasDenied: boolean;
  onAsk: (name: string) => void;
};

export const ViewerPanel = ({ code, access, wasDenied, onAsk }: ViewerPanelProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [typedName, setTypedName] = useState('');
  const name = user?.nick ?? typedName.trim();

  if (access.role) {
    return (
      <Button asChild variant='secondary' className='w-full'>
        <Link to={`/room/${code}`}>{t('control.enter')}</Link>
      </Button>
    );
  }

  return (
    <section className='flex flex-col gap-3 rounded-xl border border-border bg-card p-4'>
      <h2 className='font-semibold'>{t('control.watching')}</h2>
      <p role='status' className='text-sm text-muted-foreground'>
        {access.isWaiting && t('control.waiting')}
        {!access.isWaiting && t(wasDenied ? 'control.denied' : 'control.hint')}
      </p>
      {!access.isWaiting && (
        <form
          className='flex flex-col gap-3'
          onSubmit={(event) => {
            event.preventDefault();
            if (name) onAsk(name);
          }}
        >
          {!user && (
            <TextField
              label={t('control.name')}
              value={typedName}
              maxLength={30}
              autoComplete='nickname'
              onChange={(event) => {
                setTypedName(event.target.value);
              }}
            />
          )}
          <Button type='submit' variant='secondary' disabled={!name}>
            {t('control.ask')}
          </Button>
        </form>
      )}
    </section>
  );
};
