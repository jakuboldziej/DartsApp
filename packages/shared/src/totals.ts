const numbers = Array.from({ length: 20 }, (_, index) => index + 1);
const doubles = [...numbers.map((n) => n * 2), 50];
const fields = [...new Set([0, 25, ...numbers, ...doubles, ...numbers.map((n) => n * 3)])];

const addDart = (sums: number[]) => [
  ...new Set(sums.flatMap((sum) => fields.map((points) => sum + points))),
];

const sumsByDartCount = (firstDart: number[]) => {
  const two = addDart(firstDart);
  return [firstDart, two, addDart(two)].map((sums) => new Set(sums));
};

const anyTotals = sumsByDartCount(fields);
const totalsWithDouble = sumsByDartCount(doubles);

export const isPossibleTotal = (total: number, dartCount: number) =>
  anyTotals[dartCount - 1]?.has(total) ?? false;

export const isPossibleTotalWithDouble = (total: number, dartCount: number) =>
  totalsWithDouble[dartCount - 1]?.has(total) ?? false;
