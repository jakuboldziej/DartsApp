import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDialog } from '@/components/MatchDialog';
import { JoinQr } from '@/components/room/JoinQr';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createGuestLink } from '@/lib/games';

type GuestLinkProps = { name: string; games: number };

const LinkToSend = ({ name, games }: GuestLinkProps) => {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const canShare = 'share' in navigator;

  useEffect(() => {
    let isCurrent = true;
    createGuestLink(name)
      .then((created) => {
        if (isCurrent) setLink(created);
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [name]);

  const send = async () => {
    try {
      if (canShare) {
        await navigator.share({ url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setIsCopied(true);
      }
    } catch {
      setIsCopied(false);
    }
  };

  if (hasFailed) {
    return (
      <Alert variant='destructive'>
        <AlertTitle>{t('guestGames.failed')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className='flex flex-col gap-4 text-base'>
      <p>{t('guestGames.hint', { games })}</p>
      {link && (
        <>
          <JoinQr path={link} title={t('guestGames.qr')} className='size-52 self-center' />
          <Input
            readOnly
            aria-label={t('guestGames.link')}
            value={link}
            onFocus={(event) => {
              event.target.select();
            }}
          />
          <Button onClick={() => void send()}>
            {t(canShare ? 'guestGames.share' : isCopied ? 'guestGames.copied' : 'guestGames.copy')}
          </Button>
        </>
      )}
      <p className='text-sm text-muted-foreground'>{t('guestGames.scope')}</p>
    </div>
  );
};

export const GuestLink = ({ name, games }: GuestLinkProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <MatchDialog
      title={t('guestGames.title', { name })}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button
          variant='ghost'
          className='h-11 px-2 text-sm text-primary'
          aria-label={t('guestGames.giveTo', { name })}
        >
          {t('guestGames.give')}
        </Button>
      }
    >
      <LinkToSend name={name} games={games} />
    </MatchDialog>
  );
};
