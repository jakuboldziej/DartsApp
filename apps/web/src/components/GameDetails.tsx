import {
  averageOf,
  isTraining,
  isWinnerOnly,
  playedLegs,
  playMatch,
  sideDetails,
  threeDartAverage,
  type GameDetails as SavedGame,
  type PlayedLeg,
} from '@dartsapp/shared';
import { Play } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDialog } from '@/components/MatchDialog';
import { MatchReplay } from '@/components/MatchReplay';
import { ShareResult } from '@/components/ShareResult';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { sideName } from '@/lib/currentTurn';
import { dartLabel } from '@/lib/dartLabel';
import { useNumberFormat } from '@/lib/useNumberFormat';

const numberCell = 'text-right tabular-nums';
const stickyColumn = 'sticky left-0 bg-card';

const TurnTable = ({
  leg,
  names,
  startScore,
}: {
  leg: PlayedLeg;
  names: string[];
  startScore: number;
}) => {
  const { t } = useTranslation();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('match.player')}</TableHead>
          <TableHead>{t('match.throws')}</TableHead>
          <TableHead className='text-right'>{t('match.points')}</TableHead>
          <TableHead className='text-right'>{t('match.left')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow className='text-muted-foreground'>
          <TableCell colSpan={3}>{t('match.start')}</TableCell>
          <TableCell className={numberCell}>{startScore}</TableCell>
        </TableRow>
        {leg.turns.map(({ turn, side, points, remaining, result }, index) => (
          <TableRow key={index}>
            <TableCell className='max-w-28 truncate font-medium'>{names[side]}</TableCell>
            <TableCell className='text-muted-foreground'>
              {'darts' in turn ? turn.darts.map(dartLabel).join(' ') : t('match.total')}
            </TableCell>
            <TableCell
              className={`${numberCell} font-semibold ${result === 'bust' ? 'text-destructive' : ''}`}
            >
              {result === 'bust' ? 'BUST' : points}
            </TableCell>
            <TableCell
              className={`${numberCell} ${result === 'won' ? 'font-semibold text-primary' : ''}`}
            >
              {remaining}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export const MatchDetails = ({
  game,
}: {
  game: Pick<SavedGame, 'settings' | 'sides' | 'sets'>;
}) => {
  const { t } = useTranslation();
  const decimal = useNumberFormat(1);
  const percent = useNumberFormat(0, 'percent');
  const { settings, sides } = game;
  const names = sides.map((_, side) => sideName(game, side));
  const legs = playedLegs(game);
  const details = sideDetails(game);
  const { setsWon } = playMatch(game);
  const hasThrows = legs.length > 0;
  const bySide = (value: (side: number) => string | number) => sides.map((_, side) => value(side));

  const rows = [
    ...(settings.setsToWin > 1 && hasThrows
      ? [{ label: t('match.setsWon'), values: bySide((side) => setsWon[side] ?? 0) }]
      : []),
    ...(hasThrows
      ? [
          {
            label: t('match.legsWon'),
            values: bySide((side) => legs.filter(({ winner }) => winner === side).length),
          },
        ]
      : []),
    {
      label: t('stats.average'),
      values: sides.map(({ points, darts }) => decimal.format(threeDartAverage(points, darts))),
    },
    ...(hasThrows
      ? [
          {
            label: t('match.firstNine'),
            values: details.map(({ firstNineAverage }) => decimal.format(firstNineAverage)),
          },
          { label: '100+', values: details.map(({ tons }) => tons.from100) },
          { label: '140+', values: details.map(({ tons }) => tons.from140) },
          { label: '180', values: details.map(({ tons }) => tons.max) },
          {
            label: t('match.checkoutRate'),
            values: details.map(({ checkouts: { hit, tried } }) =>
              tried === 0 ? '–' : `${percent.format(hit / tried)} (${hit}/${tried})`,
            ),
          },
        ]
      : []),
    { label: t('stats.bestTurn'), values: sides.map(({ bestTurn }) => bestTurn) },
    { label: t('stats.bestCheckout'), values: sides.map(({ checkout }) => checkout || '–') },
  ];

  return (
    <div className='grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start'>
      <Card>
        <CardContent className='flex flex-col gap-3'>
          <h2 className='font-semibold'>{t('match.details')}</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className={stickyColumn}>
                  <span className='sr-only'>{t('match.details')}</span>
                </TableHead>
                {sides.map(({ place }, side) => (
                  <TableHead
                    key={side}
                    className={`max-w-32 truncate text-right ${place === 1 ? 'text-primary' : ''}`}
                  >
                    {!isTraining(game) && !isWinnerOnly(game) && `${place}. `}
                    {names[side]}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ label, values }) => (
                <TableRow key={label}>
                  <TableHead
                    scope='row'
                    className={`${stickyColumn} font-normal whitespace-normal text-muted-foreground`}
                  >
                    {label}
                  </TableHead>
                  {values.map((value, side) => (
                    <TableCell key={side} className={`${numberCell} font-semibold`}>
                      {value}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {hasThrows && <p className='text-xs text-muted-foreground'>{t('match.checkoutHint')}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardContent className='flex flex-col gap-3'>
          <h2 className='font-semibold'>{t('match.turns')}</h2>
          {!hasThrows && <p className='text-muted-foreground'>{t('match.noThrows')}</p>}
          <Accordion type='multiple' defaultValue={legs.length === 1 ? ['0'] : []}>
            {legs.map((leg, index) => (
              <AccordionItem key={index} value={String(index)}>
                <AccordionTrigger className='min-h-11 items-center'>
                  <span>
                    {settings.setsToWin > 1 && `${t('game.set')} ${leg.set + 1} · `}
                    {t('game.leg')} {leg.leg + 1}
                    {!isTraining(game) && (
                      <span className='font-normal text-muted-foreground'>
                        {' · '}
                        {t('match.legWonBy', { name: names[leg.winner] })}
                      </span>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className='mb-2 flex flex-wrap gap-x-4 text-muted-foreground'>
                    {names.map((name, side) => (
                      <li key={side}>
                        {name} {t('game.average')}{' '}
                        <b className='text-foreground'>
                          {decimal.format(
                            averageOf(leg.turns.filter((turn) => turn.side === side)),
                          )}
                        </b>
                      </li>
                    ))}
                  </ul>
                  <TurnTable leg={leg} names={names} startScore={settings.startScore} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
};

export const GameDetails = ({
  game,
  isShared = false,
}: {
  game: SavedGame;
  isShared?: boolean;
}) => {
  const { t, i18n } = useTranslation();
  const [isReplayOpen, setIsReplayOpen] = useState(false);
  const { settings, sides, sets, finishedAt } = game;
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeStyle: 'short' });

  return (
    <>
      <div>
        <h1 className='font-display text-2xl font-semibold break-words'>
          {isTraining(game)
            ? t('stats.training')
            : sides.map((_, side) => sideName(game, side)).join(' – ')}
        </h1>
        <p className='text-sm text-muted-foreground'>
          {date.format(new Date(finishedAt))} · {settings.startScore} {settings.out} out
          {settings.doubleIn && ' · double in'}
          {isWinnerOnly(game) && ` · ${t('match.winnerOnly')}`}
        </p>
      </div>

      <div className='flex flex-col gap-3 empty:hidden sm:flex-row'>
        {sets.length > 0 && (
          <MatchDialog
            title={t('match.replay')}
            isOpen={isReplayOpen}
            onOpenChange={setIsReplayOpen}
            trigger={
              <Button variant='outline'>
                <Play aria-hidden />
                {t('match.replay')}
              </Button>
            }
          >
            <MatchReplay match={game} />
          </MatchDialog>
        )}
        {!isShared && <ShareResult game={game} gameId={game.id} />}
      </div>

      <MatchDetails game={game} />
    </>
  );
};
