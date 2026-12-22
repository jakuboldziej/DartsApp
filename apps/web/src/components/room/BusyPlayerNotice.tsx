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
      <div className='mt-3 flex flex-wrap gap-2'>
        <Button asChild variant='secondary'>
          <Link to={`/room/${code}`}>{t('room.openGame', { code })}</Link>
        </Button>
        <Button asChild variant='ghost'>
          <Link to={`/watch/${code}`}>{t('watch.open')}</Link>
        </Button>
      </div>
    </Alert>
  );
};
