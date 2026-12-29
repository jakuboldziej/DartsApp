import type { LiveGame } from '@dartsapp/shared';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PagedList } from '@/components/admin/PagedList';
import { GameList } from '@/components/GameList';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchAllGames, fetchLiveGames } from '@/lib/admin';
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

export const AllGames = () => {
  const { t } = useTranslation();
  const [refreshes, setRefreshes] = useState(0);
  const pages = usePages(fetchAllGames);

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
        <PagedList pages={pages} empty={t('admin.noGames')}>
          {(games) => <GameList games={games} basePath='/admin/games' />}
        </PagedList>
      </section>
    </div>
  );
};
