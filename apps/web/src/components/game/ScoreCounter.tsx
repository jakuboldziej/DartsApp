import { useEffect, useRef, useState } from 'react';
import { COUNTER_MS, counterValue } from '@/lib/counter';

export const ScoreCounter = ({ value }: { value: number }) => {
  const [shown, setShown] = useState(value);
  const latest = useRef(value);

  useEffect(() => {
    const from = latest.current;
    if (from === value) return;

    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const elapsed = isStill ? COUNTER_MS : performance.now() - start;
      latest.current = counterValue(from, value, elapsed);
      setShown(latest.current);
      if (elapsed < COUNTER_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <>
      <span aria-hidden='true'>{shown}</span>
      <span className='sr-only'>{value}</span>
    </>
  );
};
