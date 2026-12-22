import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { JoinForm } from '@/components/room/JoinForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { loadRoomCode } from '@/lib/roomCode';
import { openOnTv } from '@/lib/tvClient';

export const TvConnectPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token = '' } = useParams();
  const [failure, setFailure] = useState<'no-room' | 'expired' | 'failed' | null>(null);
  const hasStarted = useRef(false);

  const connect = useCallback(
    async (code: string) => {
      const result = await openOnTv(token, code);
      if (result === 'opened') await navigate(`/room/${code}`, { replace: true });
      else setFailure(result);
    },
    [navigate, token],
  );

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    void connect(loadRoomCode());
  }, [connect]);

  if (!failure) return <p role='status'>{t('tv.opening')}</p>;

  return (
    <Card className='mx-auto max-w-xl'>
      <CardContent className='flex flex-col gap-5'>
        <h1 className='font-display text-2xl font-semibold'>{t(`tv.failures.${failure}`)}</h1>
        <p className='text-muted-foreground'>{t(`tv.hints.${failure}`)}</p>
        {failure !== 'expired' && <JoinForm onJoin={(code) => void connect(code)} />}
        {failure === 'no-room' && (
          <Button asChild variant='secondary'>
            <Link to='/play'>{t('home.newGame')}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
