import { isWinnerOnly, type Match } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';

export const RoomRules = ({ match }: { match: Match }) => {
  const { t } = useTranslation();
  const { settings, sides, isRandomOrder } = match;
  const rules = [
    { label: t('newGame.startScore'), value: settings.startScore },
    { label: t('newGame.out'), value: t(`rules.out.${settings.out}`) },
    { label: 'Double in', value: t(settings.doubleIn ? 'rules.yes' : 'rules.no') },
    { label: t('newGame.legsToWin'), value: settings.legsToWin },
    { label: t('newGame.setsToWin'), value: settings.setsToWin },
    { label: t('rules.order'), value: t(isRandomOrder ? 'rules.randomOrder' : 'rules.listOrder') },
    ...(sides.length > 2
      ? [
          {
            label: t('rules.legEnd'),
            value: t(isWinnerOnly(match) ? 'rules.firstWinner' : 'rules.everyPlace'),
          },
        ]
      : []),
  ];

  return (
    <Card>
      <CardContent className='flex flex-col gap-3'>
        <h2 className='font-semibold'>{t('newGame.rules')}</h2>
        <dl className='flex flex-col gap-2 text-sm'>
          {rules.map(({ label, value }) => (
            <div key={label} className='flex items-baseline justify-between gap-4'>
              <dt className='text-muted-foreground'>{label}</dt>
              <dd className='text-right font-semibold'>{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
};
