import { MAX_PLAYERS, type X01Settings } from '@dartsapp/shared';
import { X } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button, ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Stepper } from '@/components/Stepper';
import { Switch } from '@/components/Switch';
import { createMatch, isInProgress, loadMatch, saveMatch } from '@/lib/localMatch';
import { shuffle } from '@/lib/shuffle';

const MIN_PLAYERS = 2;
const MAX_TO_WIN = 20;

const defaultSettings: X01Settings = {
  startScore: 501,
  doubleIn: false,
  out: 'double',
  legsToWin: 3,
  setsToWin: 1,
};

const startScores = ([301, 501, 701] as const).map((value) => ({ value, label: String(value) }));

export const NewGamePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [previous] = useState(loadMatch);
  const [settings, setSettings] = useState(previous?.settings ?? defaultSettings);
  const [names, setNames] = useState(
    () => previous?.sides.flatMap(({ players }) => players.map(({ name }) => name)) ?? [],
  );
  const [newName, setNewName] = useState('');
  const [isRandomOrder, setIsRandomOrder] = useState(false);

  const name = newName.trim();
  const isTaken = names.some((other) => other.toLowerCase() === name.toLowerCase());
  const change = (changes: Partial<X01Settings>) => {
    setSettings({ ...settings, ...changes });
  };

  const addPlayer = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name || isTaken) return;
    setNames([...names, name]);
    setNewName('');
  };

  const start = () => {
    saveMatch(createMatch(settings, isRandomOrder ? shuffle(names) : names));
    void navigate('/game');
  };

  return (
    <div className='flex max-w-xl flex-col gap-5'>
      <h1 className='font-display text-2xl font-semibold'>{t('newGame.title')}</h1>

      {previous && isInProgress(previous) && (
        <Card className='flex flex-wrap items-center justify-between gap-3'>
          <p className='text-sm'>{t('newGame.unfinished')}</p>
          <ButtonLink to='/game' variant='secondary'>
            {t('game.resume')}
          </ButtonLink>
        </Card>
      )}

      <Card className='flex flex-col gap-4'>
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
                <button
                  type='button'
                  aria-label={t('newGame.removePlayer', { name: player })}
                  className='grid size-12 place-items-center text-muted hover:text-ink'
                  onClick={() => {
                    setNames(names.filter((other) => other !== player));
                  }}
                >
                  <X aria-hidden className='size-5' />
                </button>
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
        <Switch
          label={t('newGame.randomOrder')}
          hint={t('newGame.randomOrderHint')}
          checked={isRandomOrder}
          onChange={setIsRandomOrder}
        />
      </Card>

      <Card className='flex flex-col gap-4'>
        <h2 className='font-semibold'>{t('newGame.rules')}</h2>
        <p aria-hidden className='-mb-2 text-sm font-medium text-muted'>
          {t('newGame.startScore')}
        </p>
        <SegmentedControl
          label={t('newGame.startScore')}
          options={startScores}
          value={settings.startScore}
          onChange={(startScore) => {
            change({ startScore });
          }}
        />
        <p aria-hidden className='-mb-2 text-sm font-medium text-muted'>
          {t('newGame.out')}
        </p>
        <SegmentedControl
          label={t('newGame.out')}
          options={[
            { value: 'straight', label: 'Straight' },
            { value: 'double', label: 'Double' },
            { value: 'master', label: 'Master' },
          ]}
          value={settings.out}
          onChange={(out) => {
            change({ out });
          }}
        />
        <Switch
          label='Double in'
          hint={t('newGame.doubleInHint')}
          checked={settings.doubleIn}
          onChange={(doubleIn) => {
            change({ doubleIn });
          }}
        />
        <Stepper
          label={t('newGame.legsToWin')}
          value={settings.legsToWin}
          max={MAX_TO_WIN}
          onChange={(legsToWin) => {
            change({ legsToWin });
          }}
        />
        <Stepper
          label={t('newGame.setsToWin')}
          value={settings.setsToWin}
          max={MAX_TO_WIN}
          onChange={(setsToWin) => {
            change({ setsToWin });
          }}
        />
      </Card>

      <Button onClick={start} disabled={names.length < MIN_PLAYERS}>
        {t('newGame.start')}
      </Button>
      {names.length < MIN_PLAYERS && (
        <p className='text-center text-sm text-muted'>{t('newGame.tooFewPlayers')}</p>
      )}
    </div>
  );
};
