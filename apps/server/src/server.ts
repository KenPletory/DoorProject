import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import staticFiles from '@fastify/static';
import { Server } from 'socket.io';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  actionSchema, createRoomSchema, friendCodeSchema, nameSchema, roomCodeSchema,
  type Profile, type RoomSummary, type RoomView
} from '@laporte/contracts';
import { act, newGame, viewFor, type Game } from '@laporte/game-core';
import { Store } from './store';

type Member = Profile & { ready: boolean };
type Room = {
  code: string; name: string; visibility: 'public' | 'private'; capacity: number;
  hostId: string; players: Member[]; game?: Game;
};
export async function createServer(options: { database: string; origins: string[]; logger?: boolean; clientRoot?: string }) {
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 8192 });
  const allowedOrigin = (origin: string | undefined) => !origin || options.origins.includes(origin);
  await app.register(cors, { origin: (origin, cb) => cb(null, allowedOrigin(origin)) });
  await app.register(rateLimit, { max: 30, timeWindow: '1 minute' });
  const store = new Store(options.database);
  const io = new Server(app.server, {
    maxHttpBufferSize: 8192,
    cors: { origin: (origin, cb) => cb(null, allowedOrigin(origin)) },
    allowRequest: (req, cb) => cb(null, allowedOrigin(req.headers.origin))
  });
  const rooms = new Map<string, Room>();
  const membership = new Map<string, string>();
  const sockets = new Map<string, Set<string>>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const budgets = new Map<string, { at: number; count: number }>();
  const connected = (id: string) => !!sockets.get(id)?.size;
  const summary = (r: Room): RoomSummary => ({
    code: r.code, name: r.name, visibility: r.visibility, capacity: r.capacity,
    count: r.players.length, started: !!r.game
  });
  const publicRooms = () => [...rooms.values()].filter(r => r.visibility === 'public' && !r.game).map(summary);
  function roomFor(id: string) {
    const room = rooms.get(membership.get(id) ?? '');
    if (!room) throw new Error('ROOM_NOT_FOUND');
    return room;
  }
  function publish(room: Room) {
    for (const player of room.players) {
      const view: RoomView = {
        ...summary(room), hostId: room.hostId,
        players: room.players.map(p => ({ id: p.id, name: p.name, ready: p.ready, connected: connected(p.id) })),
        ...(room.game ? { game: viewFor(room.game, player.id) } : {})
      };
      io.to(`user:${player.id}`).emit('room', view);
    }
    io.emit('rooms', publicRooms());
  }
  function publishFriends(...ids: string[]) {
    for (const id of ids) io.to(`user:${id}`).emit('friends', store.friends(id));
  }
  function leave(id: string) {
    const code = membership.get(id);
    const room = rooms.get(code ?? '');
    membership.delete(id);
    io.to(`user:${id}`).emit('room', null);
    if (!room) return;
    room.players = room.players.filter(p => p.id !== id);
    if (!room.players.length) rooms.delete(room.code);
    else {
      // Avoid permanently waiting for a choice/vote from a departed player.
      if (room.game) {
        room.game = undefined;
        room.players.forEach(p => { p.ready = false; });
        for (const p of room.players) io.to(`user:${p.id}`).emit('notice', 'GAME_RESET');
      }
      if (room.hostId === id) room.hostId = room.players.find(p => connected(p.id))?.id ?? room.players[0].id;
      publish(room);
    }
    io.emit('rooms', publicRooms());
  }
  app.get('/health', async () => ({ status: 'ok' }));
  app.post('/guests', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request, reply) => {
    const parsed = z.object({ name: nameSchema }).safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'INVALID_INPUT' });
    return store.createGuest(parsed.data.name);
  });
  app.post('/rooms/leave', async (request, reply) => {
    const header = request.headers.authorization;
    const match = typeof header === 'string' ? /^Bearer ([a-f0-9]{64})$/.exec(header) : null;
    const profile = match ? store.authenticate(match[1]) : undefined;
    if (!profile) return reply.code(401).send({ error: 'UNAUTHORIZED' });
    leave(profile.id);
    return { ok: true };
  });
  if (options.clientRoot) {
    await app.register(staticFiles, { root: options.clientRoot, index: ['index.html'] });
  }
  const handshakes = new Map<string, { at: number; count: number }>();
  io.use((socket, next) => {
    const ip = socket.handshake.address;
    const now = Date.now();
    const budget = handshakes.get(ip);
    if (budget && now - budget.at < 60_000 && budget.count >= 60) return next(new Error('RATE_LIMIT'));
    handshakes.set(ip, budget && now - budget.at < 60_000 ? { ...budget, count: budget.count + 1 } : { at: now, count: 1 });
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return next(new Error('UNAUTHORIZED'));
    const profile = store.authenticate(token);
    if (!profile) return next(new Error('UNAUTHORIZED'));
    socket.data.profile = profile;
    next();
  });
  io.on('connection', socket => {
    const profile: Profile = socket.data.profile;
    const id = profile.id;
    const timer = timers.get(id);
    if (timer) { clearTimeout(timer); timers.delete(id); }
    const ids = sockets.get(id) ?? new Set<string>();
    ids.add(socket.id);
    sockets.set(id, ids);
    void socket.join(`user:${id}`);
    socket.emit('profile', profile);
    socket.emit('rooms', publicRooms());
    socket.emit('friends', store.friends(id));
    if (membership.has(id)) publish(roomFor(id));
    else socket.emit('room', null);

    function handle<T>(event: string, schema: z.ZodType<T>, callback: (data: T) => unknown) {
      socket.on(event, (raw: unknown, ack: unknown) => {
        if (typeof ack !== 'function') return;
        try {
          const now = Date.now();
          const budget = budgets.get(id);
          if (budget && now - budget.at < 10_000 && budget.count >= 60) throw new Error('RATE_LIMIT');
          budgets.set(id, budget && now - budget.at < 10_000 ? { ...budget, count: budget.count + 1 } : { at: now, count: 1 });
          const parsed = schema.safeParse(raw);
          if (!parsed.success) throw new Error('INVALID_INPUT');
          const data = callback(parsed.data);
          ack({ ok: true, data });
        } catch (error) {
          const code = error instanceof Error ? error.message : '';
          const known = ['RATE_LIMIT', 'FORBIDDEN', 'INVALID_ACTION', 'INVALID_INPUT', 'ROOM_NOT_FOUND', 'ROOM_FULL', 'ALREADY_IN_ROOM', 'NOT_READY', 'FRIEND_UNAVAILABLE', 'FRIEND_LIMIT', 'ALREADY_FRIEND'];
          ack({ ok: false, error: known.includes(code) ? code : 'INTERNAL_ERROR' });
        }
      });
    }
    handle('rooms:list', z.null(), () => { socket.emit('rooms', publicRooms()); });
    handle('room:create', createRoomSchema, input => {
      if (membership.has(id)) throw new Error('ALREADY_IN_ROOM');
      let code: string;
      do { code = randomBytes(4).toString('hex').toUpperCase(); } while (rooms.has(code));
      const room: Room = { ...input, code, hostId: id, players: [{ ...profile, ready: false }] };
      rooms.set(code, room); membership.set(id, code); publish(room);
    });
    handle('room:join', roomCodeSchema, code => {
      if (membership.has(id)) throw new Error('ALREADY_IN_ROOM');
      const room = rooms.get(code);
      if (!room || room.players.some(p => store.blocked(id, p.id))) throw new Error('ROOM_NOT_FOUND');
      if (room.players.length >= room.capacity) throw new Error('ROOM_FULL');
      if (room.game) throw new Error('INVALID_ACTION');
      room.players.push({ ...profile, ready: false }); membership.set(id, code); publish(room);
    });
    handle('room:leave', z.null(), () => leave(id));
    handle('room:ready', z.boolean(), ready => {
      const room = roomFor(id);
      if (room.game) throw new Error('INVALID_ACTION');
      room.players.find(p => p.id === id)!.ready = ready; publish(room);
    });
    handle('room:kick', z.string().uuid(), target => {
      const room = roomFor(id);
      if (room.hostId !== id || target === id || !room.players.some(p => p.id === target)) throw new Error('FORBIDDEN');
      // Blocked players cannot immediately rejoin.
      store.block(id, target); publishFriends(id, target); leave(target);
    });
    handle('game:action', actionSchema, action => {
      const room = roomFor(id);
      if (action.type === 'start') {
        if (room.hostId !== id) throw new Error('FORBIDDEN');
        if (room.game) throw new Error('INVALID_ACTION');
        if (room.players.length < 2 || room.players.some(p => !p.ready || !connected(p.id))) throw new Error('NOT_READY');
        room.game = newGame(room.players);
      } else {
        if (!room.game) throw new Error('INVALID_ACTION');
        room.game = act(room.game, id, room.hostId, action);
      }
      publish(room);
    });
    handle('friend:request', friendCodeSchema, code => { const other = store.request(id, code); publishFriends(id, other); });
    handle('friend:accept', z.string().uuid(), other => { store.accept(id, other); publishFriends(id, other); });
    handle('friend:remove', z.string().uuid(), other => { store.remove(id, other); publishFriends(id, other); });
    handle('friend:block', z.string().uuid(), other => {
      store.block(id, other); publishFriends(id, other);
      if (membership.get(id) && membership.get(id) === membership.get(other)) leave(id);
    });
    handle('friend:invite', z.string().uuid(), other => {
      const room = roomFor(id);
      if (room.game || !store.friends(id).some(f => f.id === other && f.status === 'accepted') || store.blocked(id, other)) throw new Error('FORBIDDEN');
      io.to(`user:${other}`).emit('invitation', { from: profile, code: room.code, roomName: room.name });
    });
    socket.on('disconnect', () => {
      sockets.get(id)?.delete(socket.id);
      if (connected(id)) return;
      sockets.delete(id);
      if (membership.has(id)) {
        const room = roomFor(id);
        // Keep the game moving if its host drops offline: promote a connected
        // player immediately rather than making everyone wait for the timeout.
        if (room.hostId === id) room.hostId = room.players.find(p => p.id !== id && connected(p.id))?.id ?? id;
        publish(room);
        timers.set(id, setTimeout(() => { timers.delete(id); leave(id); budgets.delete(id); }, 60_000));
      } else budgets.delete(id);
    });
  });
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of handshakes) if (now - entry.at > 60_000) handshakes.delete(ip);
  }, 60_000);
  cleanup.unref();
  async function close() {
    clearInterval(cleanup);
    for (const timer of timers.values()) clearTimeout(timer);
    // Disconnect listeners must not create new timers during shutdown.
    io.sockets.sockets.forEach(socket => socket.removeAllListeners('disconnect'));
    await new Promise<void>(resolve => io.close(() => resolve()));
    await app.close();
    store.close();
  }
  return { app, io, store, close };
}
