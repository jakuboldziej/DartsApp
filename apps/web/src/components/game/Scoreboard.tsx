import { sideStats, type Match, type X01MatchState } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { DartCount } from '@/components/game/DartCount';
import { ScoreCounter } from '@/components/game/ScoreCounter';
import { useNumberFormat } from '@/lib/useNumberFormat';

type ScoreboardProps = { match: Match; state: X01MatchState };

const layouts = {
  solo: {
    grid: 'grid-cols-1',
    card: 'flex-col gap-1 px-3.5 py-3 short:px-2.5 short:py-2 lg:px-5 lg:py-4',
    score: 'text-7xl short:text-6xl lg:text-9xl',
    darts: '',
    details: 'flex',
    legs: '',
  },
  duel: {
    grid: 'grid-cols-2 gap-2.5 short:gap-1.5',
    card: 'flex-col gap-1 px-3.5 py-3 short:px-2.5 short:py-2 lg:px-5 lg:py-4',
    score: 'text-5xl short:text-4xl lg:text-8xl xl:text-9xl',
    darts: '',
    details: 'flex',
    legs: '',
  },
  few: {
    grid: 'grid-cols-2 gap-2 short:gap-1.5',
    card: 'flex-col px-3 py-2 short:px-2.5 short:py-1 lg:px-5 lg:py-4',
    score: 'text-4xl short:text-3xl lg:text-7xl',
    darts: '',
    details: 'flex',
    legs: '',
  },
  many: {
    grid: 'grid-cols-2 gap-1.5 xl:grid-cols-3',
    card: 'items-center gap-2 px-3 py-1.5 lg:flex-col lg:items-stretch lg:px-4 lg:py-3',
    score: 'text-xl lg:text-5xl',
    darts: 'hidden lg:inline',
    details: 'hidden lg:flex',
    legs: 'short:sr-only',
  },
};

const layoutFor = (sideCount: number) => {
  if (sideCount === 1) return layouts.solo;
  if (sideCount === 2) return layouts.duel;
  return sideCount <= 4 ? layouts.few : layouts.many;
};

export const Scoreboard = ({ match, state }: ScoreboardProps) => {
  const { t } = useTranslation();
  const { sides, settings } = match;
  const { remaining, legDarts, legPlaces, legsWon, setsWon, next } = state;
  const stats = sideStats(match);
  const layout = layoutFor(sides.length);
  const number = useNumberFormat(1);

  return (
    <ul className={`grid ${layout.grid}`}>
      {sides.map(({ players }, side) => {
        const isCurrent = players.some(({ id }) => id === next?.playerId);
        const place = legPlaces.indexOf(side) + 1;
        const { average = 0, lastTurn = null } = stats[side] ?? {};
        const lastPoints = lastTurn?.result === 'bust' ? 'BUST' : (lastTurn?.points ?? '–');

        return (
          <li
            key={players[0]?.id}
            aria-current={isCurrent}
            className={`flex min-w-0 rounded-xl border border-border bg-card aria-[current=true]:border-primary aria-[current=true]:bg-primary/10 ${layout.card}`}
          >
            <div className='flex min-w-0 flex-1 items-baseline justify-between gap-2'>
              <span className='truncate text-sm font-semibold lg:text-lg'>
                {players.map(({ name }) => name).join(' / ')}
              </span>
              <span className='shrink-0 text-xs text-muted-foreground lg:text-sm'>
                {settings.setsToWin > 1 && `${t('game.sets')} ${setsWon[side] ?? 0} · `}
                <span className={layout.legs}>{t('game.legs')}</span>{' '}
                <b className='text-foreground'>{legsWon[side] ?? 0}</b>
              </span>
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <span className={`font-display leading-none font-bold tabular-nums ${layout.score}`}>
                {place > 0 && sides.length > 1 ? (
                  <span className='text-primary'>{t('game.place', { place })}</span>
                ) : (
                  <ScoreCounter value={remaining[side] ?? 0} />
                )}
              </span>
              <span className={`text-xs text-muted-foreground lg:text-base ${layout.darts}`}>
                <DartCount value={legDarts[side] ?? 0} />
              </span>
            </div>
            <div
              className={`justify-between gap-2 text-xs text-muted-foreground lg:text-sm ${layout.details}`}
            >
              <span>
                {t('game.average')} {number.format(average)}
              </span>
              <span>
                {t('game.last')} {lastPoints}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
