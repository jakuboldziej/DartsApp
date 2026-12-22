import { DARTS_PER_TURN, type Dart } from '@dartsapp/shared';
import { dartLabel } from '@/lib/dartLabel';

type TurnDartsProps = { darts: Dart[]; className?: string };

export const TurnDarts = ({
  darts,
  className = 'h-10 text-lg short:h-8 short:text-base lg:h-14 lg:text-2xl',
}: TurnDartsProps) =>
  Array.from({ length: DARTS_PER_TURN }, (_, index) => {
    const dart = darts[index];
    return (
      <span
        key={index}
        className={`flex flex-1 items-center justify-center rounded-lg font-display font-bold ${className} ${dart ? 'bg-secondary' : 'border border-dashed border-border text-muted-foreground'}`}
      >
        {dart ? dartLabel(dart) : '–'}
      </span>
    );
  });
