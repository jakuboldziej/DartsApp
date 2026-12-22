import { isNameTaken, MAX_PLAYERS } from '@dartsapp/shared';
import { X } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/TextField';

type PlayerListProps = {
  names: string[];
  hasAccount?: boolean[];
  canRemove?: boolean;
  onAdd: (name: string) => void;
  onRemove: (index: number) => void;
};

export const PlayerList = ({
  names,
  hasAccount,
  canRemove = true,
  onAdd,
  onRemove,
}: PlayerListProps) => {
  const { t } = useTranslation();
  const [newName, setNewName] = useState('');
  const name = newName.trim();
  const isTaken = isNameTaken(names, name);

  const addPlayer = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name || isTaken) return;
    onAdd(name);
    setNewName('');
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
              {hasAccount && (
                <Badge
                  variant={hasAccount[index] ? 'default' : 'outline'}
                  className={canRemove ? '' : 'mr-4'}
                >
                  {t(hasAccount[index] ? 'room.account' : 'room.guest')}
                </Badge>
              )}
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
            label={t('newGame.playerName')}
            value={newName}
            maxLength={30}
            autoComplete='off'
            error={name && isTaken ? t('newGame.nameTaken') : undefined}
            onChange={(event) => {
              setNewName(event.target.value);
            }}
          />
          <Button type='submit' variant='secondary' className='mt-6.5' disabled={!name}>
            {t('newGame.addPlayer')}
          </Button>
        </form>
      )}
    </>
  );
};
