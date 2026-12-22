import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import type { RoomView } from '@/lib/roomClient';

export const RoomMessage = ({
  code,
  isMissing,
  isConnected,
}: { code: string } & Pick<RoomView, 'isMissing' | 'isConnected'>) => {
  const { t } = useTranslation();

  return (
    <main className='grid min-h-screen place-content-center justify-items-center p-5 text-center'>
      <p className='text-lg font-semibold'>
        {isMissing ? t('room.missing', { code }) : t(isConnected ? 'room.loading' : 'room.offline')}
      </p>
      {isMissing && (
        <Button asChild className='mt-4'>
          <Link to='/'>{t('room.backHome')}</Link>
        </Button>
      )}
    </main>
  );
};
