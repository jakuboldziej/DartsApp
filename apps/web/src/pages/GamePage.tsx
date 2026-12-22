import { applyMatchAction, type MatchAction } from '@dartsapp/shared';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { Game } from '@/components/game/Game';
import { loadMatch, saveMatch } from '@/lib/localMatch';

export const GamePage = () => {
  const [match, setMatch] = useState(loadMatch);

  if (!match) return <Navigate to='/play' replace />;

  const act = (action: MatchAction) => {
    const changed = applyMatchAction(match, action);
    setMatch(changed);
    saveMatch(changed);
  };

  return <Game match={match} onAction={act} />;
};
