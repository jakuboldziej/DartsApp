import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Game } from '@/components/game/Game';
import { Lobby } from '@/components/room/Lobby';
import { RoomMessage } from '@/components/room/RoomMessage';
import { RoomStatus } from '@/components/room/RoomStatus';
import { saveRoomCode } from '@/lib/roomCode';
import { useRoom } from '@/lib/useRoom';

export const RoomPage = () => {
  const { t } = useTranslation();
  const { code = '' } = useParams();
  const { room, isMissing, isConnected, wasRejected, act } = useRoom(code);
  const isLoaded = room !== null;

  useEffect(() => {
    if (isLoaded) saveRoomCode(code);
  }, [code, isLoaded]);

  if (!room || isMissing) return <RoomMessage code={code} isMissing={isMissing} />;

  return (
    <>
      <RoomStatus isConnected={isConnected} wasRejected={wasRejected} />
      {room.isStarted ? (
        <Game match={room.match} onAction={act} roomCode={code} isDisabled={!isConnected} />
      ) : (
        <main className='mx-auto max-w-xl px-5 py-6'>
          <Link to='/' className='mb-4 inline-flex min-h-11 items-center text-sm text-muted'>
            ← {t('room.backHome')}
          </Link>
          <Lobby room={room} isDisabled={!isConnected} onAction={act} />
        </main>
      )}
    </>
  );
};
