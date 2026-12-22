import type { PlayerStats } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { useNumberFormat } from '@/lib/useNumberFormat';

export const StatsSummary = ({ stats }: { stats: PlayerStats }) => {
  const { t } = useTranslation();
  const average = useNumberFormat(1);
  const percent = useNumberFormat(0, 'percent');
  const tiles = [
    { label: t('stats.games'), value: stats.games },
    {
      label: t('stats.wins'),
      value: `${stats.wins} (${percent.format(stats.wins / stats.games)})`,
    },
    { label: t('stats.average'), value: average.format(stats.average) },
    { label: t('stats.bestTurn'), value: stats.bestTurn },
    { label: t('stats.bestCheckout'), value: stats.bestCheckout || '–' },
  ];

  return (
    <>
      <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
        {tiles.map(({ label, value }) => (
          <Card key={label} className='flex-col-reverse justify-end gap-1 px-(--card-spacing)'>
            <dt className='text-sm text-muted-foreground'>{label}</dt>
            <dd className='font-display text-2xl font-bold tabular-nums'>{value}</dd>
          </Card>
        ))}
      </dl>
      <Card>
        <CardContent className='flex flex-col gap-3'>
          <h2 className='font-semibold'>{t('stats.rivals')}</h2>
          <ul className='flex flex-col gap-2'>
            {stats.rivals.map(({ name, games, wins }, index) => (
              <li key={index} className='flex justify-between gap-3'>
                <span className='min-w-0 truncate'>{name}</span>
                <span className='shrink-0 font-display font-bold tabular-nums'>
                  {wins} : {games - wins}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
};
