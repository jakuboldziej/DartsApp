import { useTranslation } from 'react-i18next';

export const PlayPage = () => {
  const { t } = useTranslation();

  return (
    <>
      <h1 className='font-display text-2xl font-semibold'>{t('play.title')}</h1>
      <p className='mt-2 text-muted'>{t('play.comingSoon')}</p>
    </>
  );
};
