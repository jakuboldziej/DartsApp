import { createInstance } from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { expect, test } from 'vitest';
import { App } from '@/App';
import en from '@/i18n/en.json';
import pl from '@/i18n/pl.json';

test.each([
  ['pl', pl.app.tagline],
  ['en', en.app.tagline],
])('App renders in %s', async (lng, tagline) => {
  const i18n = createInstance();
  await i18n.init({ lng, resources: { pl: { translation: pl }, en: { translation: en } } });

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>,
  );

  expect(html).toContain(tagline);
});
