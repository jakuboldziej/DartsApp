import { MonitorPlay, QrCode } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MatchDialog } from '@/components/MatchDialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { scanQr, type CameraFailure } from '@/lib/qrScanner';
import { openOnTv, tvTokenOf } from '@/lib/tvClient';

type View = 'choice' | 'scan' | 'connecting' | 'opened' | 'no-room' | 'expired' | 'failed';

const optionClass =
  'h-auto w-full justify-start gap-4 px-4 py-4 text-left text-base whitespace-normal';

const TvScanner = ({ onToken }: { onToken: (token: string) => void }) => {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const [failure, setFailure] = useState<CameraFailure | null>(null);
  const [isOtherCode, setIsOtherCode] = useState(false);

  useEffect(() => {
    if (!video.current) return;
    return scanQr(
      video.current,
      (text) => {
        const token = tvTokenOf(text);
        setIsOtherCode(!token);
        if (token) onToken(token);
        return Boolean(token);
      },
      setFailure,
    );
  }, [onToken]);

  if (failure) {
    return (
      <Alert variant='destructive'>
        <AlertTitle>{t(`tv.camera.${failure}`)}</AlertTitle>
        <AlertDescription>
          {t(`tv.cameraHints.${failure}`)} {t('tv.phoneCamera')}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <>
      <p>{t('tv.aim', { address: `${window.location.host}/tv` })}</p>
      <video
        ref={video}
        muted
        playsInline
        aria-label={t('tv.preview')}
        className='aspect-square max-h-[55dvh] w-full rounded-xl bg-secondary object-cover'
      />
      <p role='status' className='text-destructive empty:hidden'>
        {isOtherCode && t('tv.otherCode')}
      </p>
    </>
  );
};

const TvOptions = ({ code }: { code: string }) => {
  const { t } = useTranslation();
  const [view, setView] = useState<View>('choice');

  const connect = useCallback(
    (token: string) => {
      setView('connecting');
      void openOnTv(token, code).then(setView);
    },
    [code],
  );
  const scan = () => {
    setView('scan');
  };

  if (view === 'choice') {
    return (
      <div className='flex flex-col gap-3'>
        <Button variant='secondary' className={optionClass} onClick={scan}>
          <QrCode aria-hidden className='size-6' />
          <span>
            {t('tv.connect')}
            <span className='block text-sm font-normal text-muted-foreground'>
              {t('tv.connectHint')}
            </span>
          </span>
        </Button>
        <Button asChild variant='secondary' className={optionClass}>
          <Link to={`/tv/${code}`}>
            <MonitorPlay aria-hidden className='size-6' />
            <span>
              {t('tv.view')}
              <span className='block text-sm font-normal text-muted-foreground'>
                {t('tv.viewHint')}
              </span>
            </span>
          </Link>
        </Button>
      </div>
    );
  }

  if (view === 'scan') {
    return (
      <div className='flex flex-col gap-3 text-base'>
        <TvScanner onToken={connect} />
      </div>
    );
  }

  if (view === 'connecting' || view === 'opened') {
    return (
      <p role='status' className='text-base'>
        {t(view === 'opened' ? 'tv.opened' : 'tv.opening')}
      </p>
    );
  }

  return (
    <div className='flex flex-col gap-3'>
      <Alert variant='destructive'>
        <AlertTitle>{t(`tv.failures.${view}`)}</AlertTitle>
        <AlertDescription>{t(`tv.hints.${view}`)}</AlertDescription>
      </Alert>
      <Button onClick={scan}>{t('tv.scanAgain')}</Button>
    </div>
  );
};

export const TvButton = ({ code, children }: { code: string; children: ReactNode }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <MatchDialog
      title={t('room.tv')}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      trigger={children}
      className='sm:max-w-md xl:max-w-md'
    >
      <TvOptions code={code} />
    </MatchDialog>
  );
};
