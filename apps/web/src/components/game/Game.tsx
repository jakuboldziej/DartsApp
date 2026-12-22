import {
  addDart,
  addTotal,
  DARTS_PER_TURN,
  playMatch,
  suggestCheckout,
  undoMove,
  type Match,
} from '@dartsapp/shared';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { DartKeypad } from '@/components/game/DartKeypad';
import { Scoreboard } from '@/components/game/Scoreboard';
import { TotalKeypad } from '@/components/game/TotalKeypad';
import { UndoKey } from '@/components/game/UndoKey';
import { SegmentedControl } from '@/components/SegmentedControl';
import { dartLabel } from '@/lib/dartLabel';

type GameProps = { match: Match; onChange: (match: Match) => void };

const sideName = ({ sides }: Match, side: number) =>
  sides[side]?.players.map(({ name }) => name).join(' / ') ?? '';

const lastLegWinner = (match: Match) => {
  const before = playMatch(undoMove(match));
  const after = playMatch(match);
  return match.sides.findIndex(
    (_, side) =>
      (after.setsWon[side] ?? 0) > (before.setsWon[side] ?? 0) ||
      (after.legsWon[side] ?? 0) > (before.legsWon[side] ?? 0),
  );
};

export const Game = ({ match, onChange }: GameProps) => {
  const { t } = useTranslation();
  const [chosenMode, setMode] = useState<'darts' | 'total'>('darts');
  const { settings, sides, sets } = match;
  const state = playMatch(match);
  const { next, isTurnOpen, places } = state;

  const lastTurn = sets.at(-1)?.legs.at(-1)?.turns.at(-1);
  const darts = isTurnOpen && lastTurn && 'darts' in lastTurn ? lastTurn.darts : [];
  const mode = isTurnOpen ? 'darts' : chosenMode;
  const side = sides.findIndex(({ players }) => players.some(({ id }) => id === next?.playerId));
  const player = sides[side]?.players.find(({ id }) => id === next?.playerId);
  const remaining = state.remaining[side] ?? 0;
  const checkout = suggestCheckout(remaining, settings.out, DARTS_PER_TURN - darts.length);
  const winner = lastLegWinner(match);

  const undo = () => {
    onChange(undoMove(match));
  };

  return (
    <div className='mx-auto flex min-h-dvh max-w-7xl flex-col'>
      <header className='flex h-14 shrink-0 items-center border-b border-line px-1.5'>
        <Link to='/' aria-label={t('game.exit')} className='grid size-11 place-items-center'>
          <X aria-hidden className='size-5' />
        </Link>
        <h1 className='flex-1 pr-11 text-center font-display font-semibold'>
          {settings.startScore}
          {next && settings.setsToWin > 1 && ` · ${t('game.set')} ${next.set + 1}`}
          {next && ` · ${t('game.leg')} ${next.leg + 1}`}
        </h1>
      </header>

      <main className='flex flex-1 flex-col gap-3 px-3.5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex-row lg:items-start lg:gap-6 lg:p-6'>
        <div className='flex min-w-0 flex-col gap-3 lg:flex-1 lg:gap-4'>
          <Scoreboard match={match} state={state} />

          {next && (
            <section className='flex flex-col gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 lg:p-5'>
              {mode === 'darts' && (
                <div className='flex items-center gap-2 font-display font-bold'>
                  {Array.from({ length: DARTS_PER_TURN }, (_, index) => {
                    const dart = darts[index];
                    return (
                      <span
                        key={index}
                        className={`grid h-10 flex-1 place-items-center rounded-lg text-lg lg:h-14 lg:text-2xl ${dart ? 'bg-raised' : 'border border-dashed border-line text-muted'}`}
                      >
                        {dart ? dartLabel(dart) : '–'}
                      </span>
                    );
                  })}
                  <span className='w-16 text-right text-2xl lg:text-3xl'>
                    {darts.reduce((sum, dart) => sum + dart.segment * dart.multiplier, 0)}
                  </span>
                </div>
              )}
              <div className='flex justify-between gap-3 text-sm lg:text-base'>
                <span className='truncate text-muted'>
                  {t('game.throws')} <b className='text-ink'>{player?.name}</b>
                </span>
                {checkout && (
                  <span className='shrink-0 font-semibold text-accent'>
                    {checkout.map(dartLabel).join(' ')}
                  </span>
                )}
              </div>
            </section>
          )}

          <p role='status' className='text-center font-semibold text-accent empty:hidden'>
            {next && winner !== -1 && t('game.legFor', { name: sideName(match, winner) })}
          </p>
        </div>

        {next ? (
          <section className='mt-auto flex flex-col gap-2 lg:mt-0 lg:w-110 lg:rounded-2xl lg:border lg:border-line lg:p-4'>
            <SegmentedControl
              label={t('game.inputMode')}
              options={[
                { value: 'darts', label: t('game.everyDart') },
                { value: 'total', label: t('game.turnTotal') },
              ]}
              value={mode}
              disabled={isTurnOpen}
              onChange={setMode}
            />
            {mode === 'darts' ? (
              <DartKeypad
                canUndo={sets.length > 0}
                onUndo={undo}
                onDart={(dart) => {
                  onChange(addDart(match, dart));
                }}
              />
            ) : (
              <TotalKeypad
                remaining={remaining}
                out={settings.out}
                canUndo={sets.length > 0}
                onUndo={undo}
                onTotal={(total, dartCount) => {
                  onChange(addTotal(match, total, dartCount));
                }}
              />
            )}
          </section>
        ) : (
          <section className='flex flex-col gap-4 rounded-2xl border border-accent bg-accent/10 p-5 lg:w-110'>
            <h2 className='font-display text-2xl font-bold'>
              {t('game.wonBy', { name: sideName(match, places[0] ?? 0) })}
            </h2>
            <ol className='flex flex-col gap-1'>
              {places.map((placed, index) => (
                <li key={placed}>
                  {index + 1}. {sideName(match, placed)}
                </li>
              ))}
            </ol>
            <Button
              onClick={() => {
                onChange({ ...match, sets: [] });
              }}
            >
              {t('game.rematch')}
            </Button>
            <UndoKey onClick={undo} />
          </section>
        )}
      </main>
    </div>
  );
};
