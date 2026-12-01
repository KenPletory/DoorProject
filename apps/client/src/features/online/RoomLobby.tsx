import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoomView } from '@laporte/contracts';

type Props = {
  room: RoomView;
  playerId: string;
  inviteBaseUrls: string[];
  disabled: boolean;
  onReady: (ready: boolean) => void;
  onStart: () => void;
  onKick: (id: string) => void;
};

export function RoomLobby({ room, playerId, inviteBaseUrls, disabled, onReady, onStart, onKick }: Props) {
  const { t } = useTranslation();
  const [copyStatus, setCopyStatus] = useState('');
  const [selectedBaseUrl, setSelectedBaseUrl] = useState(inviteBaseUrls[0]);
  useEffect(() => {
    if (!inviteBaseUrls.includes(selectedBaseUrl)) setSelectedBaseUrl(inviteBaseUrls[0]);
  }, [inviteBaseUrls, selectedBaseUrl]);
  const isHost = room.hostId === playerId;
  const me = room.players.find(player => player.id === playerId);
  const host = room.players.find(player => player.id === room.hostId);
  const canStart = room.players.length >= 2 && room.players.every(player => player.connected && player.ready);
  const url = new URL(selectedBaseUrl);
  const localOnly = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  url.searchParams.set('salon', room.code);
  const invitation = url.toString();

  async function copy(value: string, success: string) {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(value);
        setCopyStatus(success);
        return;
      }
    } catch {
      // The async clipboard may be denied by the browser.
    }
    // HTTP on the local network is not a secure context on most browsers.
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.readOnly = true;
    field.className = 'clipboard-field';
    document.body.append(field);
    field.select();
    try {
      setCopyStatus(document.execCommand('copy') ? success : 'rooms.copyUnavailable');
    } catch {
      setCopyStatus('rooms.copyUnavailable');
    } finally {
      field.remove();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
  }

  return <section className="panel lobby" aria-labelledby="room-title">
    <p className="eyebrow">{t(room.game ? 'rooms.inGame' : 'rooms.lobby')} · {t(`rooms.${room.visibility}`)}</p>
    <h1 id="room-title">{room.name}</h1>
    <p>{isHost ? t('rooms.youHost') : t('rooms.hostName', { name: host?.name })}</p>
    {!room.game && <section className="lobby-invite">
      <label htmlFor="lobby-code">{t('rooms.code')}</label>
      <input id="lobby-code" className="lobby-code" value={room.code} readOnly onFocus={e => e.currentTarget.select()} />
      <p>{t('rooms.shareHint')}</p>
      <div className="actions">
        <button type="button" onClick={() => void copy(room.code, 'rooms.codeCopied')}>{t('rooms.copyCode')}</button>
      {!localOnly && <button type="button" className="secondary" onClick={() => void copy(invitation, 'rooms.linkCopied')}>{t('rooms.copyLink')}</button>}
      </div>
      {inviteBaseUrls.length > 1 && <label>{t('rooms.networkAddress')}
        <select value={selectedBaseUrl} onChange={event => setSelectedBaseUrl(event.target.value)}>
          {inviteBaseUrls.map(address => <option value={address} key={address}>{address}</option>)}
        </select>
      </label>}
      {localOnly ? <p className="muted">{t('rooms.localServerHint')}</p> : <details>
        <summary>{t('rooms.showLink')}</summary>
        <label>{t('rooms.inviteLink')}<input value={invitation} readOnly onFocus={e => e.currentTarget.select()} /></label>
      </details>}
      <p className="lobby-copy-status" role="status">{copyStatus && t(copyStatus)}</p>
    </section>}
    <h2>{t('rooms.roster')}</h2>
    <p className="muted" role="status">{t('rooms.players', { count: room.count, capacity: room.capacity })}</p>
    <ul className="lobby-roster">
      {room.players.map(player => <li key={player.id}>
        <span className="lobby-avatar" aria-hidden="true">{Array.from(player.name)[0]?.toLocaleUpperCase()}</span>
        <div className="lobby-player">
          <strong>{player.name}</strong>
          <div className="lobby-badges">
            {player.id === room.hostId && <span className="lobby-badge host">{t('rooms.host')}</span>}
            {player.id === playerId && <span className="lobby-badge">{t('rooms.you')}</span>}
            <span className={`lobby-badge ${player.connected && (room.game || player.ready) ? 'ready' : ''}`}>
              {t(!player.connected ? 'rooms.offline' : room.game ? 'app.connected' : player.ready ? 'rooms.playerReady' : 'rooms.playerWaiting')}
            </span>
          </div>
        </div>
        {isHost && player.id !== playerId && <button type="button" className="secondary lobby-kick" disabled={disabled} onClick={() => onKick(player.id)}>{t('rooms.kick')}</button>}
      </li>)}
    </ul>
    {!room.game && <>
      <p className="muted">{t(room.count < 2 ? 'rooms.needPlayers' : !canStart ? 'rooms.needReady' : isHost ? 'rooms.canStart' : 'rooms.waitForHost')}</p>
      <div className="actions">
        <button type="button" className={me?.ready ? 'secondary' : ''} disabled={disabled} onClick={() => onReady(!me?.ready)}>
          {t(me?.ready ? 'rooms.notReady' : 'rooms.ready')}
        </button>
        {isHost && <button type="button" disabled={disabled || !canStart} onClick={onStart}>{t('rooms.start')}</button>}
      </div>
    </>}
  </section>;
}
