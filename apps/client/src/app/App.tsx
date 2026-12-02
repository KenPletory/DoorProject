import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { roomCodeSchema } from '@laporte/contracts';
import { LocalGame } from '../features/game/LocalGame';
import { Online } from '../features/online/Online';

const publicServer = import.meta.env.VITE_PUBLIC_SERVER_URL
  ? new URL(import.meta.env.VITE_PUBLIC_SERVER_URL).origin
  : '';

export function App() {
  const { t, i18n } = useTranslation();
  const [initialCode, setInitialCode] = useState(() => {
    const code = new URLSearchParams(location.search).get('salon');
    return location.protocol !== 'file:' && roomCodeSchema.safeParse(code).success ? code! : '';
  });
  const [page, setPage] = useState<'home' | 'local' | 'online'>(initialCode ? 'online' : 'home');
  const desktop = !!window.laPorteDesktop;
  const android = location.pathname === '/__laporte_android__/index.html';
  const defaultServer = desktop && publicServer ? publicServer
    : location.protocol === 'file:' || location.port === '5173' ? 'http://127.0.0.1:3001' : location.origin;
  const savedServer = android ? null : desktop
    ? localStorage.getItem('laporte.server.custom')
    : localStorage.getItem('laporte.server');
  const preferEmbedded = desktop && savedServer === 'desktop';
  const [endpoint, setEndpoint] = useState(initialCode ? location.origin : preferEmbedded ? defaultServer : savedServer ?? defaultServer);
  const [desktopServer, setDesktopServer] = useState<{
    available: boolean; localUrl: string; lanUrls: string[]; error: string;
  } | null>(null);
  const [draft, setDraft] = useState(endpoint);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    if (!window.laPorteDesktop) return;
    void window.laPorteDesktop.getServerInfo().then(info => {
      setDesktopServer(info);
      if ((preferEmbedded || (!publicServer && !savedServer)) && info.available && !initialCode) {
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
  const usingPublicServer = android || (desktop && !!publicServer && endpoint === publicServer);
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
            <div><button disabled={desktop && desktopServer === null} onClick={() => setPage('online')}>{t('app.online')}</button><p className="muted">{t(usingPublicServer ? 'app.onlinePublicHint' : desktop ? 'app.onlineDesktopHint' : 'app.onlineHint')}</p></div>
          </div>
        </section>
      </>}
      {page === 'local' && <LocalGame onLeave={() => setPage('home')} />}
      {page === 'online' && <Online key={endpoint} endpoint={endpoint} inviteBaseUrls={inviteBaseUrls}
        guestScope={usingEmbeddedServer ? 'desktop' : endpoint} initialCode={initialCode} onLeave={leaveOnline}
        onInviteServer={android ? undefined : (server, code) => { setInitialCode(code); applyServer(server); }}
        openGuestWindow={usingEmbeddedServer ? window.laPorteDesktop?.openGuestWindow : undefined} serverSettings={
        <div className="online-server">
          {usingPublicServer && <section className="server-card available">
            <strong>{t('settings.publicServer')}</strong>
            <p>{t('settings.publicServerHint')}</p>
          </section>}
          {desktop && !usingPublicServer && <section className={`server-card ${usingEmbeddedServer ? 'available' : ''}`}>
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
          {!android && <details className="server-settings">
            <summary>{t('settings.serverDetails')}</summary>
            <p className="muted">{t(usingPublicServer ? 'settings.publicServerSettingsHint' : desktop ? 'settings.desktopServerHint' : 'settings.serverHint')}</p>
            <form onSubmit={e => { e.preventDefault(); applyServer(); }}>
              <label>{t('settings.server')}<input type="url" required value={draft} onChange={e => setDraft(e.target.value)} /></label>
              {invalid && <p role="alert" className="error">{t('settings.invalid')}</p>}
              <button className="secondary">{t('settings.apply')}</button>
            </form>
            {desktop && publicServer && !usingPublicServer && <button className="secondary" onClick={() => {
              localStorage.removeItem('laporte.server.custom');
              setEndpoint(publicServer);
              setDraft(publicServer);
              setInvalid(false);
            }}>{t('settings.usePublicServer')}</button>}
            {usingPublicServer && desktopServer?.available && <button className="secondary" onClick={() => {
              applyServer(desktopServer.localUrl);
              localStorage.setItem('laporte.server.custom', 'desktop');
            }}>
              {t('settings.useLocalServer')}
            </button>}
          </details>}
        </div>
      } />}
    </main>
  </div>;
}
