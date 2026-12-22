import type { ComponentProps } from 'react';

export const Key = ({ className = '', ...props }: ComponentProps<'button'>) => (
  <button
    type='button'
    className={`flex h-[clamp(2.75rem,6.4dvh,4rem)] touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-line font-display text-xl font-semibold active:scale-97 disabled:opacity-40 motion-reduce:active:scale-100 ${className || 'bg-surface hover:bg-raised'}`}
    {...props}
  />
);
