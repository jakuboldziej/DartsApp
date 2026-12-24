import type { PlayerStats } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GuestLink } from '@/components/GuestLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const FIRST_RIVALS = 5;

export const RivalList = ({ rivals }: Pick<PlayerStats, 'rivals'>) => {
  const { t } = useTranslation();
  const [areAllShown, setAreAllShown] = useState(false);
  const shown = areAllShown ? rivals : rivals.slice(0, FIRST_RIVALS);

  return (
    <Card>
      <CardContent className='flex flex-col gap-3'>
        <h2 className='font-semibold'>{t('stats.rivals')}</h2>
        <ul className='flex flex-col gap-1'>
          {shown.map(({ name, isGuest, games, wins, losses }, index) => (
            <li key={index} className='flex min-h-8 items-center gap-2'>
              <span className='min-w-0 truncate' title={name}>
                {name}
              </span>
              {isGuest && (
                <>
                  <Badge variant='secondary' className='hidden sm:inline-flex'>
                    {t('room.guest')}
                  </Badge>
                  <GuestLink name={name} games={games} />
                </>
              )}
              <span className='ml-auto shrink-0 font-display font-bold tabular-nums'>
                {wins} : {losses}
              </span>
            </li>
          ))}
        </ul>
        {rivals.length > FIRST_RIVALS && (
          <Button
            variant='secondary'
            aria-expanded={areAllShown}
            onClick={() => {
              setAreAllShown(!areAllShown);
            }}
          >
            {areAllShown ? t('stats.fewerRivals') : t('stats.allRivals', { rivals: rivals.length })}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
