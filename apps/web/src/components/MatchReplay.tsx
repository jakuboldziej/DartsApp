import { matchSteps, playedLegs, playMatch, type Match } from '@dartsapp/shared';
import { Pause, Play, StepBack, StepForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchTitle } from '@/components/game/MatchTitle';
import { Scoreboard } from '@/components/game/Scoreboard';
import { TurnDarts } from '@/components/game/TurnDarts';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { lastLegWinner } from '@/lib/celebration';
import { sideName } from '@/lib/currentTurn';

const STEP_MS = 1200;
const speeds = [1, 2, 4].map((value) => ({ value, label: `${value}×` }));

export const MatchReplay = ({ match }: { match: Match }) => {
  const { t } = useTranslation();
  const steps = useMemo(() => matchSteps(match), [match]);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = steps.length - 1;
  const isRunning = isPlaying && step < last;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => {
      setStep(step + 1);
    }, STEP_MS / speed);
    return () => {
      clearTimeout(timer);
    };
  }, [isRunning, step, speed]);

  const shown = steps[step] ?? match;
  const state = playMatch(shown);
  const played = playedLegs(shown).at(-1)?.turns.at(-1);
  const legWinner = lastLegWinner(shown);

  const goTo = (chosen: number) => {
    setIsPlaying(false);
    setStep(chosen);
  };

  const result = () => {
    if (!state.next) {
      return match.sides.length === 1
        ? t('game.trainingDone')
        : t('game.wonBy', { name: sideName(match, state.places[0] ?? 0) });
    }
    return legWinner === -1 ? '' : t('game.legFor', { name: sideName(match, legWinner) });
  };

  return (
    <div className='flex flex-col gap-3'>
      <p className='text-center font-semibold'>
        <MatchTitle match={shown} state={state} />
      </p>
      <Scoreboard match={shown} state={state} />

      <div className='flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5'>
        <span className='w-20 truncate font-semibold sm:w-32'>
          {played ? sideName(match, played.side) : t('match.start')}
        </span>
        {played && 'total' in played.turn ? (
          <span className='flex h-10 flex-1 items-center text-muted-foreground'>
            {t('match.total')}
          </span>
        ) : (
          <TurnDarts darts={played && 'darts' in played.turn ? played.turn.darts : []} />
        )}
        <span className='w-16 text-right font-display text-2xl font-bold'>
          {played?.result === 'bust' ? 'BUST' : (played?.points ?? 0)}
        </span>
      </div>

      <p role='status' className='min-h-6 text-center font-semibold text-primary'>
        {result()}
      </p>

      <Slider
        aria-label={t('match.position')}
        className='mx-2 w-auto py-3'
        max={last}
        value={[step]}
        onValueChange={([chosen = 0]) => {
          goTo(chosen);
        }}
      />
      <div className='flex flex-wrap items-center justify-center gap-3'>
        <div className='flex gap-2'>
          <Button
            variant='outline'
            size='icon'
            className='size-12'
            aria-label={t('match.stepBack')}
            disabled={step === 0}
            onClick={() => {
              goTo(step - 1);
            }}
          >
            <StepBack aria-hidden />
          </Button>
          <Button
            size='icon'
            className='size-12'
            aria-label={t(isRunning ? 'match.pause' : 'match.play')}
            onClick={() => {
              setIsPlaying(!isRunning);
              if (step === last) setStep(0);
            }}
          >
            {isRunning ? <Pause aria-hidden /> : <Play aria-hidden />}
          </Button>
          <Button
            variant='outline'
            size='icon'
            className='size-12'
            aria-label={t('match.stepForward')}
            disabled={step === last}
            onClick={() => {
              goTo(step + 1);
            }}
          >
            <StepForward aria-hidden />
          </Button>
        </div>
        <div className='w-44'>
          <SegmentedControl
            label={t('match.speed')}
            options={speeds}
            value={speed}
            onChange={setSpeed}
          />
        </div>
      </div>
    </div>
  );
};
