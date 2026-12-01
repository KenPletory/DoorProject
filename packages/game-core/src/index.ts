import { cardIds } from '@laporte/content';
import { doorSchema, type GameAction, type GameView, type Player, type Phase } from '@laporte/contracts';

export type Game = {
  players: Player[];
  phase: Phase;
  round: number;
  cardId: string;
  targetId: string;
  scores: Record<string, number>;
  choices: Record<string, number>;
  votes: Record<string, number>;
};
function requireRule(condition: unknown, code = 'INVALID_ACTION'): asserts condition {
  if (!condition) throw new Error(code);
}
export function newGame(players: Player[]): Game {
  requireRule(players.length >= 2 && players.length <= 10);
  requireRule(new Set(players.map(p => p.id)).size === players.length);
  return {
    players: players.map(p => ({ ...p })), phase: 'choosing', round: 1,
    cardId: cardIds[0], targetId: players[0].id,
    scores: Object.fromEntries(players.map(p => [p.id, 0])), choices: {}, votes: {}
  };
}
// Returns a new state: failed actions never partially mutate the current game.
export function act(current: Game, actorId: string, hostId: string, action: GameAction): Game {
  const game = structuredClone(current);
  requireRule(game.players.some(p => p.id === actorId), 'FORBIDDEN');
  if (action.type === 'choose') {
    requireRule(game.phase === 'choosing' && game.choices[actorId] === undefined);
    game.choices[actorId] = doorSchema.parse(action.door);
    if (Object.keys(game.choices).length === game.players.length) game.phase = 'debate';
  } else if (action.type === 'vote') {
    requireRule(game.phase === 'voting' && actorId !== game.targetId && game.votes[actorId] === undefined);
    game.votes[actorId] = doorSchema.parse(action.door);
    if (Object.keys(game.votes).length === game.players.length - 1) {
      for (const [id, vote] of Object.entries(game.votes)) {
        const winner = vote === game.choices[game.targetId] ? id : game.targetId;
        game.scores[winner]++;
      }
      game.phase = 'reveal';
    }
  } else {
    requireRule(actorId === hostId, 'FORBIDDEN');
    if (action.type === 'votePhase') {
      requireRule(game.phase === 'debate');
      game.phase = 'voting';
    } else if (action.type === 'revealGroup') {
      requireRule(game.phase === 'reveal');
      game.phase = 'group';
    } else if (action.type === 'next') {
      requireRule(game.phase === 'group');
      game.round++;
      game.targetId = game.players[(game.round - 1) % game.players.length].id;
      game.cardId = cardIds[(game.round - 1) % cardIds.length];
      game.phase = 'choosing';
      game.choices = {};
      game.votes = {};
    } else if (action.type === 'finish') {
      requireRule(game.phase === 'group');
      game.phase = 'finished';
    } else throw new Error('INVALID_ACTION');
  }
  return game;
}
// Never serialize the internal game directly to a client.
export function viewFor(game: Game, playerId: string): GameView {
  requireRule(game.players.some(p => p.id === playerId), 'FORBIDDEN');
  const revealed = ['reveal', 'group', 'finished'].includes(game.phase);
  return {
    phase: game.phase, round: game.round, cardId: game.cardId,
    targetId: game.targetId, scores: { ...game.scores },
    chosenIds: Object.keys(game.choices), votedIds: Object.keys(game.votes),
    ownChoice: game.choices[playerId], ownVote: game.votes[playerId],
    ...(revealed ? { answer: game.choices[game.targetId], votes: { ...game.votes } } : {}),
    ...(['group', 'finished'].includes(game.phase) ? { choices: { ...game.choices } } : {})
  };
}
