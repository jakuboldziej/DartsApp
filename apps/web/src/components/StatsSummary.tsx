import type { PlayerStats } from '@dartsapp/shared';
import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { RivalList } from '@/components/RivalList';
import { Card, CardContent } from '@/components/ui/card';
import { useNumberFormat } from '@/lib/useNumberFormat';

const AverageTrend = lazy(() => import('@/components/AverageTrend'));

type Tile = { label: string; value: string | number };

const Tiles = ({ tiles }: { tiles: Tile[] }) => (
  <dl className='flex flex-wrap gap-3'>
    {tiles.map(({ label, value }) => (
      <Card
        key={label}
        className='grow basis-2/5 flex-col-reverse justify-end gap-1 px-(--card-spacing) sm:basis-[30%]'
      >
        <dt className='text-sm text-muted-foreground'>{label}</dt>
        <dd className='font-display text-2xl font-bold tabular-nums'>{value}</dd>
      </Card>
    ))}
  </dl>
);

const Trend = ({ trend }: Pick<PlayerStats, 'trend'>) => {
  const { t } = useTranslation();
  if (trend.length < 2) return null;

  return (
    <Card>
      <CardContent className='flex flex-col gap-3'>
        <h2 className='font-semibold'>{t('stats.trend', { games: trend.length })}</h2>
        <Suspense fallback={<div className='h-48' />}>
          <AverageTrend trend={trend} />
        </Suspense>
      </CardContent>
    </Card>
  );
};

export const StatsSummary = ({ stats }: { stats: PlayerStats }) => {
  const { t } = useTranslation();
  const average = useNumberFormat(1);
  const percent = useNumberFormat(0, 'percent');
  const { training } = stats;
  const bestsOf = (played: PlayerStats | PlayerStats['training']): Tile[] => [
    { label: t('stats.average'), value: average.format(played.average) },
    {
      label: t('match.firstNine'),
      value: played.firstNineAverage ? average.format(played.firstNineAverage) : '–',
    },
    { label: t('stats.bestTurn'), value: played.bestTurn },
    { label: t('stats.bestCheckout'), value: played.bestCheckout || '–' },
    {
      label: t('match.checkoutRate'),
      value: played.checkouts.tried
        ? percent.format(played.checkouts.hit / played.checkouts.tried)
        : '–',
    },
    {
      label: t('stats.tons'),
      value: `${played.tons.from100} / ${played.tons.from140} / ${played.tons.max}`,
    },
  ];

  return (
    <>
      {stats.games > 0 && (
        <Tiles
          tiles={[
            { label: t('stats.games'), value: stats.games },
            {
              label: t('stats.wins'),
              value: `${stats.wins} (${percent.format(stats.wins / stats.games)})`,
            },
            ...bestsOf(stats),
          ]}
        />
      )}
      <Trend trend={stats.trend} />
      {training.games > 0 && (
        <section className='flex flex-col gap-3'>
          <h2 className='text-lg font-semibold'>{t('stats.training')}</h2>
          <Tiles
            tiles={[{ label: t('stats.trainings'), value: training.games }, ...bestsOf(training)]}
          />
          <Trend trend={training.trend} />
        </section>
      )}
      {stats.rivals.length > 0 && <RivalList rivals={stats.rivals} />}
    </>
  );
};
