import { Download, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDialog } from '@/components/MatchDialog';
import { SendLink } from '@/components/SendLink';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { createGameLink } from '@/lib/games';
import { drawResult, type SharedResult } from '@/lib/resultImage';

type ShareResultProps = { game: SharedResult; gameId?: string | undefined };

const ResultImage = ({ game }: { game: SharedResult }) => {
  const { t, i18n } = useTranslation();
  const shown = useRef(game);
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const canShare = image && 'canShare' in navigator && navigator.canShare({ files: [image.file] });

  useEffect(() => {
    let isCurrent = true;
    let url = '';
    drawResult(shown.current, i18n)
      .then((file) => {
        if (!isCurrent) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      });
    return () => {
      isCurrent = false;
      URL.revokeObjectURL(url);
    };
  }, [i18n]);

  if (hasFailed) {
    return (
      <Alert variant='destructive'>
        <AlertTitle>{t('share.imageFailed')}</AlertTitle>
      </Alert>
    );
  }
  if (!image) return <p role='status'>{t('share.drawing')}</p>;

  return (
    <>
      <img
        src={image.url}
        alt={t('share.image')}
        className='mx-auto aspect-square max-h-[45dvh] rounded-xl border border-border'
      />
      {canShare && (
        <Button
          onClick={() => {
            navigator.share({ files: [image.file] }).catch(() => undefined);
          }}
        >
          <Share2 aria-hidden />
          {t('share.sendImage')}
        </Button>
      )}
      <Button asChild variant={canShare ? 'secondary' : 'default'}>
        <a href={image.url} download={image.file.name}>
          <Download aria-hidden />
          {t('share.download')}
        </a>
      </Button>
    </>
  );
};

const ResultLink = ({ gameId }: { gameId: string }) => {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [status, setStatus] = useState<'idle' | 'creating' | 'failed'>('idle');

  const create = async () => {
    setStatus('creating');
    try {
      setLink(await createGameLink(gameId));
    } catch {
      setStatus('failed');
    }
  };

  return (
    <section className='flex flex-col gap-3 border-t border-border pt-4'>
      <p className='text-sm text-muted-foreground'>{t('share.linkHint')}</p>
      {link ? (
        <SendLink link={link} label={t('share.link')} />
      ) : (
        <Button variant='outline' disabled={status === 'creating'} onClick={() => void create()}>
          {t('share.createLink')}
        </Button>
      )}
      {status === 'failed' && (
        <Alert variant='destructive'>
          <AlertTitle>{t('share.linkFailed')}</AlertTitle>
        </Alert>
      )}
    </section>
  );
};

export const ShareResult = ({ game, gameId }: ShareResultProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <MatchDialog
      title={t('share.title')}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      className='sm:max-w-md xl:max-w-md'
      trigger={
        <Button variant='outline'>
          <Share2 aria-hidden />
          {t('share.title')}
        </Button>
      }
    >
      <div className='flex flex-col gap-3 text-base'>
        <ResultImage game={game} />
        {gameId && <ResultLink gameId={gameId} />}
      </div>
    </MatchDialog>
  );
};
