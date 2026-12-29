import { cn } from 'cn';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type MatchDialogProps = {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  trigger?: ReactNode;
  className?: string;
  children: ReactNode;
} & Pick<ComponentProps<typeof DialogContent>, 'onCloseAutoFocus'>;

export const MatchDialog = ({
  title,
  isOpen,
  onOpenChange,
  trigger,
  className,
  children,
  onCloseAutoFocus,
}: MatchDialogProps) => {
  const { t } = useTranslation();

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          'flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-3xl xl:max-w-5xl',
          className,
        )}
      >
        <div className='flex items-center justify-between'>
          <DialogTitle className='min-w-0 font-display text-lg font-semibold break-words'>
            {title}
          </DialogTitle>
          <DialogClose asChild>
            <Button variant='ghost' size='icon' className='size-11' aria-label={t('match.close')}>
              <X aria-hidden className='size-5' />
            </Button>
          </DialogClose>
        </div>
        <div className='-m-1 min-h-0 overflow-y-auto p-1'>{children}</div>
      </DialogContent>
    </Dialog>
  );
};
