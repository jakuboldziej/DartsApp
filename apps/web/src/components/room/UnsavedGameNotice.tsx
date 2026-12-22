import type { BusyPlayer } from '@dartsapp/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { BusyPlayerNotice } from '@/components/room/BusyPlayerNotice';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { claimRoom } from '@/lib/roomClient';

export const UnsavedGameNotice = ({ code }: { code: string }) => {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const [search] = useSearchParams();
  const [failure, setFailure] = useState<BusyPlayer | 'failed' | null>(null);
  const hasReturned = useRef(false);
  const shouldSave = search.has('save') && user !== null;

  const save = useCallback(async () => {
    try {
      setFailure(await claimRoom(code));
    } catch {
      setFailure('failed');
    }
  }, [code]);

  useEffect(() => {
    if (!shouldSave || hasReturned.current) return;
    hasReturned.current = true;
    void save();
  }, [shouldSave, save]);

  if (isLoading) return null;

  return (
    <div className='border-b border-border bg-card px-4 py-1.5 text-sm short:py-0.5'>
      <div className='mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1'>
        <p role='status' className='text-double'>
          {t(failure === 'failed' ? 'room.saveFailed' : 'room.notSaved')}
        </p>
        {user ? (
          <Button
            variant='secondary'
            className='h-11 px-4 text-sm short:h-9'
            onClick={() => void save()}
          >
            {t('room.save')}
          </Button>
        ) : (
          <Button asChild variant='secondary' className='h-11 px-4 text-sm short:h-9'>
            <Link to='/login' state={{ from: `/room/${code}?save` }}>
              {t('room.logInAndSave')}
            </Link>
          </Button>
        )}
      </div>
      {failure && failure !== 'failed' && (
        <div className='mx-auto max-w-xl py-2'>
          <BusyPlayerNotice {...failure} />
        </div>
      )}
    </div>
  );
};
