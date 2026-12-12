import { expect, test } from 'vitest';
import { detectLocale } from './detectLocale';
import en from './en.json';
import pl from './pl.json';

test.each([
  [['pl-PL', 'en'], 'pl'],
  [['en-US', 'pl'], 'en'],
  [['de-DE', 'EN-gb', 'pl'], 'en'],
  [['de'], 'pl'],
  [[], 'pl'],
])('detectLocale(%j) returns %s', (languages, expected) => {
  expect(detectLocale(languages)).toBe(expected);
});

// Plural suffixes differ between languages (pl has _few and _many), so they are ignored.
const keys = (node: object, prefix = ''): string[] =>
  Object.entries(node).flatMap(([key, value]: [string, unknown]) =>
    typeof value === 'object' && value !== null
      ? keys(value, `${prefix}${key}.`)
      : `${prefix}${key.replace(/_(zero|one|two|few|many|other)$/, '')}`,
  );

test('pl and en have the same keys', () => {
  expect(new Set(keys(en))).toEqual(new Set(keys(pl)));
});
