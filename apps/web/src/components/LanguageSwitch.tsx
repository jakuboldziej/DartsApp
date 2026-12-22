import { SUPPORTED_LOCALES } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';

export const LanguageSwitch = () => {
  const { t, i18n } = useTranslation();

  return (
    <div role='group' aria-label={t('language')} className='flex'>
      {SUPPORTED_LOCALES.map((locale) => (
        <button
          key={locale}
          type='button'
          aria-pressed={locale === i18n.language}
          onClick={() => void i18n.changeLanguage(locale)}
          className='min-h-11 min-w-9 text-xs font-medium text-muted uppercase hover:text-ink aria-pressed:font-semibold aria-pressed:text-ink'
        >
          {locale}
        </button>
      ))}
    </div>
  );
};
