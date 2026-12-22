import { DEFAULT_LOCALE, isLocale, SUPPORTED_LOCALES } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '@/components/SegmentedControl';

const options = SUPPORTED_LOCALES.map((locale) => ({
  value: locale,
  label: locale.toUpperCase(),
}));

export const LanguageSwitch = () => {
  const { t, i18n } = useTranslation();

  return (
    <SegmentedControl
      label={t('language')}
      options={options}
      value={isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE}
      onChange={(locale) => void i18n.changeLanguage(locale)}
    />
  );
};
