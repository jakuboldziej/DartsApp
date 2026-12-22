import {
  playMatch,
  undoMove,
  type Match,
  type MatchAction,
  type X01MatchState,
} from '@dartsapp/shared';
import { Tv, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { DartKeypad } from '@/components/game/DartKeypad';
import { MatchTitle } from '@/components/game/MatchTitle';
import { Scoreboard } from '@/components/game/Scoreboard';
import { TotalKeypad } from '@/components/game/TotalKeypad';
import { TurnDarts } from '@/components/game/TurnDarts';
import { UndoKey } from '@/components/game/UndoKey';
import { SegmentedControl } from '@/components/SegmentedControl';
import { currentTurn, sideName } from '@/lib/currentTurn';
import { dartLabel } from '@/lib/dartLabel';

type GameProps = {
  match: Match;
  onAction: (action: MatchAction) => void;
  onAbandon?: () => void;
  roomCode?: string;
  isDisabled?: boolean;
};

const lastLegWinner = (match: Match, after: X01MatchState) => {
  const before = playMatch(undoMove(match));
  return match.sides.findIndex(
    (_, side) =>
      (after.setsWon[side] ?? 0) > (before.setsWon[side] ?? 0) ||
      (after.legsWon[side] ?? 0) > (before.legsWon[side] ?? 0),
  );
};

export const Game = ({ match, onAction, onAbandon, roomCode, isDisabled = false }: GameProps) => {
  const { t } = useTranslation();
  const [chosenMode, setMode] = useState<'darts' | 'total'>('darts');
  const state = playMatch(match);
  const { next, isTurnOpen, places } = state;
  const { darts, playerName, remaining, checkout } = currentTurn(match, state);
  const mode = isTurnOpen ? 'darts' : chosenMode;
  const canUndo = match.sets.length > 0;
  const winner = lastLegWinner(match, state);

  const undo = () => {
    onAction({ type: 'undo' });
  };

  return (
    <div className='mx-auto flex min-h-dvh max-w-7xl flex-col'>
      <header className='grid h-14 shrink-0 grid-cols-[2.75rem_1fr_2.75rem] items-center border-b border-line px-1.5'>
        <Link to='/' aria-label={t('game.exit')} className='grid size-11 place-items-center'>
          <X aria-hidden className='size-5' />
        </Link>
        <div className='text-center'>
          <h1 className='font-display font-semibold'>
            <MatchTitle match={match} state={state} />
          </h1>
          {roomCode && (
            <p className='text-xs text-muted'>
              {t('room.code')} {roomCode}
            </p>
          )}
        </div>
        {roomCode && (
          <Link
            to={`/tv/${roomCode}`}
            aria-label={t('room.tv')}
            className='grid size-11 place-items-center'
          >
            <Tv aria-hidden className='size-5' />
          </Link>
        )}
      </header>

      <main className='flex flex-1 flex-col gap-3 px-3.5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex-row lg:items-start lg:gap-6 lg:p-6'>
        <div className='flex min-w-0 flex-col gap-3 lg:flex-1 lg:gap-4'>
          <Scoreboard match={match} state={state} />

          {next && (
            <section className='flex flex-col gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 lg:p-5'>
              {mode === 'darts' && (
                <div className='flex items-center gap-2'>
                  <TurnDarts darts={darts} />
                  <span className='w-16 text-right font-display text-2xl font-bold lg:text-3xl'>
                    {darts.reduce((sum, dart) => sum + dart.segment * dart.multiplier, 0)}
                  </span>
                </div>
              )}
              <div className='flex justify-between gap-3 text-sm lg:text-base'>
                <span className='truncate text-muted'>
                  {t('game.throws')} <b className='text-ink'>{playerName}</b>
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

        <fieldset disabled={isDisabled} className='mt-auto min-w-0 lg:mt-0 lg:w-110'>
          {next ? (
            <section className='flex flex-col gap-2 lg:rounded-2xl lg:border lg:border-line lg:p-4'>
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
                  canUndo={canUndo}
                  onUndo={undo}
                  onDart={(dart) => {
                    onAction({ type: 'dart', dart });
                  }}
                />
              ) : (
                <TotalKeypad
                  key={`${next.playerId}-${remaining}`}
                  remaining={remaining}
                  out={match.settings.out}
                  canUndo={canUndo}
                  onUndo={undo}
                  onTotal={(total, dartCount) => {
                    onAction({ type: 'total', total, dartCount });
                  }}
                />
              )}
            </section>
          ) : (
            <section className='flex flex-col gap-4 rounded-2xl border border-accent bg-accent/10 p-5'>
              <h2 className='font-display text-2xl font-bold'>
                {t('game.wonBy', { name: sideName(match, places[0] ?? 0) })}
              </h2>
              <ol className='flex flex-col gap-1'>
                {places.map((side, index) => (
                  <li key={side}>
                    {index + 1}. {sideName(match, side)}
                  </li>
                ))}
              </ol>
              <Button
                onClick={() => {
                  onAction({ type: 'rematch' });
                }}
              >
                {t('game.rematch')}
              </Button>
              <UndoKey onClick={undo} />
            </section>
          )}
          {next && onAbandon && (
            <details className='mt-3 text-sm'>
              <summary className='flex min-h-11 cursor-pointer items-center justify-center text-muted'>
                {t('game.abandon')}
              </summary>
              <p className='mb-3 text-center text-muted'>{t('game.abandonHint')}</p>
              <Button variant='secondary' className='w-full' onClick={onAbandon}>
                {t('game.abandonConfirm')}
              </Button>
            </details>
          )}
        </fieldset>
      </main>
    </div>
  );
};
