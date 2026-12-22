import {
  DARTS_PER_TURN,
  suggestCheckout,
  turnSchema,
  type Match,
  type X01Settings,
} from '@dartsapp/shared';
import { Delete } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Key } from '@/components/game/Key';
import { UndoKey } from '@/components/game/UndoKey';
import { Input } from '@/components/ui/input';

const quickTotals = [26, 41, 45, 60, 100, 140];
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const isPossible = (total: number) =>
  turnSchema.safeParse({ playerId: 'any', total, dartCount: DARTS_PER_TURN }).success;

const checkoutDartCounts = (total: number, out: X01Settings['out']) =>
  [1, 2, 3].filter((dartCount) => suggestCheckout(total, out, dartCount) !== null);

type TotalKeypadProps = {
  remaining: number;
  out: Match['settings']['out'];
  onTotal: (total: number, dartCount: number) => void;
  onUndo: () => void;
  canUndo: boolean;
};

export const TotalKeypad = ({ remaining, out, onTotal, onUndo, canUndo }: TotalKeypadProps) => {
  const { t } = useTranslation();
  const [entry, setEntry] = useState('');
  const [impossible, setImpossible] = useState<number | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);

  const type = (value: string) => {
    setEntry(
      value
        .replace(/\D/g, '')
        .replace(/^0+(?=\d)/, '')
        .slice(0, 3),
    );
    setImpossible(null);
  };

  const finish = (dartCount: number) => {
    setIsFinishing(false);
    onTotal(remaining, dartCount);
  };

  const submit = (total: number) => {
    setEntry('');
    if (!isPossible(total)) {
      setImpossible(total);
      return;
    }
    setImpossible(null);

    const dartCounts = total === remaining ? checkoutDartCounts(total, out) : [];
    if (dartCounts.length > 1) setIsFinishing(true);
    else onTotal(total, DARTS_PER_TURN);
  };

  if (isFinishing) {
    return (
      <div className='flex flex-col gap-3'>
        <p className='font-semibold'>{t('game.finishedWithDart')}</p>
        <div className='grid grid-cols-3 gap-2'>
          {[1, 2, 3].map((dartCount) => (
            <Key
              key={dartCount}
              disabled={!checkoutDartCounts(remaining, out).includes(dartCount)}
              variant='default'
              onClick={() => {
                finish(dartCount);
              }}
            >
              {dartCount}
            </Key>
          ))}
        </div>
        <UndoKey
          onClick={() => {
            setIsFinishing(false);
          }}
        />
      </div>
    );
  }

  return (
    <form
      className='flex flex-col gap-2 short:grid short:grid-cols-[2fr_3fr]'
      onSubmit={(event) => {
        event.preventDefault();
        if (entry) submit(Number(entry));
      }}
    >
      <div className='flex flex-col gap-2'>
        <Input
          aria-label={t('game.turnTotal')}
          placeholder={t('game.turnTotal')}
          inputMode='none'
          autoComplete='off'
          autoFocus
          value={entry}
          onChange={(event) => {
            type(event.target.value);
          }}
          className='h-14 px-4 text-right font-display text-3xl font-bold placeholder:text-left placeholder:font-sans placeholder:text-sm placeholder:font-medium'
        />
        <p role='alert' className='text-sm font-semibold text-destructive empty:hidden'>
          {impossible !== null && t('game.impossibleTotal', { total: impossible })}
        </p>
        <div className='grid grid-cols-6 gap-1.5 short:grid-cols-3'>
          {quickTotals.map((total) => (
            <Key
              key={total}
              variant='secondary'
              className='text-base'
              onClick={() => {
                submit(total);
              }}
            >
              {total}
            </Key>
          ))}
        </div>
      </div>
      <div className='grid grid-cols-3 gap-2 short:gap-1.5'>
        {digits.map((digit) => (
          <Key
            key={digit}
            onClick={() => {
              type(`${entry}${digit}`);
            }}
          >
            {digit}
          </Key>
        ))}
        {entry ? (
          <Key
            aria-label={t('game.deleteDigit')}
            variant='secondary'
            onClick={() => {
              type(entry.slice(0, -1));
            }}
          >
            <Delete aria-hidden className='size-5.5' />
          </Key>
        ) : (
          <UndoKey disabled={!canUndo} onClick={onUndo} />
        )}
        <Key
          onClick={() => {
            type(`${entry}0`);
          }}
        >
          0
        </Key>
        <Key
          type='submit'
          disabled={!entry}
          variant='default'
          className='font-sans text-base short:text-xs'
        >
          {t('game.confirm')}
        </Key>
      </div>
    </form>
  );
};
