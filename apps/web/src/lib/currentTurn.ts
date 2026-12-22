import {
  DARTS_PER_TURN,
  suggestCheckout,
  type Dart,
  type Match,
  type X01MatchState,
} from '@dartsapp/shared';

export const sideName = ({ sides }: Match, side: number) =>
  sides[side]?.players.map(({ name }) => name).join(' / ') ?? '';

export const currentTurn = (match: Match, { next, isTurnOpen, remaining }: X01MatchState) => {
  const lastTurn = match.sets.at(-1)?.legs.at(-1)?.turns.at(-1);
  const darts: Dart[] = isTurnOpen && lastTurn && 'darts' in lastTurn ? lastTurn.darts : [];
  const players = match.sides.flatMap((side) => side.players);
  const side = match.sides.findIndex((s) => s.players.some(({ id }) => id === next?.playerId));
  const left = remaining[side] ?? 0;

  return {
    darts,
    playerName: players.find(({ id }) => id === next?.playerId)?.name,
    remaining: left,
    checkout: suggestCheckout(left, match.settings.out, DARTS_PER_TURN - darts.length),
  };
};
