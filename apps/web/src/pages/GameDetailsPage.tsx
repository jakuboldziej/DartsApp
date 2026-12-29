import type { GameDetails as SavedGame } from '@dartsapp/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { GameDetails } from '@/components/GameDetails';
import { fetchAnyGame, fetchGame, fetchSharedGame } from '@/lib/games';

const sources = {
  own: { load: fetchGame, back: '/stats', backLabel: 'match.back', missing: 'match.gameMissing' },
  shared: {
    load: fetchSharedGame,
    back: '/',
    backLabel: 'room.backHome',
    missing: 'share.missing',
  },
  admin: {
    load: fetchAnyGame,
    back: '/admin/games',
    backLabel: 'match.back',
    missing: 'admin.gameMissing',
  },
} as const;

export const GameDetailsPage = ({ source = 'own' }: { source?: keyof typeof sources }) => {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const { load, back, backLabel, missing } = sources[source];
  const [game, setGame] = useState<SavedGame | null>(null);
  const [status, setStatus] = useState<'gameLoading' | 'gameMissing' | 'gameFailed'>('gameLoading');

  useEffect(() => {
    window.scrollTo(0, 0);
    let isCurrent = true;
    load(id)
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
  }, [id, load]);

  return (
    <div className='mx-auto flex max-w-xl flex-col gap-5 xl:max-w-5xl'>
      <Link
        to={back}
        className='inline-flex min-h-11 items-center self-start text-sm text-muted-foreground'
      >
        ← {t(backLabel)}
      </Link>
      {game ? (
        <GameDetails game={game} canShare={source === 'own'} />
      ) : (
        <p role='status'>{t(status === 'gameMissing' ? missing : `match.${status}`)}</p>
      )}
    </div>
  );
};
