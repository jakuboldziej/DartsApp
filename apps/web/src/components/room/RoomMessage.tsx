import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';

export const RoomMessage = ({ code, isMissing }: { code: string; isMissing: boolean }) => {
  const { t } = useTranslation();

  return (
    <main className='grid min-h-dvh place-content-center justify-items-center gap-4 p-5 text-center'>
      <p className='text-lg font-semibold'>
        {isMissing ? t('room.missing', { code }) : t('room.loading')}
      </p>
      {isMissing && <ButtonLink to='/'>{t('room.backHome')}</ButtonLink>}
    </main>
  );
};
