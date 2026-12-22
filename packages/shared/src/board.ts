import type { Dart, X01Settings } from './match';

const numbers = Array.from({ length: 20 }, (_, index) => 20 - index);

export const boardFields: Dart[] = [
  ...numbers.map((segment): Dart => ({ segment, multiplier: 3 })),
  { segment: 25, multiplier: 2 },
  ...numbers.map((segment): Dart => ({ segment, multiplier: 2 })),
  { segment: 25, multiplier: 1 },
  ...numbers.map((segment): Dart => ({ segment, multiplier: 1 })),
];

export const pointsOf = ({ segment, multiplier }: Dart) => segment * multiplier;

export const canFinishOn = ({ multiplier }: Dart, out: X01Settings['out']) =>
  out === 'straight' || multiplier === 2 || (out === 'master' && multiplier === 3);
