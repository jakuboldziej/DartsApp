import type { GameDetails as SavedGame } from '@dartsapp/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { GameDetails } from '@/components/GameDetails';
import { fetchGame } from '@/lib/games';

export const GameDetailsPage = () => {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const [game, setGame] = useState<SavedGame | null>(null);
  const [status, setStatus] = useState<'gameLoading' | 'gameMissing' | 'gameFailed'>('gameLoading');

  useEffect(() => {
    window.scrollTo(0, 0);
    let isCurrent = true;
    fetchGame(id)
      .then((loaded) => {
        if (!isCurrent) return;
        setGame(loaded);
        if (!loaded) setStatus('gameMissing');
      })
      .catch(() => {
        if (isCurrent) setStatus('gameFailed');
      });
    return () => {
      isCurrent = false;
    };
  }, [id]);

  return (
    <div className='mx-auto flex max-w-xl flex-col gap-5 xl:max-w-5xl'>
      <Link
        to='/stats'
        className='inline-flex min-h-11 items-center self-start text-sm text-muted-foreground'
      >
        ← {t('match.back')}
      </Link>
      {game ? <GameDetails game={game} /> : <p role='status'>{t(`match.${status}`)}</p>}
    </div>
  );
};
