import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { StaticRouter } from 'react-router';
import { expect, test } from 'vitest';
import { App } from '@/App';
import en from '@/i18n/en.json';
import pl from '@/i18n/pl.json';

const render = async (path: string, lng = 'pl') => {
  const i18n = createInstance();
  await i18n.init({ lng, resources: { pl: { translation: pl }, en: { translation: en } } });

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <StaticRouter location={path}>
        <App />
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
