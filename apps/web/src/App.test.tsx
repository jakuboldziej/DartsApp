import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from '@/App';

test('App renders the heading and locales', () => {
  const html = renderToStaticMarkup(<App />);

  expect(html).toContain('<h1>DartsApp</h1>');
  expect(html).toContain('PL / EN');
});
