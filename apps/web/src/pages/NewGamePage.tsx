import { createMatch, type BusyPlayer, type X01Settings } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PlayerList } from '@/components/PlayerList';
import { BusyPlayerNotice } from '@/components/room/BusyPlayerNotice';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Stepper } from '@/components/Stepper';
import { SwitchField } from '@/components/SwitchField';
import { fetchUser, useAuth } from '@/lib/auth';
import { loadSetup, saveSetup } from '@/lib/gameSetup';
import { isInProgress, loadMatch, saveMatch } from '@/lib/localMatch';
import { usePlayerStatuses } from '@/lib/players';
import { createOnlineRoom } from '@/lib/roomClient';
import { shuffle } from '@/lib/shuffle';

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
  const { user } = useAuth();
  const [unfinished] = useState(loadMatch);
  const [previous] = useState(loadSetup);
  const [settings, setSettings] = useState(previous?.settings ?? defaultSettings);
  const [chosenNames, setNames] = useState(previous?.names);
  const names = chosenNames ?? (user ? [user.nick] : []);
  const isSolo = names.length === 1;
  const canSkipPodium = names.length > 2;
  const winnerOnly = canSkipPodium && (settings.winnerOnly ?? false);
  const statuses = usePlayerStatuses(names, user !== null);
  const [isRandomOrder, setIsRandomOrder] = useState(previous?.isRandomOrder ?? false);
  const [busy, setBusy] = useState<BusyPlayer | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const change = (changes: Partial<X01Settings>) => {
    setSettings({ ...settings, ...changes });
  };

  const orderedNames = () => (isRandomOrder ? shuffle(names) : names);

  const remember = () => {
    saveSetup({ settings, names, isRandomOrder });
  };

  const startLocally = () => {
    remember();
    saveMatch(createMatch({ ...settings, winnerOnly }, orderedNames(), isRandomOrder));
    void navigate('/game');
  };

  const createOnline = async (isTraining = false) => {
    setIsCreating(true);
    setHasFailed(false);
    setBusy(null);
    try {
      if (user) await fetchUser();
      const created = await createOnlineRoom({
        settings: { ...settings, winnerOnly },
        names: orderedNames(),
        isTraining,
        isRandomOrder,
      });
      if ('busy' in created) {
        setBusy(created.busy);
        setIsCreating(false);
        return;
      }
      remember();
      await navigate(`/room/${created.code}`);
    } catch {
      setHasFailed(true);
      setIsCreating(false);
    }
  };

  return (
    <div className='mx-auto flex max-w-xl flex-col gap-5 xl:max-w-5xl'>
      <h1 className='font-display text-2xl font-semibold'>{t('newGame.title')}</h1>

      {unfinished && isInProgress(unfinished) && (
        <Card>
          <CardContent className='flex flex-wrap items-center justify-between gap-3'>
            <p className='text-sm'>{t('newGame.unfinished')}</p>
            <Button asChild variant='secondary'>
              <Link to='/game'>{t('game.resume')}</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className='grid gap-5 xl:grid-cols-2 xl:items-start xl:grid-rows-[auto_1fr]'>
        <Card>
          <CardContent className='flex flex-col gap-4'>
            <PlayerList
              names={names}
              statuses={statuses}
              canSearch={user !== null}
              onAdd={(name) => {
                setNames([...names, name]);
              }}
              onRemove={(index) => {
                setNames(names.toSpliced(index, 1));
              }}
            />
            <SwitchField
              label={t('newGame.randomOrder')}
              hint={t('newGame.randomOrderHint')}
              checked={isRandomOrder}
              onChange={setIsRandomOrder}
            />
          </CardContent>
        </Card>

        <Card className='xl:col-start-2 xl:row-span-2 xl:row-start-1'>
          <CardContent className='flex flex-col gap-4'>
            <h2 className='font-semibold'>{t('newGame.rules')}</h2>
            <p aria-hidden className='-mb-2 text-sm font-medium text-muted-foreground'>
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
            <p aria-hidden className='-mb-2 text-sm font-medium text-muted-foreground'>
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
            <SwitchField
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
            <SwitchField
              label={t('newGame.winnerOnly')}
              hint={t('newGame.winnerOnlyHint')}
              checked={winnerOnly}
              disabled={!canSkipPodium}
              onChange={(checked) => {
                change({ winnerOnly: checked });
              }}
            />
          </CardContent>
        </Card>

        <div className='flex flex-col gap-5'>
          <div className='flex flex-col gap-2'>
            <Button onClick={() => void createOnline()} disabled={names.length === 0 || isCreating}>
              {t('newGame.createOnline')}
            </Button>
            <p className='text-center text-sm text-muted-foreground'>{t('newGame.onlineHint')}</p>
            <p className='text-center text-sm text-muted-foreground'>
              {t(user ? 'newGame.savedHint' : 'newGame.notSavedHint')}
            </p>
            {busy && <BusyPlayerNotice {...busy} />}
            {hasFailed && (
              <Alert variant='destructive'>
                <AlertTitle>{t('newGame.createFailed')}</AlertTitle>
              </Alert>
            )}
          </div>
          <div className='flex flex-col gap-2'>
            <Button
              variant='secondary'
              onClick={() => {
                if (isSolo && user) void createOnline(true);
                else startLocally();
              }}
              disabled={names.length === 0 || isCreating}
            >
              {t(isSolo ? 'newGame.train' : 'newGame.startLocally')}
            </Button>
            {isSolo && (
              <p className='text-center text-sm text-muted-foreground'>{t('newGame.trainHint')}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
