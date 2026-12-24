import { Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { InstallApp } from '@/components/InstallApp';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { JoinForm } from '@/components/room/JoinForm';
import { isInProgress, loadMatch } from '@/lib/localMatch';

export const HomePage = () => {
  const { t } = useTranslation();
  const [match] = useState(loadMatch);

  return (
    <Card className='mx-auto max-w-xl'>
      <CardContent className='flex flex-col gap-5'>
        <h1 className='font-display text-2xl font-semibold'>{t('home.title')}</h1>
        <Button asChild>
          <Link to='/play'>
            <Plus aria-hidden className='size-5' />
            {t('home.newGame')}
          </Link>
        </Button>
        {match && isInProgress(match) && (
          <Button asChild variant='secondary'>
            <Link to='/game'>
              <Play aria-hidden className='size-5' />
              {t('game.resume')}
            </Link>
          </Button>
        )}
        <JoinForm />
        <InstallApp />
      </CardContent>
    </Card>
  );
};
