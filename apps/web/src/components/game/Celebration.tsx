import type { Match } from '@dartsapp/shared';
import { useCelebration } from '@/lib/celebration';

const COLORS = ['bg-primary', 'bg-double', 'bg-triple', 'bg-foreground'];

const pieces = Array.from({ length: 60 }, (_, index) => ({
  color: COLORS[index % COLORS.length],
  left: `${(index * 37) % 100}%`,
  animationDelay: `${(index * 53) % 700}ms`,
  animationDuration: `${2000 + ((index * 71) % 1200)}ms`,
}));

export const Celebration = ({ match }: { match: Match }) => {
  const { darts, celebration } = useCelebration(match);

  return (
    <div
      role='status'
      className='pointer-events-none fixed top-0 left-0 z-30 h-full w-full overflow-hidden'
    >
      {celebration === 'leg' && (
        <div key={darts} aria-hidden className='motion-reduce:hidden'>
          {pieces.map(({ color, ...style }, index) => (
            <span
              key={index}
              style={style}
              className={`absolute top-0 h-[2.4vmin] w-[1.2vmin] animate-confetti ${color}`}
            />
          ))}
        </div>
      )}
      {celebration === 'highest-turn' && (
        <p
          key={darts}
          className='flex h-full animate-shout items-center justify-center font-display text-[40vmin] leading-none font-bold text-primary motion-reduce:animate-shout-still'
        >
          180
        </p>
      )}
    </div>
  );
};
