import type { BusyPlayer } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';

export const BusyPlayerNotice = ({ name, code }: BusyPlayer) => {
  const { t } = useTranslation();

  return (
    <Card className='flex flex-col gap-3'>
      <p role='alert' className='font-semibold'>
        {t('room.playerBusy', { name, code })}
      </p>
      <p className='text-sm text-muted'>{t('room.playerBusyHint')}</p>
      <ButtonLink to={`/room/${code}`} variant='secondary'>
        {t('room.openGame', { code })}
      </ButtonLink>
    </Card>
  );
};
