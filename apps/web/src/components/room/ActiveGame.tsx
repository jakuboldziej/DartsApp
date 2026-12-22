import { isRoomOver, playMatch } from '@dartsapp/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { MatchTitle } from '@/components/game/MatchTitle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/lib/auth';
import { sideName } from '@/lib/currentTurn';
import { fetchPlayingCode } from '@/lib/roomClient';
import { loadRoomCode } from '@/lib/roomCode';
import { useRoom } from '@/lib/useRoom';

const ActiveGameCard = ({ code }: { code: string }) => {
  const { t } = useTranslation();
  const { room, isMissing } = useRoom(code);

  if (!room || isMissing || isRoomOver(room)) return null;
  const { match, isStarted, matchNumber } = room;
  const wasAbandoned = !isStarted && matchNumber > 1;
  if (wasAbandoned) return null;

  const state = playMatch(match);

  return (
    <Card size='sm' className='mx-auto mb-5 max-w-xl border-primary'>
      <CardContent className='flex items-center justify-between gap-3'>
        <section aria-label={t('room.inProgress')} className='min-w-0'>
          <h2 className='text-sm font-semibold text-primary'>
            {isStarted ? t('room.inProgress') : t('room.waiting')}
            <span className='font-normal text-muted-foreground'>
              {' · '}
              <MatchTitle match={match} state={state} />
            </span>
          </h2>
          <ul className='mt-1 flex flex-wrap gap-x-3 text-sm'>
            {match.sides.map(({ players }, side) => (
              <li key={players[0]?.id} className='max-w-full truncate'>
                {sideName(match, side)} {isStarted && <b>{state.remaining[side]}</b>}
              </li>
            ))}
          </ul>
        </section>
        <Button asChild className='shrink-0 px-4 text-sm'>
          <Link to={`/room/${code}`}>{t('game.resume')}</Link>
        </Button>
      </CardContent>
    </Card>
  );
};

export const ActiveGame = () => {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const [code, setCode] = useState('');
  const isLoggedIn = user !== null;

  useEffect(() => {
    if (isLoading) return;
    let isCurrent = true;
    const find = async () => {
      const playing = isLoggedIn ? await fetchPlayingCode() : null;
      if (isCurrent) setCode(playing ?? loadRoomCode());
    };
    const findWhenVisible = () => {
      if (document.visibilityState === 'visible') void find();
    };
    void find();
    document.addEventListener('visibilitychange', findWhenVisible);
    return () => {
      isCurrent = false;
      document.removeEventListener('visibilitychange', findWhenVisible);
    };
  }, [isLoading, isLoggedIn, pathname]);

  return code && <ActiveGameCard key={code} code={code} />;
};
