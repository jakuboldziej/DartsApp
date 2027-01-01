import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { StaticRouter } from 'react-router';
import { expect, test } from 'vitest';
import { App } from '@/App';
import { AuthContext, type Auth } from '@/lib/auth';
import { GameList } from '@/components/GameList';
import { StatsSummary } from '@/components/StatsSummary';
import en from '@/i18n/en.json';
import pl from '@/i18n/pl.json';

const signedOut: Auth = {
  user: null,
  isLoading: false,
  send: () => Promise.resolve(null),
};
const ania = { id: '1', email: 'ania@example.com', nick: 'Ania', isEmailVerified: true };

const render = async (path: string, lng = 'pl', auth = signedOut, page = <App />) => {
  const i18n = createInstance();
  await i18n.init({ lng, resources: { pl: { translation: pl }, en: { translation: en } } });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <StaticRouter location={path}>
        <AuthContext value={auth}>{page}</AuthContext>
      </StaticRouter>
    </I18nextProvider>,
  );
};

test.each([
  ['pl', pl.home.title],
  ['en', en.home.title],
])('home page renders in %s', async (lng, title) => {
  expect(await render('/', lng)).toContain(title);
});

test.each([
  ['/', '/'],
  ['/play', '/play'],
])('%s marks only its own link as current', async (path, href) => {
  const current = (await render(path)).match(/<a[^>]*aria-current="page"[^>]*>/g);

  expect(current).toHaveLength(1);
  expect(current?.[0]).toContain(`href="${href}"`);
});

test('the account page shows its owner and nothing to others', async () => {
  expect(await render('/account', 'pl', { ...signedOut, user: ania })).toContain(ania.email);
  expect(await render('/account')).not.toContain(pl.auth.logOut);
  expect(await render('/account', 'pl', { ...signedOut, isLoading: true })).toContain(
    pl.auth.loading,
  );
});

test.each([
  ['/login', false],
  ['/register', true],
])('%s asks for a nick: %s', async (path, asksForNick) => {
  const page = await render(path);

  expect(page).toContain(pl.auth.fields.email);
  expect(page.includes(`>${pl.auth.fields.nick}<`)).toBe(asksForNick);
});

test.each([
  [true, false],
  [false, true],
])(
  'with a verified email: %s, the account asks to confirm it: %s',
  async (isEmailVerified, asks) => {
    const page = await render('/account', 'pl', {
      ...signedOut,
      user: { ...ania, isEmailVerified },
    });

    expect(page.includes(pl.auth.notVerified)).toBe(asks);
  },
);

test('the admin panel opens only for an admin', async () => {
  const admin = { ...ania, role: 'admin' as const };

  expect(await render('/admin', 'pl', { ...signedOut, user: admin })).toContain(pl.admin.title);
  expect(await render('/', 'pl', { ...signedOut, user: admin })).toContain('href="/admin"');
  expect(await render('/admin', 'pl', { ...signedOut, user: ania })).not.toContain(pl.admin.title);
  expect(await render('/', 'pl', { ...signedOut, user: ania })).not.toContain('href="/admin"');
});

test('a link with guest games asks to log in or shows the account that takes them', async () => {
  const signedIn = await render('/guest-games', 'pl', { ...signedOut, user: ania });

  expect(signedIn).toContain(pl.guestGames.take.replace('{{nick}}', ania.nick));
  expect(await render('/guest-games')).toContain(pl.auth.submitRegister);
});

test('stats are shown only to a player who logged in', async () => {
  expect(await render('/stats', 'pl', { ...signedOut, user: ania })).toContain(pl.stats.loading);
  expect(await render('/stats')).not.toContain(pl.stats.title);
});

test('the summary and history show results from the point of view of the player', async () => {
  const side = { points: 501, darts: 30, bestTurn: 140, checkout: 40 };
  const page = await render(
    '/stats',
    'pl',
    signedOut,
    <>
      <StatsSummary
        stats={{
          games: 4,
          wins: 3,
          average: 50.14,
          bestTurn: 140,
          bestCheckout: 0,
          firstNineAverage: 58.3,
          tons: { from100: 12, from140: 3, max: 1 },
          checkouts: { hit: 1, tried: 4 },
          trend: [],
          rivals: [{ name: 'Bartek', isGuest: true, games: 4, wins: 3, losses: 1 }],
          training: {
            games: 7,
            average: 61.24,
            bestTurn: 180,
            bestCheckout: 0,
            firstNineAverage: 0,
            tons: { from100: 0, from140: 0, max: 0 },
            checkouts: { hit: 0, tried: 0 },
            trend: [],
          },
        }}
      />
      <GameList
        userId={ania.id}
        games={[
          {
            id: 'g',
            finishedAt: '2026-12-22T12:00:00.000Z',
            settings: {
              startScore: 501,
              doubleIn: true,
              out: 'straight',
              legsToWin: 1,
              setsToWin: 1,
            },
            sides: [
              { ...side, place: 2, checkout: 0, players: [{ id: '0', name: 'Ania', userId: '1' }] },
              { ...side, place: 1, players: [{ id: '1', name: 'Bartek' }] },
            ],
          },
        ]}
      />
    </>,
  );

  expect(page).toContain('3 (75%)');
  expect(page).toContain('58,3');
  expect(page).toContain('>25%<');
  expect(page).toContain('12 / 3 / 1');
  expect(page).toContain('3 : 1');
  expect(page).toContain(pl.guestGames.give);
  expect(page).toContain('50,1');
  expect(page).toContain('61,2');
  expect(page).toContain('501 DI SO');
  expect(page).toContain(pl.stats.lost);
  expect(page.indexOf('1. Bartek')).toBeLessThan(page.indexOf('2. Ania'));
});
