import { addDart, addTotal, createMatch, undoMove, type Match } from '@dartsapp/shared';
import { expect, test } from 'vitest';
import { celebrationOf } from './celebration';

const settings: Match['settings'] = {
  startScore: 301,
  doubleIn: false,
  out: 'double',
  legsToWin: 2,
  setsToWin: 1,
};
const play = (...totals: number[]) =>
  totals.reduce((match, total) => addTotal(match, total), createMatch(settings, ['Ania', 'Marek']));
const treble20 = { segment: 20, multiplier: 3 } as const;

test.each([
  ['nothing yet', play(), null],
  ['an ordinary turn', play(140), null],
  ['180 as a total', play(180), 'highest-turn'],
  ['180 of the previous player', play(180, 60), null],
  ['180 that is a bust', play(180, 60, 180), null],
  ['two of three trebles', addDart(addDart(play(), treble20), treble20), null],
  [
    '180 dart by dart',
    addDart(addDart(addDart(play(), treble20), treble20), treble20),
    'highest-turn',
  ],
  ['a won leg', play(180, 60, 121), 'leg'],
  ['a won leg taken back', undoMove(play(180, 60, 121)), null],
])('%s is celebrated as %s', (_name, match, expected) => {
  expect(celebrationOf(match)).toBe(expected);
});
