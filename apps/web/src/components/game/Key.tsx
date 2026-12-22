import { cn } from 'cn';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';

export const Key = ({ className, ...props }: ComponentProps<typeof Button>) => (
  <Button
    type='button'
    variant='outline'
    className={cn(
      'h-[clamp(2.75rem,6.4dvh,4rem)] touch-manipulation gap-1.5 px-0 font-display text-xl font-semibold',
      className,
    )}
    {...props}
  />
);
