import { playerNames, type Room, type RoomAction } from '@dartsapp/shared';
import { Tv } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AlertDialogAction } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PlayerList } from '@/components/PlayerList';
import { JoinQr } from '@/components/room/JoinQr';
import { RoomRules } from '@/components/room/RoomRules';
import { TvButton } from '@/components/room/TvButton';
import { useAuth } from '@/lib/auth';

type LobbyProps = {
  room: Room;
  isPlayer: boolean;
  isDisabled: boolean;
  onAction: (action: RoomAction) => void;
  onClose: () => void;
};

export const Lobby = ({ room, isPlayer, isDisabled, onAction, onClose }: LobbyProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { code, match } = room;
  const names = playerNames(match);
  const isLocalhost = window.location.hostname === 'localhost';

  return (
    <fieldset disabled={isDisabled} className='flex flex-col gap-5'>
      <div>
        <h1 className='font-display text-2xl font-semibold'>{t('room.lobby')}</h1>
        <p className='text-sm text-muted-foreground'>
          {match.settings.startScore} · {match.settings.out} out
          {match.settings.doubleIn && ' · double in'}
          {match.settings.winnerOnly && ` · ${t('match.winnerOnly')}`}
        </p>
      </div>

      <div className='grid gap-5 short:grid-cols-2 xl:grid-cols-2 xl:items-start short:grid-rows-[auto_1fr] xl:grid-rows-[auto_1fr]'>
        <Card>
          <CardContent className='flex flex-col items-center gap-3'>
            <JoinQr path={`/room/${code}`} title={t('room.qr')} />
            <p className='text-sm text-muted-foreground'>{t('room.scan')}</p>
            <p className='font-display text-4xl font-bold tracking-widest select-all'>{code}</p>
            {isLocalhost && (
              <p className='text-center text-sm text-double'>{t('room.localhostHint')}</p>
            )}
          </CardContent>
        </Card>

        <div className='flex flex-col gap-5 short:row-span-2 xl:row-span-2'>
          <Card>
            <CardContent className='flex flex-col gap-4'>
              <PlayerList
                key={isPlayer ? 'player' : `joining-${user?.id ?? ''}`}
                joinAs={isPlayer ? undefined : (user?.nick ?? '')}
                names={names}
                canSearch={isPlayer && user !== null && Boolean(room.ownerId)}
                {...(room.ownerId && {
                  statuses: match.sides.map(({ players }) =>
                    players.some(({ userId }) => userId)
                      ? ('account' as const)
                      : ('guest' as const),
                  ),
                })}
                canRemove={isPlayer && names.length > 1}
                onAdd={(name) => {
                  onAction({ type: 'join', name });
                }}
                onRemove={(index) => {
                  const playerId = match.sides[index]?.players[0]?.id;
                  if (playerId) onAction({ type: 'remove', playerId });
                }}
              />
            </CardContent>
          </Card>

          {isPlayer ? (
            <Button
              onClick={() => {
                onAction({ type: 'start' });
              }}
            >
              {t(names.length === 1 ? 'newGame.train' : 'newGame.start')}
            </Button>
          ) : (
            <p className='text-center text-sm text-muted-foreground'>{t('control.joinHint')}</p>
          )}
          <TvButton code={code}>
            <Button variant='secondary'>
              <Tv aria-hidden className='size-5' />
              {t('room.tv')}
            </Button>
          </TvButton>
          {isPlayer && (
            <ConfirmDialog
              trigger={
                <Button variant='ghost' className='text-sm text-muted-foreground'>
                  {t('room.close')}
                </Button>
              }
              title={t('room.close')}
              description={t('room.closeHint')}
            >
              <AlertDialogAction variant='destructive' disabled={isDisabled} onClick={onClose}>
                {t('room.close')}
              </AlertDialogAction>
            </ConfirmDialog>
          )}
        </div>

        <RoomRules match={match} />
      </div>
    </fieldset>
  );
};
