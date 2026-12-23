import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { takeGuestGames } from '@/lib/games';
import { useLinkToken } from '@/lib/useLinkToken';

export const GuestGamesPage = () => {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const token = useLinkToken();
  const [isSending, setIsSending] = useState(false);
  const [added, setAdded] = useState<number | null>(null);
  const [failure, setFailure] = useState<'invalid-token' | 'unavailable' | null>(null);

  const take = async () => {
    setIsSending(true);
    setFailure(null);
    try {
      const result = await takeGuestGames(token);
      if (result === 'invalid-token') setFailure(result);
      else setAdded(result);
    } catch {
      setFailure('unavailable');
    }
    setIsSending(false);
  };

  if (isLoading) return <p className='text-muted-foreground'>{t('auth.loading')}</p>;

  const state = { from: `/guest-games#${token}` };

  return (
    <div className='mx-auto flex max-w-sm flex-col gap-6 text-center lg:pt-10'>
      <div>
        <h1 className='font-display text-3xl font-bold'>{t('guestGames.takeTitle')}</h1>
        <p className='mt-2 text-muted-foreground'>{t('guestGames.takeIntro')}</p>
      </div>
      {!user && (
        <>
          <p>{t('guestGames.logInHint')}</p>
          <Button asChild>
            <Link to='/register' state={state}>
              {t('auth.submitRegister')}
            </Link>
          </Button>
          <Button asChild variant='secondary'>
            <Link to='/login' state={state}>
              {t('auth.submitLogin')}
            </Link>
          </Button>
        </>
      )}
      {failure && (
        <Alert variant='destructive'>
          <AlertTitle>{t(`auth.errors.${failure}`)}</AlertTitle>
        </Alert>
      )}
      {user && added === null && (
        <Button disabled={isSending} onClick={() => void take()}>
          {t('guestGames.take', { nick: user.nick })}
        </Button>
      )}
      {added !== null && (
        <>
          <p role='status' className='font-semibold text-primary'>
            {added > 0 ? t('guestGames.taken', { games: added }) : t('guestGames.nothing')}
          </p>
          <Button asChild>
            <Link to='/stats'>{t('guestGames.openStats')}</Link>
          </Button>
        </>
      )}
    </div>
  );
};
