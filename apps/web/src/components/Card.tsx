import type { ComponentProps } from 'react';

export const Card = ({ className = '', ...props }: ComponentProps<'section'>) => (
  <section
    className={`rounded-2xl border border-line bg-surface p-5 lg:p-6 ${className}`}
    {...props}
  />
);
