import { addTotal, createMatch, type Match } from '@dartsapp/shared';
import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { StaticRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '@/App';
import pl from '@/i18n/pl.json';
import { AuthContext, type Auth } from '@/lib/auth';
import { saveSetup } from '@/lib/gameSetup';
import { isInProgress, loadMatch, saveMatch } from '@/lib/localMatch';

const stored = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
});

afterEach(() => {
  stored.clear();
});

const settings: Match['settings'] = {
  startScore: 301,
  doubleIn: false,
  out: 'double',
  legsToWin: 1,
  setsToWin: 1,
};
const newMatch = () => createMatch(settings, ['Ania', 'Marek']);
const play = (match: Match, ...totals: number[]) =>
  totals.reduce((state, total) => addTotal(state, total), match);

const signedOut: Auth = { user: null, isLoading: false, send: () => Promise.resolve(null) };

const render = async (path: string, auth: Auth = signedOut) => {
  const i18n = createInstance();
  await i18n.init({
    lng: 'pl',
    resources: { pl: { translation: pl } },
    interpolation: { escapeValue: false },
  });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <StaticRouter location={path}>
        <AuthContext value={auth}>
          <App />
        </AuthContext>
      </StaticRouter>
    </I18nextProvider>,
  );
};

test('a saved match is loaded back', () => {
  const match = play(newMatch(), 60);
  saveMatch(match);

  expect(loadMatch()).toEqual(match);
  expect(isInProgress(match)).toBe(true);
});

test.each([
  ['nothing', undefined],
  ['broken JSON', '{'],
  ['an invalid match', '{"sides":[]}'],
  [
    'turns out of order',
    JSON.stringify({
      ...newMatch(),
      sets: [{ legs: [{ turns: [{ playerId: '1', total: 60, dartCount: 3 }] }] }],
    }),
  ],
])('%s in storage is not a match', (_name, value) => {
  if (value !== undefined) stored.set('dartsapp.match', value);

  expect(loadMatch()).toBeNull();
});

test('the game shows scores, the current player and a checkout', async () => {
  saveMatch(play(newMatch(), 131, 60));
  const html = await render('/game');

  expect(html).toContain('T20 T20 BULL');
  expect(html).not.toContain(pl.match.menu);
  expect(html).toContain('>241<');
  expect(html).toMatch(/aria-current="true"[^>]*>.*?Ania/);
});

test('a finished game shows the winner and a rematch', async () => {
  saveMatch(play(newMatch(), 180, 0, 121));
  const html = await render('/game');

  expect(html).toContain('Wygrywa Ania');
  expect(html).toContain(pl.game.rematch);
  expect(html).toContain(pl.match.menu);
});

test('a new game remembers the last players and rules', async () => {
  saveSetup({ settings, names: ['Ania', 'Marek'], isRandomOrder: true });
  const html = await render('/play');

  expect(html).toContain('Marek');
  expect(html).toMatch(/aria-checked="true"[^>]*>301</);
});

test('without a remembered game the logged in player is already on the list', async () => {
  stored.set('dartsapp.setup', '{"names":[]}');
  const user = { id: '1', email: 'ola@example.com', nick: 'Ola', isEmailVerified: true };

  expect(await render('/play', { ...signedOut, user })).toContain('Ola');
});
