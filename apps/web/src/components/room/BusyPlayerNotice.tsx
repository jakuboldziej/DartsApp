import type { BusyPlayer } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export const BusyPlayerNotice = ({ name, code }: BusyPlayer) => {
  const { t } = useTranslation();

  return (
    <Alert>
      <AlertTitle className='text-base'>{t('room.playerBusy', { name, code })}</AlertTitle>
      <AlertDescription>{t('room.playerBusyHint')}</AlertDescription>
      <Button asChild variant='secondary' className='mt-3'>
        <Link to={`/room/${code}`}>{t('room.openGame', { code })}</Link>
      </Button>
    </Alert>
  );
};
