import { SUPPORTED_LOCALES } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export const LanguageSwitch = () => {
  const { t, i18n } = useTranslation();

  return (
    <div role='group' aria-label={t('language')} className='flex'>
      {SUPPORTED_LOCALES.map((locale) => (
        <Button
          key={locale}
          variant='ghost'
          aria-pressed={locale === i18n.language}
          onClick={() => void i18n.changeLanguage(locale)}
          className='h-11 min-w-9 px-0 text-xs font-medium text-muted-foreground uppercase aria-pressed:font-semibold aria-pressed:text-foreground'
        >
          {locale}
        </Button>
      ))}
    </div>
  );
};
