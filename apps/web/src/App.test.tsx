import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { StaticRouter } from 'react-router';
import { expect, test } from 'vitest';
import { App } from '@/App';
import { AuthContext, type Auth } from '@/lib/auth';
import en from '@/i18n/en.json';
import pl from '@/i18n/pl.json';

const signedOut: Auth = {
  user: null,
  isLoading: false,
  send: () => Promise.resolve(null),
};
const ania = { id: '1', email: 'ania@example.com', nick: 'Ania', isEmailVerified: true };

const render = async (path: string, lng = 'pl', auth = signedOut) => {
  const i18n = createInstance();
  await i18n.init({ lng, resources: { pl: { translation: pl }, en: { translation: en } } });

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
