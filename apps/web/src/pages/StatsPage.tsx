import type { Game, PlayerStats, User } from '@dartsapp/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { GameList } from '@/components/GameList';
import { StatsSummary } from '@/components/StatsSummary';
import { fetchGames, fetchStats } from '@/lib/games';

export const StatsPage = ({ user }: { user: User }) => {
  const { t } = useTranslation();
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([fetchStats(), fetchGames(0)])
      .then(([loadedStats, loadedGames]) => {
        if (!isCurrent) return;
        setStats(loadedStats);
        setGames(loadedGames);
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const loadMore = async () => {
    setIsLoading(true);
    setHasFailed(false);
    try {
      const older = await fetchGames(games.length);
      setGames([...games, ...older]);
    } catch {
      setHasFailed(true);
    }
    setIsLoading(false);
  };

  return (
    <div className='mx-auto flex max-w-xl flex-col gap-5 xl:max-w-5xl'>
      <h1 className='font-display text-2xl font-semibold'>{t('stats.title')}</h1>
      {stats && stats.games > 0 && (
        <div className='grid gap-5 xl:grid-cols-2 xl:items-start'>
          <div className='flex flex-col gap-5 xl:sticky xl:top-8'>
            <StatsSummary stats={stats} />
          </div>
          <div className='flex flex-col gap-3'>
            <h2 className='text-lg font-semibold'>{t('stats.history')}</h2>
            <GameList games={games} userId={user.id} />
            {games.length < stats.games && (
              <Button variant='secondary' disabled={isLoading} onClick={() => void loadMore()}>
                {t('stats.more')}
              </Button>
            )}
          </div>
        </div>
      )}
      {stats?.games === 0 && (
        <Card className='flex flex-col gap-4'>
          <p>{t('stats.empty', { nick: user.nick })}</p>
          <ButtonLink to='/play'>{t('home.newGame')}</ButtonLink>
        </Card>
      )}
      {isLoading && !stats && <p className='text-muted'>{t('stats.loading')}</p>}
      {hasFailed && (
        <p role='alert' className='text-sm font-semibold text-danger'>
          {t('stats.failed')}
        </p>
      )}
    </div>
  );
};
