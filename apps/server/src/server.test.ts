import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { Friend, GuestCredentials, Reply, RoomSummary, RoomView } from '@laporte/contracts';
import { createServer } from './server';

let server: Awaited<ReturnType<typeof createServer>>;
let endpoint: string;
let clients: Socket[];
type Client = { socket: Socket; guest: GuestCredentials; room: RoomView | null; rooms: RoomSummary[]; friends: Friend[] };
beforeEach(async () => {
  clients = [];
  server = await createServer({ database: ':memory:', origins: ['null', 'http://localhost:5173'] });
  endpoint = await server.app.listen({ port: 0, host: '127.0.0.1' });
});
afterEach(async () => {
  clients.forEach(s => s.disconnect());
  await server.close();
});
async function guest(name: string): Promise<Client> {
  const response = await server.app.inject({ method: 'POST', url: '/guests', payload: { name } });
  const identity = response.json<GuestCredentials>();
  const socket = connect(endpoint, { auth: { token: identity.token }, transports: ['websocket'], autoConnect: false });
  clients.push(socket);
  const client: Client = { socket, guest: identity, room: null, rooms: [], friends: [] };
  socket.on('room', room => { client.room = room; });
  socket.on('rooms', rooms => { client.rooms = rooms; });
  socket.on('friends', friends => { client.friends = friends; });
  await new Promise<void>((resolve, reject) => {
    socket.once('profile', () => resolve());
    socket.once('connect_error', reject);
    socket.connect();
  });
  return client;
}
async function send(client: Client, event: string, value: unknown): Promise<Reply> {
  return client.socket.timeout(3000).emitWithAck(event, value);
}
describe('guest multiplayer server', () => {
  it('authenticates persistent bearer credentials and rejects invalid input', async () => {
    const alice = await guest('Alice');
    expect(server.store.authenticate(alice.guest.token)?.id).toBe(alice.guest.profile.id);
    expect(server.store.authenticate('invalid')).toBeUndefined();
    const bad = await server.app.inject({ method: 'POST', url: '/guests', payload: { name: '<\u0000>' } });
    expect(bad.statusCode).toBe(400);
    const rejected = connect(endpoint, { auth: { token: 'bad' }, transports: ['websocket'], autoConnect: false, reconnection: false });
    clients.push(rejected);
    const error = new Promise<string>(resolve => rejected.once('connect_error', e => resolve(e.message)));
    rejected.connect();
    expect(await error).toBe('UNAUTHORIZED');
  });
  it('plays a full round, keeping each player’s choices private', async () => {
    const alice = await guest('Alice');
    const bob = await guest('Bob');
    expect((await send(alice, 'room:create', { name: 'Test public', visibility: 'public', capacity: 2 })).ok).toBe(true);
    const code = alice.room!.code;
    expect((await send(bob, 'room:join', code)).ok).toBe(true);
    expect((await send(alice, 'game:action', { type: 'start' })).ok).toBe(false);
    await send(alice, 'room:ready', true);
    await send(bob, 'room:ready', true);
    expect((await send(bob, 'game:action', { type: 'start' })).ok).toBe(false);
    await send(alice, 'game:action', { type: 'start' });
    await send(alice, 'game:action', { type: 'choose', door: 1 });
    await send(bob, 'game:action', { type: 'choose', door: 2 });
    expect(bob.room!.game!.ownChoice).toBe(2);
    expect(bob.room!.game!.choices).toBeUndefined();
    expect(bob.room!.game!.answer).toBeUndefined();
    await send(alice, 'game:action', { type: 'votePhase' });
    await send(bob, 'game:action', { type: 'vote', door: 1 });
    expect(bob.room!.game!.phase).toBe('reveal');
    expect(bob.room!.game!.scores[bob.guest.profile.id]).toBe(1);
    await send(alice, 'game:action', { type: 'revealGroup' });
    expect(alice.room!.game!.choices?.[bob.guest.profile.id]).toBe(2);
    await send(alice, 'game:action', { type: 'next' });
    expect(alice.room!.game!.round).toBe(2);
    expect(alice.room!.game!.targetId).toBe(bob.guest.profile.id);
    await send(alice, 'room:leave', null);
    // Synchronize with Bob's socket before reading its state.
    await send(bob, 'rooms:list', null);
    expect(bob.room!.hostId).toBe(bob.guest.profile.id);
    expect(bob.room!.game).toBeUndefined();
  });
  it('handles friend acceptance, private invitations, blocking and capacity', async () => {
    const alice = await guest('Alice');
    const bob = await guest('Bob');
    const chloe = await guest('Chloé');
    expect((await send(alice, 'friend:request', bob.guest.profile.friendCode)).ok).toBe(true);
    expect((await send(alice, 'friend:accept', bob.guest.profile.id)).ok).toBe(false);
    expect((await send(bob, 'friend:accept', alice.guest.profile.id)).ok).toBe(true);
    await send(alice, 'room:create', { name: 'Test privé', visibility: 'private', capacity: 2 });
    const code = alice.room!.code;
    await send(chloe, 'rooms:list', null);
    expect(chloe.rooms.some(r => r.code === code)).toBe(false);
    const invitation = new Promise<{ code: string }>(resolve => bob.socket.once('invitation', resolve));
    expect((await send(alice, 'friend:invite', bob.guest.profile.id)).ok).toBe(true);
    expect((await invitation).code).toBe(code);
    await send(bob, 'room:join', code);
    expect(await send(chloe, 'room:join', code)).toEqual({ ok: false, error: 'ROOM_FULL' });
    await send(alice, 'room:kick', bob.guest.profile.id);
    expect(await send(bob, 'room:join', code)).toEqual({ ok: false, error: 'ROOM_NOT_FOUND' });
    expect(server.store.friends(alice.guest.profile.id)).toEqual([]);
  });
  it('restores a room on reconnect without duplicating a player', async () => {
    const alice = await guest('Alice');
    await send(alice, 'room:create', { name: 'Reconnect', visibility: 'public', capacity: 2 });
    const code = alice.room!.code;
    alice.socket.disconnect();
    await new Promise<void>((resolve, reject) => {
      alice.socket.once('room', () => resolve());
      alice.socket.once('connect_error', reject);
      alice.socket.connect();
    });
    expect(alice.room!.code).toBe(code);
    expect(alice.room!.players).toHaveLength(1);
    expect(alice.room!.players[0].connected).toBe(true);
  });
  it('immediately promotes a connected player when the host disconnects', async () => {
    const alice = await guest('Alice');
    const bob = await guest('Bob');
    await send(alice, 'room:create', { name: 'Hôte absent', visibility: 'private', capacity: 2 });
    await send(bob, 'room:join', alice.room!.code);
    await send(alice, 'room:ready', true);
    await send(bob, 'room:ready', true);
    await send(alice, 'game:action', { type: 'start' });
    const promoted = new Promise<void>(resolve => {
      const onRoom = (room: RoomView) => {
        if (room.hostId === bob.guest.profile.id) {
          bob.socket.off('room', onRoom);
          resolve();
        }
      };
      bob.socket.on('room', onRoom);
    });
    alice.socket.disconnect();
    await promoted;
    expect(bob.room!.hostId).toBe(bob.guest.profile.id);
    expect((await send(bob, 'game:action', { type: 'choose', door: 0 })).ok).toBe(true);
    expect(bob.room!.game!.chosenIds).toEqual([bob.guest.profile.id]);
  });
  it('allows a disconnected player to explicitly leave via HTTP', async () => {
    const alice = await guest('Alice');
    const bob = await guest('Bob');
    await send(alice, 'room:create', { name: 'Sortie secours', visibility: 'private', capacity: 2 });
    await send(bob, 'room:join', alice.room!.code);
    const code = alice.room!.code;
    alice.socket.disconnect();
    const response = await server.app.inject({
      method: 'POST', url: '/rooms/leave',
      headers: { authorization: `Bearer ${alice.guest.token}` }
    });
    expect(response.statusCode).toBe(200);
    expect(alice.socket.connected).toBe(false);
    expect(await server.app.inject({ method: 'POST', url: '/rooms/leave' }).then(r => r.statusCode)).toBe(401);
    await send(bob, 'rooms:list', null);
    expect(bob.room!.code).toBe(code);
    expect(bob.room!.players.map(p => p.id)).toEqual([bob.guest.profile.id]);
    expect(bob.room!.hostId).toBe(bob.guest.profile.id);
  });
});
