import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDialog } from '@/components/MatchDialog';
import { JoinQr } from '@/components/room/JoinQr';
import { SendLink } from '@/components/SendLink';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { createGuestLink } from '@/lib/games';

type GuestLinkProps = { name: string; games: number };

const LinkToSend = ({ name, games }: GuestLinkProps) => {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [hasFailed, setHasFailed] = useState(false);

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
          <SendLink link={link} label={t('guestGames.link')} />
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
