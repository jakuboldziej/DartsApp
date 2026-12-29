import type { LiveGame, Recalculation } from '@dartsapp/shared';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PagedList } from '@/components/admin/PagedList';
import { GameList } from '@/components/GameList';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchAllGames, fetchLiveGames, recalculateGames } from '@/lib/admin';
import { usePages } from '@/lib/usePages';

const LiveGameCard = ({ game }: { game: LiveGame }) => {
  const { i18n } = useTranslation();
  const { code, createdAt, names, settings } = game;
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <Card className='relative hover:border-primary'>
      <CardContent className='flex flex-col gap-1.5'>
        <Link
          to={`/watch/${code}`}
          className='inline-flex items-center gap-1 self-start text-sm text-muted-foreground after:absolute after:inset-0 after:rounded-2xl'
        >
          {date.format(new Date(createdAt))} · {settings.startScore} · {code}
          <ChevronRight aria-hidden className='size-4' />
        </Link>
        <p className='font-semibold break-words'>{names.join(' – ')}</p>
      </CardContent>
    </Card>
  );
};

const LiveGames = () => {
  const { t } = useTranslation();
  const pages = usePages(fetchLiveGames);

  return (
    <PagedList pages={pages} empty={t('admin.noLiveGames')}>
      {(games) => (
        <ul className='flex flex-col gap-3'>
          {games.map((game) => (
            <li key={game.code}>
              <LiveGameCard game={game} />
            </li>
          ))}
        </ul>
      )}
    </PagedList>
  );
};

const FinishedGames = () => {
  const { t } = useTranslation();
  const pages = usePages(fetchAllGames);

  return (
    <PagedList pages={pages} empty={t('admin.noGames')}>
      {(games) => <GameList games={games} basePath='/admin/games' />}
    </PagedList>
  );
};

type RecalculateProps = { onCorrected: () => void };

const Recalculate = ({ onCorrected }: RecalculateProps) => {
  const { t } = useTranslation();
  const [result, setResult] = useState<Recalculation | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const recalculate = async () => {
    setIsRunning(true);
    setHasFailed(false);
    setResult(null);
    try {
      const recalculated = await recalculateGames();
      setResult(recalculated);
      if (recalculated.corrected > 0) onCorrected();
    } catch {
      setHasFailed(true);
    }
    setIsRunning(false);
  };

  return (
    <div className='flex flex-col gap-3'>
      <p className='text-sm text-muted-foreground'>{t('admin.recalculateHint')}</p>
      <Button variant='secondary' disabled={isRunning} onClick={() => void recalculate()}>
        {t(isRunning ? 'admin.recalculating' : 'admin.recalculate')}
      </Button>
      <p role='status' className='text-sm font-semibold text-primary empty:hidden'>
        {result && t('admin.recalculated', result)}
      </p>
      {hasFailed && (
        <Alert variant='destructive'>
          <AlertTitle>{t('admin.recalculateFailed')}</AlertTitle>
        </Alert>
      )}
    </div>
  );
};

export const AllGames = () => {
  const { t } = useTranslation();
  const [refreshes, setRefreshes] = useState(0);
  const [corrections, setCorrections] = useState(0);

  return (
    <div className='grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start'>
      <section className='flex min-w-0 flex-col gap-3'>
        <div className='flex min-h-12 items-center justify-between gap-3'>
          <h2 className='text-lg font-semibold'>{t('admin.liveGames')}</h2>
          <Button
            variant='ghost'
            onClick={() => {
              setRefreshes(refreshes + 1);
            }}
          >
            {t('admin.refresh')}
          </Button>
        </div>
        <LiveGames key={refreshes} />
      </section>
      <section className='flex min-w-0 flex-col gap-3'>
        <h2 className='flex min-h-12 items-center text-lg font-semibold'>
          {t('admin.finishedGames')}
        </h2>
        <Recalculate
          onCorrected={() => {
            setCorrections(corrections + 1);
          }}
        />
        <FinishedGames key={corrections} />
      </section>
    </div>
  );
};
