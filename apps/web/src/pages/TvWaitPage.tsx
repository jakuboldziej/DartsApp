import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { JoinQr } from '@/components/room/JoinQr';
import { waitForPhone } from '@/lib/tvClient';
import { useWakeLock } from '@/lib/useWakeLock';

export const TvWaitPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(null);

  useWakeLock();

  useEffect(
    () =>
      waitForPhone(setToken, (code) => {
        void navigate(`/tv/${code}`, { replace: true });
      }),
    [navigate],
  );

  return (
    <main className='flex h-screen flex-col items-center justify-center px-[5vw] py-[5vh] text-center'>
      <h1 className='mb-[3vmin] font-display text-[6vmin] font-bold'>{t('tv.title')}</h1>
      {token ? (
        <JoinQr path={`/tv/connect/${token}`} title={t('tv.qr')} className='size-[56vmin]' />
      ) : (
        <p role='status' className='flex h-[56vmin] items-center text-[4vmin]'>
          {t('tv.connecting')}
        </p>
      )}
      <p className='mt-[3vmin] text-[3.5vmin] text-muted-foreground'>{t('tv.scan')}</p>
      <p className='mt-[1vmin] text-[2.6vmin] text-muted-foreground'>
        {t('tv.address', { address: `${window.location.host}/tv/` })}
      </p>
    </main>
  );
};
