import { getClan } from '../data/clans'
import { getCharacter } from '../data/characters'
import { getLocation } from '../data/locations'
import {
  DEBATE_DEFENSE,
  DEBATE_MANTRAS,
  FORBIDDEN_FAIL_MANTRAS,
  FORBIDDEN_REWARD_MANTRAS,
  FORBIDDEN_REWARD_SEALS,
  RECITE_GAIN,
  VOWS_TO_WIN,
} from './constants'
import { applyAbility, forgeCost } from './abilities'
import { canSeal, requiredSealPower, songMantraCost } from './combat'
import {
  beginTurn,
  createSetupState,
  drawCardIntoHand,
  pushLog,
  startGame,
} from './createGame'
import { nextRandom } from './rng'
import type { EventCard, GameAction, GameState, PlayerState } from './types'

function current(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex]
}

function patchPlayer(
  state: GameState,
  patch: Partial<PlayerState> | ((player: PlayerState) => PlayerState),
): GameState {
  const index = state.currentPlayerIndex
  return {
    ...state,
    players: state.players.map((player, i) => {
      if (i !== index) {
        return player
      }
      return typeof patch === 'function' ? patch(player) : { ...player, ...patch }
    }),
  }
}

function spendAction(state: GameState): GameState | null {
  if (state.turn.actionsLeft <= 0) {
    return null
  }
  return {
    ...state,
    turn: { ...state.turn, actionsLeft: state.turn.actionsLeft - 1 },
  }
}

function applyCardEffect(state: GameState, card: EventCard): GameState {
  const effect = card.effect
  if (effect.kind === 'gain') {
    return patchPlayer(state, (player) => ({
      ...player,
      mantras: Math.max(0, player.mantras + (effect.mantras ?? 0)),
      seals: Math.max(0, player.seals + (effect.seals ?? 0)),
    }))
  }
  if (effect.kind === 'lose') {
    return patchPlayer(state, (player) => ({
      ...player,
      mantras: Math.max(0, player.mantras - (effect.mantras ?? 0)),
      seals: Math.max(0, player.seals - (effect.seals ?? 0)),
    }))
  }
  if (effect.kind === 'extraMove') {
    return {
      ...state,
      turn: { ...state.turn, movesLeft: state.turn.movesLeft + 1 },
    }
  }
  if (effect.kind === 'ward') {
    return patchPlayer(state, (player) => ({
      ...player,
      defenseWard: player.defenseWard + effect.defense,
    }))
  }
  if (effect.kind === 'drawAgain') {
    return drawCardIntoHand(state, state.currentPlayerIndex)
  }
  return state
}

function checkWinner(state: GameState): GameState {
  const winner = state.players.find((player) => player.vows >= VOWS_TO_WIN)
  if (winner) {
    return pushLog(
      { ...state, screen: 'gameOver', winnerId: winner.id, combat: null },
      `${winner.name} исполняет Жёлтый обет.`,
    )
  }
  if (state.round > state.maxRounds) {
    const ranked = [...state.players].sort((a, b) => {
      if (b.vows !== a.vows) return b.vows - a.vows
      if (b.seals !== a.seals) return b.seals - a.seals
      return b.mantras - a.mantras
    })
    return pushLog(
      { ...state, screen: 'gameOver', winnerId: ranked[0].id, combat: null },
      `Круги исчерпаны. Ведёт ${ranked[0].name}.`,
    )
  }
  return state
}

function finishTurn(state: GameState): GameState {
  const nextIndex = (state.currentPlayerIndex + 1) % state.players.length
  const nextRound = nextIndex === 0 ? state.round + 1 : state.round
  let next: GameState = {
    ...state,
    currentPlayerIndex: nextIndex,
    round: nextRound,
    pendingEvent: null,
    combat: null,
    omenNote: null,
  }
  next = checkWinner(next)
  if (next.screen === 'gameOver') {
    return next
  }
  return beginTurn(next)
}

/** Единственная точка изменения правил. UI только шлёт действия. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === 'RESET') {
    return createSetupState()
  }

  if (state.screen === 'setup') {
    if (action.type === 'SET_MODE') {
      return { ...state, mode: action.mode }
    }
    if (action.type === 'HIGHLIGHT_CHARACTER') {
      const character = getCharacter(action.characterId)
      if (!character) {
        return state
      }
      // Клан игрока следует за выбранным персонажем.
      return {
        ...state,
        pendingCharacterId: character.id,
        pendingClanId: character.clanId,
      }
    }
    if (action.type === 'START_GAME') {
      if (!state.pendingCharacterId) {
        return state
      }
      return startGame(state)
    }
    return state
  }

  if (state.screen !== 'playing') {
    return state
  }

  if (state.pendingEvent && action.type !== 'DISMISS_EVENT') {
    return state
  }

  if (state.omenNote && action.type !== 'DISMISS_OMEN') {
    return state
  }

  const player = current(state)
  const clan = getClan(player.clanId)

  switch (action.type) {
    case 'DISMISS_EVENT': {
      if (!state.pendingEvent) {
        return state
      }
      const card = state.pendingEvent
      let next: GameState = { ...state, pendingEvent: null }
      if (card.kind === 'bhairava') {
        return pushLog(next, 'Прообраз остаётся на клетке. Его нужно запечатать.')
      }
      return pushLog(next, `Карта «${card.title}» уходит в руку.`)
    }

    case 'DISMISS_OMEN': {
      if (!state.omenNote) {
        return state
      }
      return { ...state, omenNote: null }
    }

    case 'USE_ABILITY':
      return applyAbility(state)

    case 'RECITE': {
      const ready = spendAction(state)
      if (!ready) return state
      return pushLog(
        patchPlayer(ready, { mantras: player.mantras + RECITE_GAIN }),
        `${player.name} читает мантры: +${RECITE_GAIN}.`,
      )
    }

    case 'FORGE_SEAL': {
      const cost = forgeCost(state, player)
      if (player.mantras < cost) return state
      const ready = spendAction(state)
      if (!ready) return state
      return pushLog(
        patchPlayer(ready, {
          mantras: player.mantras - cost,
          seals: player.seals + 1,
          forgeDiscount: false,
        }),
        `${player.name} куёт печать.`,
      )
    }

    case 'DEBATE': {
      if (!clan.hasDebate || player.debated) return state
      const ready = spendAction(state)
      if (!ready) return state
      return pushLog(
        patchPlayer(ready, {
          mantras: player.mantras + DEBATE_MANTRAS,
          debated: true,
          defenseWard: player.defenseWard + DEBATE_DEFENSE,
        }),
        `${player.name} ведёт дебаты: +${DEBATE_MANTRAS} мантры и защита.`,
      )
    }

    case 'FORBIDDEN_SEAL': {
      if (!clan.hasForbiddenSeal || player.forbiddenUsed) return state
      const ready = spendAction(state)
      if (!ready) return state
      const rolled = nextRandom(ready.rngSeed)
      // Мягкий слог снижает порог удачи старого перевода.
      const threshold = player.softForbidden ? 0.25 : 0.45
      const success = rolled.value >= threshold
      const withSeed = { ...ready, rngSeed: rolled.seed }
      if (success) {
        return pushLog(
          patchPlayer(withSeed, {
            seals: player.seals + FORBIDDEN_REWARD_SEALS,
            mantras: player.mantras + FORBIDDEN_REWARD_MANTRAS,
            forbiddenUsed: true,
            forbiddenFailed: false,
            softForbidden: false,
            keepActionOnFail: false,
          }),
          `${player.name} открывает старый перевод: сила пришла.`,
        )
      }
      const kept = player.keepActionOnFail
      return pushLog(
        patchPlayer(
          {
            ...withSeed,
            turn: kept
              ? { ...withSeed.turn, actionsLeft: 1 }
              : { ...withSeed.turn, actionsLeft: 0, movesLeft: 0 },
          },
          {
            mantras: Math.max(0, player.mantras - FORBIDDEN_FAIL_MANTRAS),
            forbiddenUsed: true,
            forbiddenFailed: true,
            softForbidden: false,
            keepActionOnFail: false,
          },
        ),
        kept
          ? `${player.name} срывает перевод, но удерживает один слог.`
          : `${player.name} срывает перевод и теряет остаток хода.`,
      )
    }

    case 'MOVE': {
      if (state.combat) return state
      if (state.turn.movesLeft <= 0) return state
      const here = getLocation(player.locationId)
      if (!here.neighbors.includes(action.locationId)) return state
      let next = state
      const freeStep = clan.moveCostsAction && player.moveIgnoresAction
      if (clan.moveCostsAction && !freeStep) {
        const paid = spendAction(state)
        if (!paid) return state
        next = paid
      }
      next = {
        ...next,
        turn: { ...next.turn, movesLeft: next.turn.movesLeft - 1 },
      }
      next = patchPlayer(next, {
        locationId: action.locationId,
        moveIgnoresAction: false,
      })

      if (clan.moveSealRisk > 0 && !player.safeMove) {
        const rolled = nextRandom(next.rngSeed)
        next = { ...next, rngSeed: rolled.seed }
        const mover = current(next)
        if (rolled.value < clan.moveSealRisk && mover.seals > 0) {
          next = patchPlayer(next, { seals: mover.seals - 1 })
          next = pushLog(next, `${player.name} на скорости теряет печать.`)
        }
      } else if (player.safeMove) {
        next = patchPlayer(next, { safeMove: false })
        next = pushLog(next, `${player.name} проходит шаг без срыва печати.`)
      }

      const dest = getLocation(action.locationId)
      next = pushLog(next, `${player.name} идёт в «${dest.name}». ${dest.visitText}`)

      if (dest.kind === 'shrine') {
        next = patchPlayer(next, (item) => ({ ...item, mantras: item.mantras + 1 }))
        next = pushLog(next, 'У ступы звучит короткая песнь: +1 мантра.')
      }
      return next
    }

    case 'DRAW_EVENT': {
      if (state.turn.drawnThisTurn) return state
      const ready = spendAction(state)
      if (!ready) return state
      return drawCardIntoHand(
        { ...ready, turn: { ...ready.turn, drawnThisTurn: true } },
        state.currentPlayerIndex,
      )
    }

    case 'PLAY_CARD': {
      if (state.turn.playedThisTurn) return state
      const card = player.hand.find((item) => item.id === action.cardId)
      if (!card) return state
      const ready = spendAction(state)
      if (!ready) return state
      const discardKey = card.deck === 'bon' ? 'bonDiscard' : 'sharedDiscard'
      let next: GameState = patchPlayer(ready, {
        hand: player.hand.filter((item) => item.id !== card.id),
      })
      next = {
        ...next,
        [discardKey]: [...next[discardKey], card],
        turn: { ...next.turn, playedThisTurn: true },
      }
      next = applyCardEffect(next, card)
      return pushLog(next, `${player.name} разыгрывает «${card.title}». ${card.text}`)
    }

    case 'START_COMBAT': {
      if (!state.demon || state.demon.locationId !== player.locationId) return state
      const need = requiredSealPower(state, player)
      return {
        ...state,
        combat: {
          demonId: state.demon.demonId,
          sealsToSpend: Math.min(player.seals, Math.max(need, 1)),
        },
      }
    }

    case 'SET_COMBAT_SEALS': {
      if (!state.combat) return state
      const seals = Math.max(0, Math.min(player.seals, action.seals))
      return { ...state, combat: { ...state.combat, sealsToSpend: seals } }
    }

    case 'CANCEL_COMBAT': {
      return { ...state, combat: null }
    }

    case 'RESOLVE_COMBAT': {
      if (!state.combat || !state.demon) return state
      const seals = state.combat.sealsToSpend
      const cost = songMantraCost(state)
      if (player.mantras < cost || player.seals < seals) {
        return pushLog(state, 'Не хватает мантр для песни или печатей для узла.')
      }
      const success = canSeal(state, player, seals)
      let next = patchPlayer(state, {
        mantras: player.mantras - cost,
        seals: player.seals - seals,
        weakSpot: 0,
      })
      next = { ...next, combat: null }
      if (success) {
        next = patchPlayer(next, (item) => ({ ...item, vows: item.vows + 1 }))
        next = {
          ...next,
          demon: null,
        }
        next = pushLog(
          next,
          `${player.name} поёт песню-мантру и запечатывает прообраз Бхайравы.`,
        )
        return checkWinner(next)
      }
      return pushLog(
        next,
        `${player.name} не удержал узел: печати и песнь потрачены, прообраз свободен.`,
      )
    }

    case 'END_TURN': {
      if (state.combat) return state
      return finishTurn(state)
    }

    default:
      return state
  }
}
