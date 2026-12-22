import { boardFields, canFinishOn, pointsOf } from './board';
import type { X01Settings } from './match';

const anyDart = [0, ...boardFields.map(pointsOf)];

const addDart = (sums: number[]) => [
  ...new Set(sums.flatMap((sum) => anyDart.map((points) => sum + points))),
];

const sumsByDartCount = (firstDart: number[]) => {
  const two = addDart(firstDart);
  return [firstDart, two, addDart(two)].map((sums) => new Set(sums));
};

const finishingOn = (out: X01Settings['out']) =>
  sumsByDartCount(boardFields.filter((dart) => canFinishOn(dart, out)).map(pointsOf));

const possibleTotals = {
  any: sumsByDartCount(anyDart),
  straight: finishingOn('straight'),
  double: finishingOn('double'),
  master: finishingOn('master'),
};

export const isPossibleTotal = (
  total: number,
  dartCount: number,
  lastDart: keyof typeof possibleTotals = 'any',
) => possibleTotals[lastDart][dartCount - 1]?.has(total) ?? false;
