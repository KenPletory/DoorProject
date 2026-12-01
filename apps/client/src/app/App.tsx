import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { roomCodeSchema } from '@laporte/contracts';
import { LocalGame } from '../features/game/LocalGame';
import { Online } from '../features/online/Online';

export function App() {
  const { t, i18n } = useTranslation();
  const [initialCode, setInitialCode] = useState(() => {
    const code = new URLSearchParams(location.search).get('salon');
    return location.protocol !== 'file:' && roomCodeSchema.safeParse(code).success ? code! : '';
  });
  const [page, setPage] = useState<'home' | 'local' | 'online'>(initialCode ? 'online' : 'home');
  const defaultServer = location.protocol === 'file:' || location.port === '5173' ? 'http://127.0.0.1:3001' : location.origin;
  const savedServer = window.laPorteDesktop
    ? localStorage.getItem('laporte.server.custom')
    : localStorage.getItem('laporte.server');
  const [endpoint, setEndpoint] = useState(initialCode ? location.origin : savedServer ?? defaultServer);
  const [desktopServer, setDesktopServer] = useState<{
    available: boolean; localUrl: string; lanUrls: string[]; error: string;
  } | null>(null);
  const [draft, setDraft] = useState(endpoint);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    if (!window.laPorteDesktop) return;
    void window.laPorteDesktop.getServerInfo().then(info => {
      setDesktopServer(info);
      if (!savedServer && info.available && !initialCode) {
        setEndpoint(info.localUrl);
        setDraft(info.localUrl);
      }
    }).catch(() => setDesktopServer({ available: false, localUrl: '', lanUrls: [], error: 'NETWORK' }));
  }, []);
  function applyServer(value = draft) {
    try {
      const url = new URL(value.trim());
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error();
      setEndpoint(url.origin); setDraft(url.origin); setInvalid(false);
      localStorage.setItem(window.laPorteDesktop ? 'laporte.server.custom' : 'laporte.server', url.origin);
    } catch { setInvalid(true); }
  }
  const usingEmbeddedServer = !!desktopServer?.available && endpoint === desktopServer.localUrl;
  const inviteBaseUrls = usingEmbeddedServer && desktopServer.lanUrls.length
    ? desktopServer.lanUrls
    : [endpoint];
  function leaveOnline() {
    if (initialCode) {
      const url = new URL(location.href);
      url.searchParams.delete('salon');
      history.replaceState(null, '', url.href);
      setInitialCode('');
    }
    setPage('home');
  }
  return <div className="shell">
    <header>
      <span className="brand"><span aria-hidden="true">▯</span> {t('app.name')}</span>
      <label className="language">{t('app.language')}<select value={i18n.resolvedLanguage} onChange={e => void i18n.changeLanguage(e.target.value)}>
        <option value="fr">{t('app.french')}</option><option value="en">{t('app.english')}</option>
      </select></label>
    </header>
    <main>
      {page === 'home' && <>
        <section className="panel hero"><p className="eyebrow">{t('app.guest')}</p><h1>{t('app.tagline')}</h1>
          <div className="hero-doors" aria-hidden="true">{['red', 'bleu', 'green'].map(color => <img key={color} src={`./art/DOOR_${color}.png`} alt="" />)}</div>
          <div className="columns">
            <div><button onClick={() => setPage('local')}>{t('app.local')}</button><p className="muted">{t('app.localHint')}</p></div>
            <div><button disabled={!!window.laPorteDesktop && desktopServer === null} onClick={() => setPage('online')}>{t('app.online')}</button><p className="muted">{t(window.laPorteDesktop ? 'app.onlineDesktopHint' : 'app.onlineHint')}</p></div>
          </div>
        </section>
      </>}
      {page === 'local' && <LocalGame onLeave={() => setPage('home')} />}
      {page === 'online' && <Online key={endpoint} endpoint={endpoint} inviteBaseUrls={inviteBaseUrls}
        guestScope={usingEmbeddedServer ? 'desktop' : endpoint} initialCode={initialCode} onLeave={leaveOnline}
        onInviteServer={(server, code) => { setInitialCode(code); applyServer(server); }}
        openGuestWindow={usingEmbeddedServer ? window.laPorteDesktop?.openGuestWindow : undefined} serverSettings={
        <div className="online-server">
          {window.laPorteDesktop && <section className={`server-card ${usingEmbeddedServer ? 'available' : ''}`}>
            <strong>{t(usingEmbeddedServer ? 'settings.hostingHere' : desktopServer?.available ? 'settings.otherServer' : 'settings.hostingUnavailable')}</strong>
            {usingEmbeddedServer ? <>
              <p>{t('settings.hostingInstructions')}</p>
              <ul>{(desktopServer.lanUrls.length ? desktopServer.lanUrls : [desktopServer.localUrl]).map(url => <li key={url}><code>{url}</code></li>)}</ul>
              {!desktopServer.lanUrls.length && <p className="muted">{t('settings.noLanAddress')}</p>}
            </> : desktopServer?.available ? <button className="secondary" onClick={() => {
              localStorage.removeItem('laporte.server.custom');
              setEndpoint(desktopServer.localUrl);
              setDraft(desktopServer.localUrl);
              setInvalid(false);
            }}>{t('settings.useLocalServer')}</button>
              : <p>{t('settings.hostingError', { code: desktopServer?.error || 'NETWORK' })}</p>}
          </section>}
          <details className="server-settings">
            <summary>{t('settings.serverDetails')}</summary>
            <p className="muted">{t(window.laPorteDesktop ? 'settings.desktopServerHint' : 'settings.serverHint')}</p>
            <form onSubmit={e => { e.preventDefault(); applyServer(); }}>
              <label>{t('settings.server')}<input type="url" required value={draft} onChange={e => setDraft(e.target.value)} /></label>
              {invalid && <p role="alert" className="error">{t('settings.invalid')}</p>}
              <button className="secondary">{t('settings.apply')}</button>
            </form>
          </details>
        </div>
      } />}
    </main>
  </div>;
}
