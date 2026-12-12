import { useTranslation } from 'react-i18next';

export const App = () => {
  const { t } = useTranslation();

  return (
    <main className='app'>
      <h1>DartsApp</h1>
      <p>{t('app.tagline')}</p>
    </main>
  );
};
