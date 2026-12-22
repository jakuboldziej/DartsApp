import type { Dart } from '@dartsapp/shared';

export const dartLabel = ({ segment, multiplier }: Dart) => {
  if (segment === 25) return multiplier === 2 ? 'BULL' : '25';
  return `${['', 'D', 'T'][multiplier - 1] ?? ''}${segment}`;
};
