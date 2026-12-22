import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

type StepperProps = {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
};

export const Stepper = ({ label, value, max, onChange }: StepperProps) => {
  const { t } = useTranslation();

  return (
    <div role='group' aria-label={label} className='flex min-h-14 items-center gap-1'>
      <span className='flex-1 font-medium'>{label}</span>
      <Button
        variant='secondary'
        aria-label={t('stepper.less')}
        disabled={value <= 1}
        className='w-12 px-0!'
        onClick={() => {
          onChange(value - 1);
        }}
      >
        <Minus aria-hidden className='size-4' />
      </Button>
      <output className='w-10 text-center font-display text-lg font-bold'>{value}</output>
      <Button
        variant='secondary'
        aria-label={t('stepper.more')}
        disabled={value >= max}
        className='w-12 px-0!'
        onClick={() => {
          onChange(value + 1);
        }}
      >
        <Plus aria-hidden className='size-4' />
      </Button>
    </div>
  );
};
