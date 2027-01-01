import type { PlayerStats } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer } from '@/components/ui/chart';
import { useNumberFormat } from '@/lib/useNumberFormat';

export default function AverageTrend({ trend }: Pick<PlayerStats, 'trend'>) {
  const { i18n } = useTranslation();
  const average = useNumberFormat(1);
  const axis = useNumberFormat(0);
  const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'numeric' });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <ChartContainer>
      <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke='var(--color-border)' />
        <XAxis
          dataKey='finishedAt'
          tickFormatter={(finishedAt: string) => day.format(new Date(finishedAt))}
          tick={{ fill: 'var(--color-muted-foreground)' }}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
        />
        <YAxis
          width={32}
          domain={['auto', 'auto']}
          allowDecimals={false}
          tickFormatter={(value: number) => axis.format(value)}
          tick={{ fill: 'var(--color-muted-foreground)' }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ stroke: 'var(--color-muted-foreground)' }}
          content={({ active, payload }) => {
            const game = payload[0]?.payload as PlayerStats['trend'][number] | undefined;
            if (!active || !game) return null;
            return (
              <div className='rounded-lg border bg-popover px-3 py-2'>
                <p className='text-base font-bold'>{average.format(game.average)}</p>
                <p className='text-muted-foreground'>{date.format(new Date(game.finishedAt))}</p>
              </div>
            );
          }}
        />
        <Line
          dataKey='average'
          stroke='var(--color-primary)'
          strokeWidth={2}
          dot={{ r: 4, fill: 'var(--color-primary)', stroke: 'var(--color-card)', strokeWidth: 2 }}
          activeDot={{ r: 6, fill: 'var(--color-primary)', stroke: 'var(--color-card)' }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
