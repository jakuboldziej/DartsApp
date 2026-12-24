import {
  isTraining,
  isWinnerOnly,
  playedLegs,
  threeDartAverage,
  type GameDetails,
} from '@dartsapp/shared';
import type { i18n } from 'i18next';
import { sideName } from '@/lib/currentTurn';

const SIZE = 1080;
const MARGIN = 80;
const TABLE_TOP = 430;
const TABLE_BOTTOM = 960;
const DISPLAY_FONT = "'Space Grotesk Variable'";
const TEXT_FONT = "'Inter Variable'";

export type SharedResult = Pick<GameDetails, 'settings' | 'sides' | 'sets'> & {
  finishedAt?: string;
};

const colorOf = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`);

export const drawResult = async (game: SharedResult, { t, language }: i18n): Promise<File> => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.canvas.width = SIZE;
  context.canvas.height = SIZE;

  const { settings, sides, finishedAt } = game;
  const legs = playedLegs(game);
  const decimal = new Intl.NumberFormat(language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const rows = sides
    .map((side, index) => ({
      ...side,
      name: sideName(game, index),
      legsWon: legs.filter(({ winner }) => winner === index).length,
    }))
    .sort((a, b) => a.place - b.place);
  const title = isTraining(game)
    ? t('game.trainingDone')
    : t('game.wonBy', { name: rows[0]?.name });

  const letters = `${title}${rows.map(({ name }) => name).join('')}`;
  await Promise.all([
    document.fonts.load(`700 60px ${DISPLAY_FONT}`, letters),
    document.fonts.load(`600 40px ${TEXT_FONT}`, letters),
  ]);

  const write = (
    text: string,
    x: number,
    y: number,
    {
      font,
      color = 'foreground',
      align = 'left',
      width = SIZE - 2 * MARGIN,
    }: { font: string; color?: string; align?: CanvasTextAlign; width?: number },
  ) => {
    context.font = font;
    context.fillStyle = colorOf(color);
    context.textAlign = align;
    context.fillText(text, x, y, width);
  };

  context.fillStyle = colorOf('background');
  context.fillRect(0, 0, SIZE, SIZE);
  write('DartsApp', MARGIN, 130, { font: `700 44px ${DISPLAY_FONT}`, color: 'primary' });
  write(
    new Date(finishedAt ?? Date.now()).toLocaleDateString(language, { dateStyle: 'long' }),
    SIZE - MARGIN,
    130,
    { font: `400 32px ${TEXT_FONT}`, color: 'muted-foreground', align: 'right', width: 500 },
  );
  write(title, MARGIN, 260, { font: `700 84px ${DISPLAY_FONT}` });
  write(
    [
      `${settings.startScore} ${settings.out} out`,
      ...(settings.doubleIn ? ['double in'] : []),
      ...(isWinnerOnly(game) ? [t('match.winnerOnly')] : []),
    ].join(' · '),
    MARGIN,
    320,
    { font: `400 34px ${TEXT_FONT}`, color: 'muted-foreground' },
  );

  const columns = [
    ...(legs.length > 0
      ? [{ label: t('share.legs'), value: ({ legsWon }: (typeof rows)[number]) => `${legsWon}` }]
      : []),
    {
      label: t('share.average'),
      value: ({ points, darts }: (typeof rows)[number]) =>
        decimal.format(threeDartAverage(points, darts)),
    },
    { label: t('share.bestTurn'), value: ({ bestTurn }: (typeof rows)[number]) => `${bestTurn}` },
    {
      label: t('share.checkout'),
      value: ({ checkout }: (typeof rows)[number]) => (checkout ? `${checkout}` : '–'),
    },
  ].map((column, index, { length }) => ({
    ...column,
    x: SIZE - MARGIN - 30 - (length - 1 - index) * 145,
  }));
  const nameEnd = (columns[0]?.x ?? SIZE) - 120;

  for (const { label, x } of columns) {
    write(label, x, TABLE_TOP - 20, {
      font: `400 28px ${TEXT_FONT}`,
      color: 'muted-foreground',
      align: 'right',
      width: 135,
    });
  }

  const rowHeight = Math.min(110, (TABLE_BOTTOM - TABLE_TOP) / rows.length);
  const hasPlaces = !isTraining(game) && !isWinnerOnly(game);
  rows.forEach((row, index) => {
    const top = TABLE_TOP + index * rowHeight;
    const baseline = top + rowHeight / 2 + 9;
    const color = row.place === 1 ? 'primary' : 'foreground';
    context.fillStyle = colorOf('card');
    context.fillRect(MARGIN, top, SIZE - 2 * MARGIN, rowHeight - 10);
    write(`${hasPlaces ? `${row.place}. ` : ''}${row.name}`, MARGIN + 30, baseline, {
      font: `600 38px ${TEXT_FONT}`,
      color,
      width: nameEnd - MARGIN - 30,
    });
    for (const { value, x } of columns) {
      write(value(row), x, baseline, {
        font: `700 40px ${DISPLAY_FONT}`,
        color,
        align: 'right',
        width: 135,
      });
    }
  });
  write(window.location.host, MARGIN, 1025, {
    font: `400 30px ${TEXT_FONT}`,
    color: 'muted-foreground',
  });

  const blob = await new Promise<Blob | null>((resolve) => {
    context.canvas.toBlob(resolve, 'image/png');
  });
  if (!blob) throw new Error('The image was not created');
  return new File([blob], 'dartsapp.png', { type: 'image/png' });
};
