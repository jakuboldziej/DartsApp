import { boardFields, canFinishOn, pointsOf } from './board';
import { DARTS_PER_TURN, type Dart, type X01Settings } from './match';

const favouriteDoubles = [20, 16, 18, 12, 10, 8, 14, 4, 6, 2];
const favouriteTriples = [20, 19, 18, 17];

const rank = (favourites: number[], segment: number) => {
  const index = favourites.indexOf(segment);
  return index === -1 ? favourites.length : index;
};

const difficulty = ({ segment, multiplier }: Dart, isLast: boolean) => {
  if (multiplier === 1) return segment === 25 ? 10 : 0;
  if (multiplier === 3) return 5 + rank(favouriteTriples, segment);
  return isLast ? rank(favouriteDoubles, segment) : 20;
};

const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

const setupsByDartCount: Dart[][][] = [
  [[]],
  boardFields.map((dart) => [dart]),
  boardFields.flatMap((first) =>
    boardFields
      .filter((second) => pointsOf(second) <= pointsOf(first))
      .map((second) => [first, second]),
  ),
];

export const suggestCheckout = (
  remaining: number,
  out: X01Settings['out'],
  dartsLeft = DARTS_PER_TURN,
): Dart[] | null => {
  const finishes = boardFields.filter((dart) => canFinishOn(dart, out));

  for (const setups of setupsByDartCount.slice(0, dartsLeft)) {
    let best: { darts: Dart[]; cost: number } | null = null;

    for (const setup of setups) {
      const left = remaining - total(setup.map(pointsOf));
      const setupCost = total(setup.map((dart) => difficulty(dart, false)));

      for (const last of finishes.filter((dart) => pointsOf(dart) === left)) {
        const cost = setupCost + difficulty(last, true);
        if (!best || cost < best.cost) best = { darts: [...setup, last], cost };
      }
    }
    if (best) return best.darts;
  }
  return null;
};
