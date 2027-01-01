import type * as React from 'react';
import { cn } from 'cn';
import { ResponsiveContainer } from 'recharts';

function ChartContainer({
  className,
  children,
  ...props
}: React.ComponentProps<'div'> &
  Pick<React.ComponentProps<typeof ResponsiveContainer>, 'children'>) {
  return (
    <div
      data-slot='chart'
      className={cn(
        'h-48 w-full text-xs [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-ring',
        className,
      )}
      {...props}
    >
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}

export { ChartContainer };
