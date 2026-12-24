import { gameIdOf, playerNames } from '@dartsapp/shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { Game } from '@/components/game/Game';
import { BusyPlayerNotice } from '@/components/room/BusyPlayerNotice';
import { ControlRequests } from '@/components/room/ControlRequests';
import { Lobby } from '@/components/room/Lobby';
import { RoomMessage } from '@/components/room/RoomMessage';
import { RoomStatus } from '@/components/room/RoomStatus';
import { UnsavedGameNotice } from '@/components/room/UnsavedGameNotice';
import { ViewerPanel } from '@/components/room/ViewerPanel';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { saveRoomCode } from '@/lib/roomCode';
import { useRoom } from '@/lib/useRoom';

export const RoomPage = ({ isWatching = false }: { isWatching?: boolean }) => {
  const { t } = useTranslation();
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { room, isMissing, isConnected, wasRejected, busy, access, wasDenied, ...send } =
    useRoom(code);
  const { act, ask, answer, closeRoom, enterAsPlayer } = send;
  const isPlayer = access.role === 'player';
  const canEnter = access.role !== null && !isWatching;
  const isPlaying =
    user !== null &&
    Boolean(room?.match.sides.some(({ players }) => players.some((p) => p.userId === user.id)));
  const isOwnGame = isPlaying || (user !== null && room?.ownerId === user.id);
  const needsAccess = isOwnGame && !isPlayer && isConnected;

  useEffect(() => {
    if (canEnter) saveRoomCode(code);
  }, [code, canEnter]);

  useEffect(() => {
    if (needsAccess) enterAsPlayer();
  }, [needsAccess, enterAsPlayer]);

  if (!room || isMissing) {
    return <RoomMessage code={code} isMissing={isMissing} isConnected={isConnected} />;
  }

  const leaveClosedRoom = async () => {
    if (!(await closeRoom())) return;
    saveRoomCode('');
    await navigate('/');
  };

  const lobby = isWatching ? (
    <main className='flex min-h-dvh flex-col items-center justify-center gap-3 p-5 text-center'>
      <h1 className='font-display text-2xl font-semibold'>{t('watch.notStarted')}</h1>
      <p className='text-muted-foreground'>{t('watch.opensItself')}</p>
      <p className='font-semibold'>{playerNames(room.match).join(' · ')}</p>
      <Button asChild variant='secondary' className='mt-3'>
        <Link to='/'>{t('room.backHome')}</Link>
      </Button>
    </main>
  ) : (
    <main className='mx-auto max-w-xl px-5 py-6 short:max-w-5xl short:py-3 xl:max-w-5xl'>
      <Link to='/' className='mb-4 inline-flex min-h-11 items-center text-sm text-muted-foreground'>
        ← {t('room.backHome')}
      </Link>
      <Lobby
        room={room}
        isPlayer={isPlayer}
        isDisabled={!isConnected}
        onAction={act}
        onClose={() => void leaveClosedRoom()}
      />
    </main>
  );

  return (
    <>
      <RoomStatus isConnected={isConnected} wasRejected={wasRejected} />
      <ControlRequests requests={access.requests} onAnswer={answer} />
      {!room.ownerId && isPlayer && !isWatching && <UnsavedGameNotice code={code} />}
      {busy && (
        <div className='mx-auto max-w-xl px-5 pt-6'>
          <BusyPlayerNotice {...busy} />
        </div>
      )}
      {room.isStarted ? (
        <Game
          match={room.match}
          {...(canEnter && { onAction: act })}
          {...(canEnter &&
            isPlayer && {
              onAbandon: () => {
                act({ type: 'abandon' });
              },
            })}
          viewerPanel={
            <ViewerPanel code={code} access={access} wasDenied={wasDenied} onAsk={ask} />
          }
          roomCode={code}
          gameId={isPlaying && room.ownerId ? gameIdOf(room) : undefined}
          isDisabled={!isConnected}
        />
      ) : (
        lobby
      )}
    </>
  );
};
