import { expect, test } from 'vitest';
import { isLocale } from './i18n';

test('isLocale accepts only supported locales', () => {
  expect(isLocale('pl')).toBe(true);
  expect(isLocale('en')).toBe(true);
  expect(isLocale('de')).toBe(false);
  expect(isLocale(undefined)).toBe(false);
});
