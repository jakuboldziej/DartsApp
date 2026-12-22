import { isNameTaken, MAX_PLAYERS, type PlayerStatus } from '@dartsapp/shared';
import { Plus, X } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/TextField';
import { usePlayerSearch } from '@/lib/players';

const statusBadges = {
  guest: { variant: 'outline', label: 'room.guest' },
  account: { variant: 'default', label: 'room.account' },
  playing: { variant: 'destructive', label: 'room.playing' },
} as const;

type PlayerListProps = {
  names: string[];
  statuses?: (PlayerStatus | undefined)[] | undefined;
  canSearch?: boolean;
  canRemove?: boolean;
  joinAs?: string | undefined;
  onAdd: (name: string) => void;
  onRemove: (index: number) => void;
};

export const PlayerList = ({
  names,
  statuses,
  canSearch = false,
  canRemove = true,
  joinAs,
  onAdd,
  onRemove,
}: PlayerListProps) => {
  const { t } = useTranslation();
  const [newName, setNewName] = useState(joinAs ?? '');
  const isJoining = joinAs !== undefined;
  const nameLabel = canSearch ? 'newGame.nickOrName' : 'newGame.playerName';
  const name = newName.trim();
  const isTaken = isNameTaken(names, name);
  const found = usePlayerSearch(name, canSearch);
  const suggestions = found?.filter((nick) => !isNameTaken(names, nick)) ?? [];
  const isGuest = found?.length === 0 && !isTaken;

  const add = (added: string) => {
    onAdd(added);
    setNewName('');
  };

  const addPlayer = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name || isTaken) return;
    add(name);
  };

  const statusBadge = (status: PlayerStatus | undefined) => {
    if (!status) return null;
    const { variant, label } = statusBadges[status];
    return (
      <Badge variant={variant} className={canRemove ? '' : 'mr-4'}>
        {t(label)}
      </Badge>
    );
  };

  return (
    <>
      <h2 className='font-semibold'>
        {t('newGame.players')} · {names.length}/{MAX_PLAYERS}
      </h2>
      {names.length > 0 && (
        <ol className='flex flex-col gap-2'>
          {names.map((player, index) => (
            <li
              key={player}
              className='flex min-h-12 items-center gap-3 rounded-xl border border-border bg-background pl-4'
            >
              <span className='w-4 font-display font-bold text-muted-foreground'>{index + 1}</span>
              <span className='min-w-0 flex-1 truncate font-medium'>{player}</span>
              {statusBadge(statuses?.[index])}
              {canRemove && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={t('newGame.removePlayer', { name: player })}
                  className='text-muted-foreground'
                  onClick={() => {
                    onRemove(index);
                  }}
                >
                  <X aria-hidden className='size-5' />
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
      {names.length < MAX_PLAYERS && (
        <form onSubmit={addPlayer} className='flex items-start gap-2'>
          <TextField
            label={t(isJoining ? 'control.name' : nameLabel)}
            value={newName}
            maxLength={30}
            autoComplete='off'
            error={name && isTaken ? t('newGame.nameTaken') : undefined}
            onChange={(event) => {
              setNewName(event.target.value);
            }}
          />
          <Button type='submit' variant='secondary' className='mt-6.5' disabled={!name}>
            {t(isJoining ? 'room.join' : 'newGame.addPlayer')}
          </Button>
        </form>
      )}
      {suggestions.length > 0 && (
        <ul aria-label={t('newGame.foundPlayers')} className='flex flex-col gap-2'>
          {suggestions.map((nick) => (
            <li key={nick}>
              <Button
                type='button'
                variant='secondary'
                className='w-full justify-start px-4'
                onClick={() => {
                  add(nick);
                }}
              >
                <Plus aria-hidden className='size-5' />
                <span className='truncate'>{nick}</span>
                <Badge className='ml-auto'>{t('room.account')}</Badge>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p role='status' className='text-sm text-muted-foreground empty:hidden'>
        {isGuest && t('newGame.noAccount', { name })}
      </p>
    </>
  );
};
