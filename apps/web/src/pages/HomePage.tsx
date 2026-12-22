import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';

export const HomePage = () => {
  const { t } = useTranslation();

  return (
    <Card className='flex max-w-xl flex-col gap-5'>
      <h1 className='font-display text-2xl font-semibold'>{t('home.title')}</h1>
      <ButtonLink to='/play'>
        <Plus aria-hidden className='size-5' />
        {t('home.newGame')}
      </ButtonLink>
    </Card>
  );
};
