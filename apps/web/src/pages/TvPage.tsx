import { playerNames, playMatch, sideStats, type Match, type Room } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Celebration } from '@/components/game/Celebration';
import { DartCount } from '@/components/game/DartCount';
import { MatchTitle } from '@/components/game/MatchTitle';
import { ScoreCounter } from '@/components/game/ScoreCounter';
import { TurnDarts } from '@/components/game/TurnDarts';
import { JoinQr } from '@/components/room/JoinQr';
import { RoomMessage } from '@/components/room/RoomMessage';
import { RoomStatus } from '@/components/room/RoomStatus';
import { currentTurn, sideName } from '@/lib/currentTurn';
import { dartLabel } from '@/lib/dartLabel';
import { useRoom } from '@/lib/useRoom';
import { useWakeLock } from '@/lib/useWakeLock';

const TvLobby = ({ room }: { room: Room }) => {
  const { t } = useTranslation();

  return (
    <main className='flex h-screen items-center justify-center px-[5vw] py-[5vh]'>
      <div className='flex flex-col items-center'>
        <JoinQr path={`/room/${room.code}`} title={t('room.qr')} className='size-[52vmin]' />
        <p className='my-[2vmin] text-[3vmin] text-muted-foreground'>{t('room.scan')}</p>
        <p className='font-display text-[11vmin] leading-none font-bold tracking-widest'>
          {room.code}
        </p>
      </div>
      <div className='ml-[6vw]'>
        <h1 className='mb-[3vmin] font-display text-[5vmin] font-bold'>{t('newGame.players')}</h1>
        <ol className='text-[4.5vmin] font-semibold'>
          {playerNames(room.match).map((name) => (
            <li key={name} className='mb-[1.5vmin]'>
              {name}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
};

const sizes = {
  duel: { name: 'text-[6vmin]', score: 'text-[32vmin]', card: 'flex-col justify-between' },
  few: { name: 'text-[4.5vmin]', score: 'text-[17vmin]', card: 'flex-col justify-between' },
  many: { name: 'text-[4vmin]', score: 'text-[10vmin]', card: 'items-center justify-between' },
};

const sizeFor = (sideCount: number) => {
  if (sideCount <= 2) return sizes.duel;
  return sideCount <= 4 ? sizes.few : sizes.many;
};

const TvGame = ({ match, code }: { match: Match; code: string }) => {
  const { t, i18n } = useTranslation();
  const state = playMatch(match);
  const { next, places, remaining, legDarts, legPlaces, legsWon, setsWon } = state;
  const { darts, playerName, checkout } = currentTurn(match, state);
  const stats = sideStats(match);
  const size = sizeFor(match.sides.length);
  const isTraining = match.sides.length === 1;
  const number = new Intl.NumberFormat(i18n.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <main className='flex h-screen flex-col px-[5vw] py-[5vh]'>
      <Celebration match={match} />
      <header className='flex items-center justify-between text-[3vmin]'>
        <h1 className='font-display font-bold'>
          <MatchTitle match={match} state={state} />
        </h1>
        <p className='text-muted-foreground'>
          {t('room.code')} <b className='font-display tracking-widest text-foreground'>{code}</b>
        </p>
      </header>

      <ul className='-mx-[0.75vmin] my-[1.25vmin] flex min-h-0 flex-1 flex-wrap'>
        {match.sides.map(({ players }, side) => {
          const isCurrent = players.some(({ id }) => id === next?.playerId);
          const place = legPlaces.indexOf(side) + 1;
          const { average = 0, lastTurn = null } = stats[side] ?? {};

          return (
            <li
              key={players[0]?.id}
              aria-current={isCurrent}
              className={`flex p-[0.75vmin] ${isTraining ? 'w-full' : 'w-1/2'}`}
            >
              <div
                className={`flex min-w-0 flex-1 rounded-[2vmin] border-2 px-[3vmin] py-[1.5vmin] ${isCurrent ? 'border-primary bg-primary/10' : 'bg-card'} ${size.card}`}
              >
                <div className='flex min-w-0 flex-col pr-[1vmin]'>
                  <span className={`truncate font-display font-bold ${size.name}`}>
                    {sideName(match, side)}
                  </span>
                  <span className='text-[2.6vmin] text-muted-foreground'>
                    {match.settings.setsToWin > 1 && `${t('game.sets')} ${setsWon[side] ?? 0} · `}
                    {t('game.legs')} <b className='text-foreground'>{legsWon[side] ?? 0}</b> ·{' '}
                    {t('game.average')} {number.format(average)} · {t('game.last')}{' '}
                    {lastTurn?.result === 'bust' ? 'BUST' : (lastTurn?.points ?? '–')} ·{' '}
                    <DartCount value={legDarts[side] ?? 0} />
                  </span>
                </div>
                <span
                  className={`font-display leading-none font-bold tabular-nums ${size.score} ${place > 0 ? 'text-primary' : ''}`}
                >
                  {place > 0 && !isTraining ? (
                    t('game.place', { place })
                  ) : (
                    <ScoreCounter value={remaining[side] ?? 0} />
                  )}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <footer className='flex h-[11vmin] items-center text-[4vmin] font-semibold'>
        {next ? (
          <>
            <span className='min-w-0 flex-1 truncate'>
              <span className='text-muted-foreground'>{t('game.throws')}</span> {playerName}
            </span>
            <span className='mx-[2vmin] flex w-[60vmin] [&>*+*]:ml-[1.5vmin]'>
              <TurnDarts darts={darts} className='h-[9vmin] text-[5vmin]' />
            </span>
            <span className='flex-1 text-right text-primary'>
              {checkout?.map(dartLabel).join(' ')}
            </span>
          </>
        ) : (
          <span className='flex-1 text-center font-display text-[7vmin] text-primary'>
            {isTraining
              ? t('game.trainingDone')
              : t('game.wonBy', { name: sideName(match, places[0] ?? 0) })}
          </span>
        )}
      </footer>
    </main>
  );
};

export const TvPage = () => {
  const { code = '' } = useParams();
  const { room, isMissing, isConnected } = useRoom(code);
  useWakeLock();

  if (!room || isMissing) {
    return <RoomMessage code={code} isMissing={isMissing} isConnected={isConnected} />;
  }

  return (
    <>
      <div className='absolute top-0 left-0 z-20 w-full'>
        <RoomStatus isConnected={isConnected} wasRejected={false} className='pt-[5vh]' />
      </div>
      {room.isStarted ? <TvGame match={room.match} code={code} /> : <TvLobby room={room} />}
    </>
  );
};
