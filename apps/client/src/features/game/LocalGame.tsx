import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { nameSchema, type GameAction } from '@laporte/contracts';
import { act, newGame, viewFor, type Game } from '@laporte/game-core';
import { GamePanel } from './GamePanel';

export function LocalGame({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation();
  const [names, setNames] = useState('');
  const [error, setError] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  function start() {
    const entries = names.split('\n').map(n => n.trim()).filter(Boolean);
    if (entries.length < 2 || entries.length > 10 || entries.some(n => !nameSchema.safeParse(n).success) ||
      new Set(entries.map(n => n.normalize('NFKC').toLocaleLowerCase())).size !== entries.length) {
      setError(true); return;
    }
    setError(false);
    setGame(newGame(entries.map((name, i) => ({ id: `local-${i}`, name }))));
  }
  if (!game) return <section className="panel">
    <h1>{t('local.title')}</h1>
    <label>{t('local.names')}<textarea value={names} maxLength={260} rows={8} onChange={e => setNames(e.target.value)} /></label>
    {error && <p role="alert" className="error">{t('local.invalid')}</p>}
    <div className="actions"><button onClick={start}>{t('local.start')}</button><button className="secondary" onClick={onLeave}>{t('app.back')}</button></div>
  </section>;
  const actor = game.phase === 'choosing' ? game.players.find(p => game.choices[p.id] === undefined)
    : game.phase === 'voting' ? game.players.find(p => p.id !== game.targetId && game.votes[p.id] === undefined) : undefined;
  const secret = !!actor;
  function action(value: GameAction) {
    setGame(act(game!, actor?.id ?? game!.players[0].id, game!.players[0].id, value));
    setUnlocked(false);
  }
  return <>
    <div className="actions game-exit-bar">
      <button className="secondary" onClick={() => { if (window.confirm(t('local.leaveConfirm'))) onLeave(); }}>{t('local.quit')}</button>
    </div>
    {secret && !unlocked ? <section className="panel handoff">
      <h1>{t('local.pass', { name: actor.name })}</h1><p>{t('local.handoff')}</p>
      <button onClick={() => setUnlocked(true)}>{t('local.ready')}</button>
    </section> : <GamePanel game={viewFor(game, actor?.id ?? game.players[0].id)} players={game.players}
      actorId={actor?.id ?? game.players[0].id} isHost local onAction={action} />}
  </>;
}
