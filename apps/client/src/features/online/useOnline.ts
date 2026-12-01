import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Friend, GuestCredentials, Invitation, Profile, Reply, RoomSummary, RoomView } from '@laporte/contracts';

const credentialsKey = (scope: string) => `laporte.guest:${scope}`;
function savedGuest(scope: string): GuestCredentials | null {
  try {
    const data = JSON.parse(localStorage.getItem(credentialsKey(scope)) ?? 'null');
    return typeof data?.token === 'string' && data?.profile?.id ? data : null;
  } catch { return null; }
}
export function useOnline(endpoint: string, guestScope = endpoint) {
  const [guest, setGuest] = useState<GuestCredentials | null>(() => savedGuest(guestScope));
  const [profile, setProfile] = useState<Profile | null>(guest?.profile ?? null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [room, setRoom] = useState<RoomView | null>(null);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const socket = useRef<Socket | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    if (!guest) return;
    setConnecting(true);
    const connection = io(endpoint, { auth: { token: guest.token }, autoConnect: false });
    socket.current = connection;
    connection.on('connect', () => { setConnected(true); setConnecting(false); setError(''); });
    connection.on('disconnect', () => { setConnected(false); });
    connection.on('connect_error', (e: Error) => {
      setConnecting(false); setConnected(false);
      setError(e.message === 'UNAUTHORIZED' || e.message === 'RATE_LIMIT' ? e.message : 'NETWORK');
    });
    connection.on('profile', setProfile);
    connection.on('friends', setFriends);
    connection.on('rooms', setRooms);
    connection.on('room', setRoom);
    connection.on('notice', setNotice);
    connection.on('invitation', (invitation: Invitation) => setInvitations(old => [...old.filter(i => i.code !== invitation.code), invitation].slice(-10)));
    connection.connect();
    return () => { connection.disconnect(); socket.current = null; };
  }, [endpoint, guest]);
  async function createGuest(name: string) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError('');
    try {
      const response = await fetch(`${endpoint}/guests`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }), signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) {
        setError(response.status === 429 ? 'RATE_LIMIT' : 'INVALID_INPUT');
        return;
      }
      const next = await response.json() as GuestCredentials;
      localStorage.setItem(credentialsKey(guestScope), JSON.stringify(next));
      setGuest(next); setProfile(next.profile);
    } catch { setError('NETWORK'); }
    finally { pending.current = false; setBusy(false); }
  }
  async function send(event: string, value: unknown): Promise<boolean> {
    if (!socket.current?.connected || pending.current) return false;
    pending.current = true; setBusy(true); setError('');
    try {
      const result = await socket.current.timeout(8_000).emitWithAck(event, value) as Reply<unknown>;
      if (!result.ok) { setError(result.error); return false; }
      return true;
    } catch { setError('NETWORK'); return false; }
    finally { pending.current = false; setBusy(false); }
  }
  async function leaveRoom(): Promise<boolean> {
    if (pending.current) return false;
    if (socket.current?.connected) return send('room:leave', null);
    if (!guest) return false;
    pending.current = true; setBusy(true); setError('');
    try {
      const response = await fetch(`${endpoint}/rooms/leave`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${guest.token}` },
        signal: AbortSignal.timeout(8_000)
      });
      if (!response.ok) {
        setError(response.status === 401 ? 'UNAUTHORIZED' : 'NETWORK');
        return false;
      }
      setRoom(null);
      return true;
    } catch { setError('NETWORK'); return false; }
    finally { pending.current = false; setBusy(false); }
  }
  function resetGuest() {
    socket.current?.disconnect();
    localStorage.removeItem(credentialsKey(guestScope));
    setGuest(null); setProfile(null); setRoom(null); setFriends([]); setRooms([]);
    setInvitations([]); setError(''); setNotice(''); setConnected(false); setConnecting(false);
  }
  return {
    profile, connected, connecting, busy, error, notice, friends, rooms, room, invitations,
    createGuest, send, leaveRoom, setError, setNotice, resetGuest,
    dismissInvitation: (code: string) => setInvitations(old => old.filter(i => i.code !== code)),
    retry: () => socket.current?.connect()
  };
}
