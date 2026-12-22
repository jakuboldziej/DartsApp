import type { Match, X01MatchState } from '@dartsapp/shared';
import { useTranslation } from 'react-i18next';

type MatchTitleProps = { match: Match; state: X01MatchState };

export const MatchTitle = ({ match: { settings }, state: { next } }: MatchTitleProps) => {
  const { t } = useTranslation();

  return (
    <>
      {settings.startScore}
      {next && settings.setsToWin > 1 && ` · ${t('game.set')} ${next.set + 1}`}
      {next && ` · ${t('game.leg')} ${next.leg + 1}`}
    </>
  );
};
