import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@dartsapp/shared';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { detectLocale } from './detectLocale';
import en from './en.json';
import pl from './pl.json';

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

void i18n.use(initReactI18next).init({
  resources: { pl: { translation: pl }, en: { translation: en } },
  lng: detectLocale(navigator.languages),
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: SUPPORTED_LOCALES,
  interpolation: { escapeValue: false }, // React already escapes
});
