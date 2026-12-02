import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { roomCodeSchema, type CreateRoom } from '@laporte/contracts';
import { useOnline } from './useOnline';
import { GamePanel } from '../game/GamePanel';
import { RoomLobby } from './RoomLobby';

export function Online({ endpoint, inviteBaseUrls, guestScope, onLeave, initialCode, serverSettings, openGuestWindow, onInviteServer }: {
  endpoint: string; inviteBaseUrls: string[]; guestScope: string; onLeave: () => void; initialCode: string; serverSettings: ReactNode;
  openGuestWindow?: () => Promise<void>;
  onInviteServer?: (server: string, code: string) => void;
}) {
  const { t } = useTranslation();
  const online = useOnline(endpoint, guestScope);
  const [name, setName] = useState('');
  const [friendCode, setFriendCode] = useState('');
  const [joinCode, setJoinCode] = useState(initialCode);
  const [roomName, setRoomName] = useState('');
  const [visibility, setVisibility] = useState<CreateRoom['visibility']>('private');
  const [capacity, setCapacity] = useState(10);
  const disabled = online.busy || !online.connected;
  const submit = (event: FormEvent, action: () => void) => { event.preventDefault(); action(); };
  async function leave() {
    if (online.room) {
      if (!window.confirm(t('rooms.leaveConfirm'))) return;
      // Leaving the screen must always remain possible, even when the server
      // cannot acknowledge the exit. In that case the server's disconnect
      // timeout releases the seat for the other players.
      await online.leaveRoom();
    }
    onLeave();
  }
  const room = online.room;
  const profile = online.profile;
  const received = joinCode.trim();
  const inviteUrl = URL.canParse(received) ? new URL(received) : null;
  const validLink = inviteUrl && ['http:', 'https:'].includes(inviteUrl.protocol) && !inviteUrl.username && !inviteUrl.password;
  const normalizedCode = validLink ? inviteUrl.searchParams.get('salon')?.toUpperCase()
    : received.replace(/[\s-]/g, '').toUpperCase();
  const validCode = roomCodeSchema.safeParse(normalizedCode);
  const pendingRequests = online.friends.filter(friend => friend.incoming && friend.status === 'pending');
  const visibleFriends = online.friends.filter(friend => !friend.incoming || friend.status !== 'pending');
  return <>
    <div className="actions">
      <button className="secondary" onClick={() => void leave()}>{t(online.room ? online.room.game ? 'rooms.leaveGame' : 'rooms.leave' : 'app.home')}</button>
      <span className={`status ${online.connected ? 'connected' : ''}`}>{t(online.connected ? 'app.connected' : online.connecting ? 'app.loading' : 'app.disconnected')}</span>
    </div>
    {pendingRequests.length > 0 && <section className="panel friend-requests" aria-labelledby="friend-requests">
      <h2 id="friend-requests" aria-live="polite">{t('friends.requests', { count: pendingRequests.length })}</h2>
      <ul className="list">{pendingRequests.map(friend => <li key={friend.id}>
        <strong>{t('friends.requestFrom', { name: friend.name })}</strong>
        <button disabled={disabled} onClick={() => void online.send('friend:accept', friend.id)}>{t('friends.accept')}</button>
        <button className="secondary" disabled={disabled} onClick={() => void online.send('friend:remove', friend.id)}>{t('friends.decline')}</button>
      </li>)}</ul>
    </section>}
    {!room && <section className="panel">
      <h1>{t('rooms.onlineTitle')}</h1>
      {initialCode && !profile && <p className="note">{t('rooms.guestInvite', { code: initialCode })}</p>}
      <ol className="lobby-steps">
        <li>{t('rooms.stepCreate')}</li><li>{t('rooms.stepJoin')}</li><li>{t('rooms.stepStart')}</li>
      </ol>
      {serverSettings}
    </section>}
    {online.error && <div role="alert" className="error">
      {t(`errors.${online.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
      <button className="secondary" onClick={() => { online.setError(''); online.retry(); }}>{t('app.retry')}</button>
    </div>}
    {online.notice && <div role="status" className="note">{t(online.notice === 'INVITED' ? 'friends.invited' : `errors.${online.notice}`)} <button className="secondary" onClick={() => online.setNotice('')}>{t('app.close')}</button></div>}
    {!profile ? <section className="panel">
      <h1>{t('app.guest')}</h1>
      <form onSubmit={e => submit(e, () => void online.createGuest(name))}>
        <label>{t('settings.name')}<input minLength={2} maxLength={24} required value={name} onChange={e => setName(e.target.value)} /></label>
        <button disabled={online.busy}>{t('settings.create')}</button>
      </form><p className="muted">{t('settings.guestWarning')}</p>
    </section> : <>
      <section className="panel profile"><strong>{profile.name}</strong><code>{t('settings.code', { code: profile.friendCode })}</code>
        <p className="muted">{t('settings.guestWarning')}</p>
        {!online.connected && <p>{t('settings.connectionLost')} {t('settings.reconnectHint')}</p>}
        {!room && <button className="secondary" disabled={online.busy} onClick={() => {
          if (window.confirm(t('settings.resetConfirm'))) online.resetGuest();
        }}>{t('settings.reset')}</button>}
      </section>
      {online.invitations.map(invite => <section key={invite.code} className="note">
        <p>{t('friends.invitation', { name: invite.from.name, room: invite.roomName })}</p>
        <div className="actions"><button disabled={disabled || !!room} onClick={async () => { if (await online.send('room:join', invite.code)) online.dismissInvitation(invite.code); }}>{t('friends.join')}</button>
          <button className="secondary" onClick={() => online.dismissInvitation(invite.code)}>{t('friends.decline')}</button></div>
      </section>)}
      {room ? <>
        {openGuestWindow && !room.game && <button className="secondary" onClick={() => {
          void openGuestWindow().catch(() => online.setError('INTERNAL_ERROR'));
        }}>{t('rooms.testGuest')}</button>}
        <RoomLobby key={room.code} room={room} playerId={profile.id} inviteBaseUrls={inviteBaseUrls} disabled={disabled}
          onReady={ready => void online.send('room:ready', ready)}
          onStart={() => void online.send('game:action', { type: 'start' })}
          onKick={id => { if (window.confirm(t('friends.kickConfirm'))) void online.send('room:kick', id); }} />
        {room.game && <GamePanel game={room.game} players={room.players} actorId={profile.id}
          isHost={profile.id === room.hostId} disabled={disabled} onAction={action => void online.send('game:action', action)} />}
      </> : <div className="columns">
        <section className="panel"><h2>{t('rooms.create')}</h2>
          <form onSubmit={e => submit(e, () => void online.send('room:create', { name: roomName, visibility, capacity }))}>
            <label>{t('rooms.name')}<input required minLength={2} maxLength={24} value={roomName} onChange={e => setRoomName(e.target.value)} /></label>
            <label>{t('rooms.visibility')}<select value={visibility} onChange={e => setVisibility(e.target.value as CreateRoom['visibility'])}>
              <option value="private">{t('rooms.private')}</option><option value="public">{t('rooms.public')}</option>
            </select></label>
            <label>{t('rooms.capacity')}<input type="number" min={2} max={10} value={capacity} onChange={e => setCapacity(Number(e.target.value))} /></label>
            <button disabled={disabled}>{t('rooms.create')}</button>
          </form>
        </section>
        <section className="panel"><h2>{t('rooms.joinCode')}</h2>
          <p className="muted">{t('rooms.joinHint')}</p>
          <form onSubmit={e => submit(e, () => {
            if (!validCode.success) return;
            if (validLink && inviteUrl.origin !== endpoint && !inviteBaseUrls.includes(inviteUrl.origin)) {
              if (onInviteServer) onInviteServer(inviteUrl.origin, validCode.data);
              else online.setError('WRONG_SERVER');
            } else void online.send('room:join', validCode.data);
          })}>
            <label>{t('rooms.codeOrLink')}<input required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={2048}
              value={joinCode} onChange={e => setJoinCode(e.target.value)} /></label>
            <button disabled={!validCode.success || online.busy || (!validLink && !online.connected)}>{t('rooms.join')}</button>
          </form>
        </section>
        <section className="panel wide"><h2>{t('rooms.title')}</h2>
          <button className="secondary" disabled={disabled} onClick={() => void online.send('rooms:list', null)}>{t('rooms.refresh')}</button>
          {!online.rooms.length && <p className="muted">{t('rooms.empty')}</p>}
          <ul className="list">{online.rooms.map(r => <li key={r.code}><strong>{r.name}</strong><span>{t('rooms.players', { count: r.count, capacity: r.capacity })}</span>
            <button disabled={disabled || r.count >= r.capacity} onClick={() => void online.send('room:join', r.code)}>{t('rooms.join')}</button>
          </li>)}</ul>
        </section>
      </div>}
      <section className="panel"><h2>{t('friends.title')}</h2>
        <form className="inline-form" onSubmit={e => submit(e, async () => { if (await online.send('friend:request', friendCode.trim().toUpperCase())) setFriendCode(''); })}>
          <label>{t('friends.code')}<input required maxLength={13} value={friendCode} onChange={e => setFriendCode(e.target.value)} /></label>
          <button disabled={disabled}>{t('friends.add')}</button>
        </form>
        {!online.friends.length && <p className="muted">{t('friends.empty')}</p>}
        <ul className="list">{visibleFriends.map(friend => <li key={friend.id}>
          <strong>{friend.name}</strong><code>{friend.friendCode}</code>
          {friend.status === 'pending' && <span>{t('friends.pending')}</span>}
          {friend.status === 'accepted' && room && !room.game && <button disabled={disabled} onClick={async () => {
            if (await online.send('friend:invite', friend.id)) online.setNotice('INVITED');
          }}>{t('friends.invite')}</button>}
          <button className="secondary" disabled={disabled} onClick={() => void online.send('friend:remove', friend.id)}>{t('friends.remove')}</button>
          <button className="secondary" disabled={disabled} onClick={() => { if (window.confirm(t('friends.blockConfirm'))) void online.send('friend:block', friend.id); }}>{t('friends.block')}</button>
        </li>)}</ul>
      </section>
    </>}
  </>;
}
