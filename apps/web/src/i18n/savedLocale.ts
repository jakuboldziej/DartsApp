import type { Locale } from '@dartsapp/shared';
import i18n from 'i18next';

const KEY = 'dartsapp.locale';

export const loadLocale = () => {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
};

export const chooseLocale = (locale: Locale) => {
  void i18n.changeLanguage(locale);
  localStorage.setItem(KEY, locale);
};
