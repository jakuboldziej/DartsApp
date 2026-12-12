import { DEFAULT_LOCALE, isLocale, type Locale } from '@dartsapp/shared';

export const detectLocale = (languages: readonly string[]): Locale =>
  languages.map((tag) => tag.toLowerCase().split('-')[0]).find(isLocale) ?? DEFAULT_LOCALE;
