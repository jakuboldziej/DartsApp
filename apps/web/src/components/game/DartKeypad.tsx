import type { Dart } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Key } from '@/components/game/Key';
import { UndoKey } from '@/components/game/UndoKey';

const segments = Array.from({ length: 20 }, (_, index) => index + 1);

const multipliers = [
  {
    value: 2,
    label: 'DOUBLE',
    className:
      'border-double/50 bg-double/15 text-double hover:bg-double/25 aria-pressed:bg-double aria-pressed:text-primary-foreground',
  },
  {
    value: 3,
    label: 'TRIPLE',
    className:
      'border-triple/50 bg-triple/15 text-triple hover:bg-triple/25 aria-pressed:bg-triple aria-pressed:text-primary-foreground',
  },
] as const;

type DartKeypadProps = {
  onDart: (dart: Dart) => void;
  onUndo: () => void;
  canUndo: boolean;
};

export const DartKeypad = ({ onDart, onUndo, canUndo }: DartKeypadProps) => {
  const { t } = useTranslation();
  const [multiplier, setMultiplier] = useState<Dart['multiplier']>(1);

  const throwDart = (segment: number) => {
    onDart({ segment, multiplier });
    setMultiplier(1);
  };

  return (
    <div className='flex flex-col gap-2 short:grid short:grid-cols-5 short:gap-1.5'>
      <div className='grid grid-cols-2 gap-2 short:contents'>
        {multipliers.map(({ value, label, className }) => (
          <Key
            key={value}
            aria-pressed={multiplier === value}
            className={`short:text-sm ${className}`}
            onClick={() => {
              setMultiplier(multiplier === value ? 1 : value);
            }}
          >
            {label}
          </Key>
        ))}
      </div>
      <div className='grid grid-cols-5 gap-2 short:order-last short:col-span-5 short:grid-cols-7 short:gap-1.5'>
        {segments.map((segment) => (
          <Key
            key={segment}
            onClick={() => {
              throwDart(segment);
            }}
          >
            {segment}
          </Key>
        ))}
      </div>
      <div className='grid grid-cols-3 gap-2 short:contents'>
        <Key
          disabled={multiplier === 3}
          onClick={() => {
            throwDart(25);
          }}
        >
          {multiplier === 2 ? 'BULL' : '25'}
        </Key>
        <Key
          aria-label={t('game.miss')}
          disabled={multiplier !== 1}
          onClick={() => {
            throwDart(0);
          }}
        >
          0
        </Key>
        <UndoKey
          disabled={!canUndo}
          onClick={() => {
            setMultiplier(1);
            onUndo();
          }}
        />
      </div>
    </div>
  );
};
