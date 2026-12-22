import { isNameTaken, MAX_PLAYERS } from '@dartsapp/shared';
import { X } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';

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
              className='flex min-h-12 items-center gap-3 rounded-xl border border-line bg-ground pl-4'
            >
              <span className='w-4 font-display font-bold text-muted'>{index + 1}</span>
              <span className='min-w-0 flex-1 truncate font-medium'>{player}</span>
              {hasAccount && (
                <span className='pr-4 text-xs text-muted'>
                  {t(hasAccount[index] ? 'room.account' : 'room.guest')}
                </span>
              )}
              {canRemove && (
                <button
                  type='button'
                  aria-label={t('newGame.removePlayer', { name: player })}
                  className='grid size-12 place-items-center text-muted hover:text-ink'
                  onClick={() => {
                    onRemove(index);
                  }}
                >
                  <X aria-hidden className='size-5' />
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {names.length < MAX_PLAYERS && (
        <form onSubmit={addPlayer} className='flex items-start gap-2'>
          <Field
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
