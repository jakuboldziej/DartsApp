import { gameSides, playMatch, type Match, type MatchAction } from '@dartsapp/shared';
import { Tv, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { AlertDialogAction } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Celebration } from '@/components/game/Celebration';
import { DartKeypad } from '@/components/game/DartKeypad';
import { MatchMenu } from '@/components/game/MatchMenu';
import { MatchTitle } from '@/components/game/MatchTitle';
import { Scoreboard } from '@/components/game/Scoreboard';
import { TotalKeypad } from '@/components/game/TotalKeypad';
import { TurnDarts } from '@/components/game/TurnDarts';
import { UndoKey } from '@/components/game/UndoKey';
import { TvButton } from '@/components/room/TvButton';
import { SegmentedControl } from '@/components/SegmentedControl';
import { ShareResult } from '@/components/ShareResult';
import { lastLegWinner } from '@/lib/celebration';
import { currentTurn, sideName } from '@/lib/currentTurn';
import { dartLabel } from '@/lib/dartLabel';
import { shuffle } from '@/lib/shuffle';
import { useWakeLock } from '@/lib/useWakeLock';

type GameProps = {
  match: Match;
  onAction?: (action: MatchAction) => void;
  onAbandon?: () => void;
  viewerPanel?: ReactNode;
  roomCode?: string;
  gameId?: string | undefined;
  isDisabled?: boolean;
};

export const Game = ({
  match,
  onAction,
  onAbandon,
  viewerPanel,
  roomCode,
  gameId,
  isDisabled = false,
}: GameProps) => {
  const { t } = useTranslation();
  const [chosenMode, setMode] = useState<'darts' | 'total'>('darts');
  const state = playMatch(match);
  const { next, isTurnOpen, places } = state;
  const { darts, playerName, remaining, checkout } = currentTurn(match, state);
  const mode = isTurnOpen ? 'darts' : chosenMode;
  useWakeLock(next !== null);
  const canUndo = match.sets.length > 0;
  const winner = lastLegWinner(match);
  const isTraining = match.sides.length === 1;

  const rematchOrder = () =>
    match.isRandomOrder
      ? shuffle(match.sides.flatMap(({ players }) => players[0]?.id ?? []))
      : undefined;

  const undo = () => {
    onAction?.({ type: 'undo' });
  };

  return (
    <div className='mx-auto flex min-h-dvh max-w-7xl flex-col'>
      <Celebration match={match} />
      <header className='grid h-14 shrink-0 short:h-11 grid-cols-[2.75rem_1fr_2.75rem] items-center border-b border-border px-1.5'>
        <Button asChild variant='ghost' size='icon' className='size-11'>
          <Link to='/' aria-label={t('game.exit')}>
            <X aria-hidden className='size-5' />
          </Link>
        </Button>
        <div className='text-center'>
          <h1 className='font-display font-semibold'>
            <MatchTitle match={match} state={state} />
          </h1>
          {roomCode && (
            <p className='text-xs text-muted-foreground'>
              {t('room.code')} {roomCode} · <ConnectionStatus isConnected={!isDisabled} />
            </p>
          )}
        </div>
        {roomCode && (
          <TvButton code={roomCode}>
            <Button variant='ghost' size='icon' className='size-11' aria-label={t('room.tv')}>
              <Tv aria-hidden className='size-5' />
            </Button>
          </TvButton>
        )}
      </header>

      <main className='flex flex-1 flex-col gap-3 px-3.5 pt-3 short:flex-row short:items-start short:pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex-row lg:items-start lg:gap-6 lg:p-6'>
        <div className='flex min-w-0 flex-col gap-3 short:flex-1 short:gap-2 lg:flex-1 lg:gap-4'>
          <Scoreboard match={match} state={state} />

          {next && (
            <section className='flex flex-col gap-2 rounded-xl border border-border bg-card px-3 py-2.5 short:gap-1 short:px-2.5 short:py-1.5 lg:p-5'>
              {mode === 'darts' && (
                <div className='flex items-center gap-2'>
                  <TurnDarts darts={darts} />
                  <span className='w-16 text-right font-display text-2xl font-bold lg:text-3xl'>
                    {darts.reduce((sum, dart) => sum + dart.segment * dart.multiplier, 0)}
                  </span>
                </div>
              )}
              <div className='flex justify-between gap-3 text-sm lg:text-base'>
                <span className='truncate text-muted-foreground'>
                  {t('game.throws')} <b className='text-foreground'>{playerName}</b>
                </span>
                {checkout && (
                  <span className='shrink-0 font-semibold text-primary'>
                    {checkout.map(dartLabel).join(' ')}
                  </span>
                )}
              </div>
            </section>
          )}

          <p role='status' className='text-center font-semibold text-primary empty:hidden'>
            {next && winner !== -1 && t('game.legFor', { name: sideName(match, winner) })}
          </p>
        </div>

        <fieldset
          disabled={isDisabled}
          className='mt-auto min-w-0 short:mt-0 short:w-[56%] lg:mt-0 lg:w-110'
        >
          {next && !onAction && viewerPanel}
          {next && onAction && (
            <section className='flex flex-col gap-2 lg:rounded-2xl lg:border lg:border-border lg:p-4'>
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
          )}
          {!next && (
            <section className='flex flex-col gap-4 rounded-2xl border border-primary bg-primary/10 p-5'>
              <h2 className='font-display text-2xl font-bold'>
                {isTraining
                  ? t('game.trainingDone')
                  : t('game.wonBy', { name: sideName(match, places[0] ?? 0) })}
              </h2>
              {places.length > 1 && (
                <ol className='flex flex-col gap-1'>
                  {places.map((side, index) => (
                    <li key={side}>
                      {index + 1}. {sideName(match, side)}
                    </li>
                  ))}
                </ol>
              )}
              {onAction && (
                <>
                  <Button
                    onClick={() => {
                      onAction({ type: 'rematch', order: rematchOrder() });
                    }}
                  >
                    {t(isTraining ? 'game.trainAgain' : 'game.rematch')}
                  </Button>
                  <UndoKey onClick={undo} />
                </>
              )}
              <ShareResult game={{ ...match, sides: gameSides(match) }} gameId={gameId} />
              <MatchMenu match={match} />
            </section>
          )}
          {next && onAbandon && (
            <ConfirmDialog
              trigger={
                <Button variant='ghost' className='mt-3 w-full text-sm text-muted-foreground'>
                  {t('game.abandon')}
                </Button>
              }
              title={t('game.abandon')}
              description={t('game.abandonHint')}
            >
              <AlertDialogAction variant='destructive' disabled={isDisabled} onClick={onAbandon}>
                {t('game.abandonConfirm')}
              </AlertDialogAction>
            </ConfirmDialog>
          )}
        </fieldset>
      </main>
    </div>
  );
};
