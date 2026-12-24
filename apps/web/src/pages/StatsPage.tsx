import type { Game, PlayerStats, User } from '@dartsapp/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

  const savedGames = stats ? stats.games + stats.training.games : 0;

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
      {stats && savedGames > 0 && (
        <div className='grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start'>
          <div className='flex min-w-0 flex-col gap-5'>
            <StatsSummary stats={stats} />
          </div>
          <div className='flex flex-col gap-3'>
            <h2 className='text-lg font-semibold'>{t('stats.history')}</h2>
            <GameList games={games} userId={user.id} />
            {games.length < savedGames && (
              <Button variant='secondary' disabled={isLoading} onClick={() => void loadMore()}>
                {t('stats.more')}
              </Button>
            )}
          </div>
        </div>
      )}
      {stats && savedGames === 0 && (
        <Card>
          <CardContent className='flex flex-col gap-4'>
            <p>{t('stats.empty', { nick: user.nick })}</p>
            <Button asChild>
              <Link to='/play'>{t('home.newGame')}</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {isLoading && !stats && <p className='text-muted-foreground'>{t('stats.loading')}</p>}
      {hasFailed && (
        <Alert variant='destructive'>
          <AlertTitle>{t('stats.failed')}</AlertTitle>
        </Alert>
      )}
    </div>
  );
};
