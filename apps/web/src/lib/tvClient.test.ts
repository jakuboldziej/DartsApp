import { expect, test } from 'vitest';
import { tvTokenOf } from '@/lib/tvClient';

test.each([
  ['https://darts.example/tv/connect/aB3_-x', 'aB3_-x'],
  ['https://darts.example/room/ABCDEF', null],
  ['https://darts.example/tv/connect/a/../../x', null],
  ['WIFI:S:dom;;', null],
])('reads the TV token from %s', (text, token) => {
  expect(tvTokenOf(text)).toBe(token);
});
