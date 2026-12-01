import { z } from 'zod';

export const nameSchema = z.string().trim().min(2).max(24)
  .refine(value => !/[\p{Cc}\p{Cf}]/u.test(value), 'INVALID_INPUT');
export const doorSchema = z.number().int().min(0).max(2);
export const roomCodeSchema = z.string().regex(/^[A-F0-9]{8}$/);
export const friendCodeSchema = z.string().trim().toUpperCase().regex(/^LP-[A-F0-9]{10}$/);
export const createRoomSchema = z.object({
  name: nameSchema,
  visibility: z.enum(['public', 'private']),
  capacity: z.number().int().min(2).max(10)
});
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start') }),
  z.object({ type: z.literal('choose'), door: doorSchema }),
  z.object({ type: z.literal('vote'), door: doorSchema }),
  z.object({ type: z.literal('votePhase') }),
  z.object({ type: z.literal('revealGroup') }),
  z.object({ type: z.literal('next') }),
  z.object({ type: z.literal('finish') })
]);
export type GameAction = z.infer<typeof actionSchema>;
export type CreateRoom = z.infer<typeof createRoomSchema>;
export type Profile = { id: string; name: string; friendCode: string };
export type GuestCredentials = { profile: Profile; token: string };
export type Friend = Profile & { status: 'pending' | 'accepted'; incoming: boolean };
export type Player = { id: string; name: string };
export type Phase = 'choosing' | 'debate' | 'voting' | 'reveal' | 'group' | 'finished';
export type GameView = {
  phase: Phase;
  round: number;
  cardId: string;
  targetId: string;
  scores: Record<string, number>;
  chosenIds: string[];
  votedIds: string[];
  ownChoice?: number;
  ownVote?: number;
  answer?: number;
  votes?: Record<string, number>;
  choices?: Record<string, number>;
};
export type RoomSummary = {
  code: string;
  name: string;
  visibility: 'public' | 'private';
  capacity: number;
  count: number;
  started: boolean;
};
export type RoomView = RoomSummary & {
  hostId: string;
  players: (Player & { ready: boolean; connected: boolean })[];
  game?: GameView;
};
export type Invitation = { from: Profile; code: string; roomName: string };
export type Reply<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
