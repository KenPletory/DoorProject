import { describe, expect, it } from 'vitest';
import { act, newGame, viewFor } from './index';

const players = [{ id: 'alice', name: 'Alice' }, { id: 'bob', name: 'Bob' }, { id: 'chloe', name: 'Chloé' }];
describe('authoritative game engine', () => {
  it('hides choices and votes until their respective reveals', () => {
    let game = newGame(players);
    game = act(game, 'alice', 'alice', { type: 'choose', door: 1 });
    const view = viewFor(game, 'bob');
    expect(view.ownChoice).toBeUndefined();
    expect(view.answer).toBeUndefined();
    expect(view.choices).toBeUndefined();
    expect(view.votes).toBeUndefined();
    game = act(game, 'bob', 'alice', { type: 'choose', door: 0 });
    game = act(game, 'chloe', 'alice', { type: 'choose', door: 2 });
    expect(game.phase).toBe('debate');
    game = act(game, 'alice', 'alice', { type: 'votePhase' });
    game = act(game, 'bob', 'alice', { type: 'vote', door: 1 });
    expect(viewFor(game, 'chloe').votes).toBeUndefined();
    game = act(game, 'chloe', 'alice', { type: 'vote', door: 0 });
    expect(game.phase).toBe('reveal');
    expect(game.scores).toEqual({ alice: 1, bob: 1, chloe: 0 });
    expect(viewFor(game, 'bob').answer).toBe(1);
    expect(viewFor(game, 'bob').choices).toBeUndefined();
    game = act(game, 'alice', 'alice', { type: 'revealGroup' });
    expect(viewFor(game, 'bob').choices).toEqual({ alice: 1, bob: 0, chloe: 2 });
    game = act(game, 'alice', 'alice', { type: 'next' });
    expect(game.targetId).toBe('bob');
    expect(game.choices).toEqual({});
    expect(game.round).toBe(2);
  });
  it('rejects duplicate choices, out of range doors and non-member actions without mutation', () => {
    const game = act(newGame(players), 'alice', 'alice', { type: 'choose', door: 0 });
    expect(() => act(game, 'alice', 'alice', { type: 'choose', door: 2 })).toThrow();
    expect(() => act(game, 'bob', 'alice', { type: 'choose', door: 8 })).toThrow();
    expect(() => act(game, 'stranger', 'alice', { type: 'choose', door: 0 })).toThrow('FORBIDDEN');
    expect(game.choices).toEqual({ alice: 0 });
  });
  it('enforces host transitions and prevents the target from voting', () => {
    let game = newGame(players.slice(0, 2));
    game = act(game, 'alice', 'alice', { type: 'choose', door: 0 });
    game = act(game, 'bob', 'alice', { type: 'choose', door: 1 });
    expect(() => act(game, 'bob', 'alice', { type: 'votePhase' })).toThrow('FORBIDDEN');
    game = act(game, 'alice', 'alice', { type: 'votePhase' });
    expect(() => act(game, 'alice', 'alice', { type: 'vote', door: 0 })).toThrow();
    game = act(game, 'bob', 'alice', { type: 'vote', door: 2 });
    expect(game.scores.alice).toBe(1);
    expect(() => act(game, 'bob', 'alice', { type: 'vote', door: 2 })).toThrow();
    expect(game.scores.alice).toBe(1);
  });
  it('requires 2–10 uniquely identified players', () => {
    expect(() => newGame(players.slice(0, 1))).toThrow();
    expect(() => newGame([players[0], players[0]])).toThrow();
    expect(() => viewFor(newGame(players), 'stranger')).toThrow('FORBIDDEN');
  });
});
