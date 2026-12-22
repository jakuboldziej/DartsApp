import { Undo2 } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Key } from '@/components/game/Key';

export const UndoKey = (props: Pick<ComponentProps<'button'>, 'disabled' | 'onClick'>) => {
  const { t } = useTranslation();

  return (
    <Key
      variant='secondary'
      className='px-4 font-sans text-sm short:gap-1 short:px-0 short:text-xs'
      {...props}
    >
      <Undo2 aria-hidden className='size-4.5 shrink-0' />
      {t('game.undo')}
    </Key>
  );
};
