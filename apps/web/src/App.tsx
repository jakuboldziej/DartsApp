import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@dartsapp/shared';

export const App = () => (
  <main className='app'>
    <h1>DartsApp</h1>
    <p>
      {SUPPORTED_LOCALES.join(' / ').toUpperCase()} · {DEFAULT_LOCALE}
    </p>
  </main>
);
