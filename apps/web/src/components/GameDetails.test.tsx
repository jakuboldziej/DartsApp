import {
  addDart,
  addTotal,
  createMatch,
  gameSides,
  type GameDetails as SavedGame,
} from '@dartsapp/shared';
import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { expect, test } from 'vitest';
import { GameDetails } from '@/components/GameDetails';
import pl from '@/i18n/pl.json';

const settings: SavedGame['settings'] = {
  startScore: 301,
  doubleIn: false,
  out: 'double',
  legsToWin: 1,
  setsToWin: 1,
};
const beforeLast = [180, 60, 81].reduce(
  (match, total) => addTotal(match, total),
  createMatch(settings, ['Ania', 'Marek']),
);
const finished = addDart(addTotal(beforeLast, 180), { segment: 20, multiplier: 2 });
const game: SavedGame = {
  id: 'g',
  finishedAt: '2026-12-23T12:00:00.000Z',
  settings,
  sides: gameSides(finished),
  sets: finished.sets,
};

const render = async (shown: SavedGame) => {
  const i18n = createInstance();
  await i18n.init({ lng: 'pl', resources: { pl: { translation: pl } } });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <GameDetails game={shown} />
    </I18nextProvider>,
  );
};

test('a game shows stats and every turn, as darts or as a total', async () => {
  const page = await render(game);

  expect(page).toContain('Ania – Marek');
  expect(page).toContain(pl.match.replay);
  expect(page).toContain('(1/1)');
  expect(page).toMatch(/>Start<\/td><td[^>]*>301</);
  expect(page).toContain('>D20<');
  expect(page).toContain(`>${pl.match.total}<`);
});

test('a game without saved throws shows only its result', async () => {
  const page = await render({ ...game, sets: [] });

  expect(page).toContain(pl.match.noThrows);
  expect(page).not.toContain(pl.match.firstNine);
  expect(page).not.toContain(pl.match.replay);
  expect(page).toContain(pl.stats.bestTurn);
});
