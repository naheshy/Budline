import { getClan } from '../data/clans'
import { BHAIRAVA } from '../data/demons'
import { getLocation } from '../data/locations'
import { forgeCost } from '../game/abilities'
import { combatPreview } from '../game/selectors'
import type { GameAction, GameState } from '../game/types'
import { haptic } from '../telegram/webapp'
import { BoardMap } from './BoardMap'
import { CharacterCard } from './CharacterCard'
import { RisoTitle } from './Riso'

interface Props {
  state: GameState
  dispatch: (action: GameAction) => void
  onNewGame: () => void
}

/** Экран 2: ресурсы, карта, рука и кнопка хода. */
export function GameBoard({ state, dispatch, onNewGame }: Props) {
  const player = state.players[state.currentPlayerIndex]
  const clan = getClan(player.clanId)
  const location = getLocation(player.locationId)
  const rival = state.players.find((item) => item.id !== player.id)
  const canAct = !player.isAi && !state.pendingEvent && !state.combat && !state.omenNote
  const reachable =
    canAct &&
    state.turn.movesLeft > 0 &&
    (!clan.moveCostsAction || state.turn.actionsLeft > 0 || player.moveIgnoresAction)
      ? location.neighbors
      : []
  const demonHere = state.demon?.locationId === player.locationId
  const preview = combatPreview(state, player)
  const sealCost = forgeCost(state, player)

  return (
    <section className="screen board-screen">
      <header className="board-head">
        <div>
          <p className="eyebrow">круг {state.round} / {state.maxRounds}</p>
          <RisoTitle text="Жёлтый обет" as="h2" />
        </div>
        <button type="button" className="btn tiny" onClick={onNewGame}>
          Новая игра
        </button>
      </header>

      <div className="turn-strip">
        <strong>
          {player.isAi ? 'Ход соперника' : `Ход: ${player.name}`} · {clan.name}
        </strong>
        <span>
          шаги {state.turn.movesLeft} · действия {state.turn.actionsLeft}
        </span>
      </div>

      <div className="resources" aria-label="Ресурсы">
        <div>
          <em>Мантры</em>
          <b>{player.mantras}</b>
        </div>
        <div>
          <em>Печати</em>
          <b>{player.seals}</b>
        </div>
        <div>
          <em>Карты</em>
          <b>
            {player.hand.length}/{clan.handLimit}
          </b>
        </div>
        <div>
          <em>Обеты</em>
          <b>{player.vows}</b>
        </div>
      </div>

      <CharacterCard state={state} player={player} dispatch={dispatch} />

      {rival ? (
        <p className="rival-line">
          {rival.name} · {getClan(rival.clanId).name}: {rival.mantras} мантр,{' '}
          {rival.seals} печатей, обеты {rival.vows}
        </p>
      ) : null}

      <BoardMap
        players={state.players}
        currentId={player.id}
        demon={state.demon}
        reachable={reachable}
        onMove={(locationId) => {
          haptic('light')
          dispatch({ type: 'MOVE', locationId })
        }}
      />

      <div className="place-card">
        <strong>{location.name}</strong>
        <p>{location.visitText}</p>
        {state.demon ? (
          <p className="demon-line">
            На карте: {BHAIRAVA.name}
            {demonHere ? ' — он здесь.' : ` — клетка «${getLocation(state.demon.locationId).name}».`}
          </p>
        ) : (
          <p className="muted">Прообраз ещё не явился. Его приносит карта события.</p>
        )}
      </div>

      {player.hand.length > 0 ? (
        <div className="hand">
          {player.hand.map((card) => (
            <button
              key={card.id}
              type="button"
              className="hand-card"
              disabled={!canAct || state.turn.playedThisTurn || state.turn.actionsLeft <= 0}
              onClick={() => {
                haptic('light')
                dispatch({ type: 'PLAY_CARD', cardId: card.id })
              }}
            >
              <b>{card.title}</b>
              <span>{card.text}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="action-grid">
        <button
          type="button"
          className="btn"
          disabled={!canAct || state.turn.actionsLeft <= 0}
          onClick={() => {
            haptic('light')
            dispatch({ type: 'RECITE' })
          }}
        >
          Читать мантры
        </button>
        <button
          type="button"
          className="btn"
          disabled={!canAct || state.turn.actionsLeft <= 0 || player.mantras < sealCost}
          onClick={() => {
            haptic('light')
            dispatch({ type: 'FORGE_SEAL' })
          }}
        >
          Ковать печать
        </button>
        <button
          type="button"
          className="btn"
          disabled={!canAct || state.turn.actionsLeft <= 0 || state.turn.drawnThisTurn}
          onClick={() => {
            haptic('medium')
            dispatch({ type: 'DRAW_EVENT' })
          }}
        >
          Взять событие
        </button>
        {clan.hasDebate ? (
          <button
            type="button"
            className="btn saffron"
            disabled={!canAct || state.turn.actionsLeft <= 0 || player.debated}
            onClick={() => {
              haptic('light')
              dispatch({ type: 'DEBATE' })
            }}
          >
            Вести дебаты
          </button>
        ) : null}
        {clan.hasForbiddenSeal ? (
          <button
            type="button"
            className="btn saffron"
            disabled={!canAct || state.turn.actionsLeft <= 0 || player.forbiddenUsed}
            onClick={() => {
              haptic('medium')
              dispatch({ type: 'FORBIDDEN_SEAL' })
            }}
          >
            Запретная печать
          </button>
        ) : null}
        <button
          type="button"
          className="btn danger"
          disabled={!canAct || !demonHere}
          onClick={() => {
            haptic('medium')
            dispatch({ type: 'START_COMBAT' })
          }}
        >
          Песня-мантра
        </button>
      </div>

      <button
        type="button"
        className="btn primary turn-btn"
        disabled={!canAct}
        onClick={() => {
          haptic('medium')
          dispatch({ type: 'END_TURN' })
        }}
      >
        Завершить ход
      </button>

      <ol className="log">
        {state.log.slice(-5).map((entry) => (
          <li key={entry.id}>{entry.text}</li>
        ))}
      </ol>

      {state.omenNote ? (
        <div className="overlay">
          <article className="event-card">
            <p className="eyebrow">знамение</p>
            <h3 data-text="Знамение">Знамение</h3>
            <p>{state.omenNote}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                haptic('select')
                dispatch({ type: 'DISMISS_OMEN' })
              }}
            >
              Понятно
            </button>
          </article>
        </div>
      ) : null}

      {state.pendingEvent ? (
        <div className="overlay">
          <article className={state.pendingEvent.kind === 'bhairava' ? 'event-card demon' : 'event-card'}>
            <p className="eyebrow">
              {state.pendingEvent.deck === 'bon' ? 'колода Бон' : 'карта события'}
            </p>
            <h3 data-text={state.pendingEvent.title}>{state.pendingEvent.title}</h3>
            <p>{state.pendingEvent.text}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                haptic(state.pendingEvent?.kind === 'bhairava' ? 'error' : 'success')
                dispatch({ type: 'DISMISS_EVENT' })
              }}
            >
              {state.pendingEvent.kind === 'bhairava' ? 'Встретить прообраз' : 'В руку'}
            </button>
          </article>
        </div>
      ) : null}

      {state.combat ? (
        <div className="overlay">
          <article className="event-card demon">
            <p className="eyebrow">запечатывание</p>
            <h3 data-text={BHAIRAVA.name}>{BHAIRAVA.name}</h3>
            <p>{BHAIRAVA.description}</p>
            <p>
              Нужно силы печатей: <b>{preview.need}</b>. Песня-мантра стоит{' '}
              <b>{preview.mantraCost}</b> мантры.
            </p>
            <label className="seal-pick">
              Потратить печатей
              <input
                type="range"
                min={0}
                max={player.seals}
                value={state.combat.sealsToSpend}
                onChange={(event) =>
                  dispatch({
                    type: 'SET_COMBAT_SEALS',
                    seals: Number(event.target.value),
                  })
                }
              />
              <b>{state.combat.sealsToSpend}</b>
            </label>
            <div className="overlay-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => dispatch({ type: 'CANCEL_COMBAT' })}
              >
                Отступить
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  haptic('medium')
                  dispatch({ type: 'RESOLVE_COMBAT' })
                }}
              >
                Запечатать
              </button>
            </div>
          </article>
        </div>
      ) : null}

      {state.screen === 'gameOver' ? (
        <div className="overlay">
          <article className="event-card">
            <p className="eyebrow">обет закрыт</p>
            <h3>
              {state.players.find((item) => item.id === state.winnerId)?.name ?? 'Паломник'}{' '}
              завершает путь
            </h3>
            <button type="button" className="btn primary" onClick={onNewGame}>
              Новая игра
            </button>
          </article>
        </div>
      ) : null}
    </section>
  )
}
