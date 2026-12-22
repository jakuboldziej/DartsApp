import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

export const RoomMessage = ({ code, isMissing }: { code: string; isMissing: boolean }) => {
  const { t } = useTranslation();

  return (
    <main className='grid min-h-dvh place-content-center justify-items-center gap-4 p-5 text-center'>
      <p className='text-lg font-semibold'>
        {isMissing ? t('room.missing', { code }) : t('room.loading')}
      </p>
      {isMissing && (
        <Button asChild>
          <Link to='/'>{t('room.backHome')}</Link>
        </Button>
      )}
    </main>
  );
};
