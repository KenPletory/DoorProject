import { useTranslation } from 'react-i18next';
import { cards, type CardId } from '@laporte/content';
import type { GameAction, GameView, Player } from '@laporte/contracts';

type Props = {
  game: GameView; players: Player[]; actorId: string; isHost: boolean;
  disabled?: boolean; onAction: (action: GameAction) => void; local?: boolean;
};
export function GamePanel({ game, players, actorId, isHost, disabled, onAction, local }: Props) {
  const { t, i18n } = useTranslation();
  const card = cards[i18n.resolvedLanguage === 'en' ? 'en' : 'fr'][game.cardId as CardId];
  const target = players.find(p => p.id === game.targetId)!;
  const choosing = game.phase === 'choosing' && game.ownChoice === undefined;
  const voting = game.phase === 'voting' && actorId !== target.id && game.ownVote === undefined;
  return <section className="panel game">
    <p className="eyebrow">{t('game.round', { round: game.round })}</p>
    <h1>{t('game.target', { name: target.name })}</h1>
    <h2>{card.question}</h2>
    {game.phase === 'choosing' && <p>{t(choosing ? 'game.choosing' : 'game.choiceSaved')}</p>}
    {game.phase === 'voting' && <p>{t(actorId === target.id ? 'game.targetWait' : voting ? 'game.voting' : 'game.voteSaved', { name: target.name })}</p>}
    <div className="doors">{card.answers.map((answer, index) => {
      const canChoose = choosing || voting;
      return <button key={index} className={`door door-${index} ${game.answer === index ? 'revealed' : ''}`}
        disabled={disabled || !canChoose}
        onClick={() => onAction({ type: choosing ? 'choose' : 'vote', door: index })}>
        <img className="door-art" src={`./art/DOOR_${['red', 'bleu', 'green'][index]}.png`} alt="" draggable={false} />
        <small>{t('game.door', { number: index + 1 })}</small><strong>{answer}</strong>
      </button>;
    })}</div>
    {game.phase === 'choosing' && <p className="muted">{t('game.waitingChoices', { count: game.chosenIds.length, total: players.length })}</p>}
    {game.phase === 'debate' && <>
      <p className="note">{t('game.debate', { name: target.name })}</p>
      <p>{t('game.clue')}</p>
      {!local && game.ownChoice !== undefined && <p>{t('game.ownChoice', { number: game.ownChoice + 1 })}</p>}
      {isHost && <button disabled={disabled} onClick={() => onAction({ type: 'votePhase' })}>{t('game.votePhase')}</button>}
    </>}
    {game.phase === 'voting' && <p className="muted">{t('game.waitingVotes', { count: game.votedIds.length, total: players.length - 1 })}</p>}
    {game.phase === 'reveal' && <>
      <h2>{t('game.answer', { name: target.name, door: (game.answer ?? 0) + 1 })}</h2>
      <p>{t('game.explain')}</p>
      {isHost && <button disabled={disabled} onClick={() => onAction({ type: 'revealGroup' })}>{t('game.revealGroup')}</button>}
    </>}
    {['group', 'finished'].includes(game.phase) && <>
      <h2>{t(game.phase === 'finished' ? 'game.finished' : 'game.group')}</h2>
      <ul className="list">{players.map(p => <li key={p.id}>{t('game.playerChoice', { name: p.name, number: (game.choices?.[p.id] ?? 0) + 1 })}</li>)}</ul>
      {game.phase === 'group' && isHost && <div className="actions">
        <button disabled={disabled} onClick={() => onAction({ type: 'next' })}>{t('game.next')}</button>
        <button className="secondary" disabled={disabled} onClick={() => onAction({ type: 'finish' })}>{t('game.finish')}</button>
      </div>}
    </>}
    <h2>{t('game.scores')}</h2>
    <ul className="list">{[...players].sort((a, b) => game.scores[b.id] - game.scores[a.id]).map(p => <li key={p.id}>
      <strong>{p.name}</strong><span>{t('game.points', { count: game.scores[p.id] })}</span>
      {game.votes?.[p.id] !== undefined && <small>{t('game.vote', { number: game.votes[p.id] + 1 })}</small>}
    </li>)}</ul>
    <p className="muted">{t('game.rules')}</p>
  </section>;
}
