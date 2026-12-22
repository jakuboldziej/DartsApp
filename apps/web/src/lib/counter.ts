export const COUNTER_MS = 600;

export const counterValue = (from: number, to: number, elapsed: number) => {
  const progress = Math.min(Math.max(elapsed / COUNTER_MS, 0), 1);
  return Math.round(to + (from - to) * (1 - progress) ** 3);
};
