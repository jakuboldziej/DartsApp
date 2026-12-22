import { Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { JoinForm } from '@/components/room/JoinForm';
import { isInProgress, loadMatch } from '@/lib/localMatch';

export const HomePage = () => {
  const { t } = useTranslation();
  const [match] = useState(loadMatch);

  return (
    <Card className='mx-auto flex max-w-xl flex-col gap-5'>
      <h1 className='font-display text-2xl font-semibold'>{t('home.title')}</h1>
      <ButtonLink to='/play'>
        <Plus aria-hidden className='size-5' />
        {t('home.newGame')}
      </ButtonLink>
      {match && isInProgress(match) && (
        <ButtonLink to='/game' variant='secondary'>
          <Play aria-hidden className='size-5' />
          {t('game.resume')}
        </ButtonLink>
      )}
      <JoinForm />
    </Card>
  );
};
