import type { ControlRequest } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

type ControlRequestsProps = {
  requests: ControlRequest[];
  onAnswer: (id: string, isAccepted: boolean) => void;
};

export const ControlRequests = ({ requests, onAnswer }: ControlRequestsProps) => {
  const { t } = useTranslation();

  return (
    <ul role='status' className='sticky top-0 z-10 bg-card empty:hidden'>
      {requests.map(({ id, name }) => (
        <li key={id} className='border-b border-primary px-4 py-1.5 text-sm'>
          <div className='mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1'>
            <p className='min-w-0 font-semibold break-words'>{t('control.wants', { name })}</p>
            <div className='flex gap-2'>
              <Button
                variant='ghost'
                className='h-11 px-4 text-sm short:h-9'
                onClick={() => {
                  onAnswer(id, false);
                }}
              >
                {t('control.reject')}
              </Button>
              <Button
                className='h-11 px-4 text-sm short:h-9'
                onClick={() => {
                  onAnswer(id, true);
                }}
              >
                {t('control.accept')}
              </Button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};
