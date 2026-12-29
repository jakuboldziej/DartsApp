import { isTraining, isWinnerOnly, threeDartAverage, type Game } from '@dartsapp/shared';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { useNumberFormat } from '@/lib/useNumberFormat';

const outShortcuts = { straight: 'SO', double: 'DO', master: 'MO' };

type GameListProps = { games: Game[]; userId?: string; basePath?: string };

export const GameList = ({ games, userId, basePath = '/stats' }: GameListProps) => {
  const { t, i18n } = useTranslation();
  const average = useNumberFormat(1);
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <ul className='flex flex-col gap-3'>
      {games.map((game) => {
        const { id, finishedAt, settings, sides } = game;
        const isWon = sides.some(
          ({ place, players }) => place === 1 && players.some((player) => player.userId === userId),
        );

        return (
          <li key={id}>
            <Card className='relative hover:border-primary'>
              <CardContent className='flex flex-col gap-3'>
                <div className='flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground'>
                  <Link
                    to={`${basePath}/${id}`}
                    title={`${settings.doubleIn ? 'double in, ' : ''}${settings.out} out`}
                    className='inline-flex items-center gap-1 after:absolute after:inset-0 after:rounded-2xl'
                  >
                    {date.format(new Date(finishedAt))} · {settings.startScore}
                    {settings.doubleIn && ' DI'} {outShortcuts[settings.out]}
                    <ChevronRight aria-hidden className='size-4' />
                  </Link>
                  {isTraining(game) ? (
                    <b className='text-foreground'>{t('stats.training')}</b>
                  ) : (
                    userId && (
                      <b className={isWon ? 'text-primary' : 'text-destructive'}>
                        {t(isWon ? 'stats.won' : 'stats.lost')}
                      </b>
                    )
                  )}
                </div>
                <ol className='flex flex-col gap-1.5'>
                  {sides
                    .toSorted((a, b) => a.place - b.place)
                    .map(({ place, players, points, darts, bestTurn, checkout }, index) => (
                      <li key={index} className='flex flex-wrap items-baseline gap-x-3'>
                        <span
                          className={`min-w-0 grow truncate font-semibold ${isWinnerOnly(game) && place === 1 ? 'text-primary' : ''}`}
                        >
                          {!isTraining(game) && !isWinnerOnly(game) && `${place}. `}
                          {players.map(({ name }) => name).join(' / ')}
                        </span>
                        <span className='text-sm text-muted-foreground'>
                          {t('game.average')}{' '}
                          <b className='text-foreground'>
                            {average.format(threeDartAverage(points, darts))}
                          </b>
                          {' · '}
                          {t('stats.best')} {bestTurn}
                          {checkout > 0 && ` · ${t('stats.checkout')} ${checkout}`}
                        </span>
                      </li>
                    ))}
                </ol>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
};
