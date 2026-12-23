import type { PlayerStats } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { GuestLink } from '@/components/GuestLink';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useNumberFormat } from '@/lib/useNumberFormat';

type Tile = { label: string; value: string | number };

const Tiles = ({ tiles }: { tiles: Tile[] }) => (
  <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
    {tiles.map(({ label, value }) => (
      <Card key={label} className='flex-col-reverse justify-end gap-1 px-(--card-spacing)'>
        <dt className='text-sm text-muted-foreground'>{label}</dt>
        <dd className='font-display text-2xl font-bold tabular-nums'>{value}</dd>
      </Card>
    ))}
  </dl>
);

export const StatsSummary = ({ stats }: { stats: PlayerStats }) => {
  const { t } = useTranslation();
  const average = useNumberFormat(1);
  const percent = useNumberFormat(0, 'percent');
  const { training } = stats;
  const bestsOf = (played: PlayerStats | PlayerStats['training']): Tile[] => [
    { label: t('stats.average'), value: average.format(played.average) },
    { label: t('stats.bestTurn'), value: played.bestTurn },
    { label: t('stats.bestCheckout'), value: played.bestCheckout || '–' },
  ];

  return (
    <>
      {stats.games > 0 && (
        <>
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
          <Card>
            <CardContent className='flex flex-col gap-3'>
              <h2 className='font-semibold'>{t('stats.rivals')}</h2>
              <ul className='flex flex-col gap-2'>
                {stats.rivals.map(({ name, isGuest, games, wins, losses }, index) => (
                  <li key={index} className='flex items-center gap-3'>
                    <span className='min-w-0 truncate'>{name}</span>
                    {isGuest && (
                      <>
                        <Badge variant='secondary'>{t('room.guest')}</Badge>
                        <GuestLink name={name} games={games} />
                      </>
                    )}
                    <span className='ml-auto shrink-0 font-display font-bold tabular-nums'>
                      {wins} : {losses}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
      {training.games > 0 && (
        <section className='flex flex-col gap-3'>
          <h2 className='text-lg font-semibold'>{t('stats.training')}</h2>
          <Tiles
            tiles={[{ label: t('stats.trainings'), value: training.games }, ...bestsOf(training)]}
          />
        </section>
      )}
    </>
  );
};
