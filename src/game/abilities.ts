import { getCharacter } from '../data/characters'
import { getClan } from '../data/clans'
import { FORGE_COST } from './constants'
import { drawCardIntoHand, peekDeckTop, pushLog } from './createGame'
import type { GameState, PlayerState } from './types'

function current(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex]
}

function patchCurrent(state: GameState, patch: Partial<PlayerState>): GameState {
  const index = state.currentPlayerIndex
  return {
    ...state,
    players: state.players.map((player, i) =>
      i === index ? { ...player, ...patch } : player,
    ),
  }
}

/** Цена ковки: тихая кузня снижает её, пока в этот ход не шагали. */
export function forgeCost(state: GameState, player: PlayerState): number {
  const clan = getClan(player.clanId)
  if (player.forgeDiscount && state.turn.movesLeft === clan.movesPerTurn) {
    return FORGE_COST - 1
  }
  return FORGE_COST
}

/** Можно ли сейчас нажать умение персонажа. */
export function canUseAbility(state: GameState): boolean {
  if (state.screen !== 'playing' || state.pendingEvent || state.combat || state.omenNote) {
    return false
  }
  const player = current(state)
  const character = getCharacter(player.characterId)
  if (!character || player.abilityUsed) {
    return false
  }
  const clan = getClan(player.clanId)

  switch (character.abilityId) {
    case 'ironStep':
      return clan.moveCostsAction && state.turn.movesLeft > 0 && !player.moveIgnoresAction
    case 'lampCircle':
    case 'bloodLoan':
    case 'marginPeek':
    case 'djinnInterview':
    case 'lakeMirror':
      return state.turn.actionsLeft > 0
    case 'quietForge':
      return state.turn.movesLeft === clan.movesPerTurn && !player.forgeDiscount
    case 'windTrace':
      return state.turn.movesLeft > 0 && !player.safeMove
    case 'pathEcho':
      return state.turn.movesLeft < clan.movesPerTurn
    case 'rewriteShelf':
      return player.hand.length > 0 && state.turn.actionsLeft > 0
    case 'rereadTerma':
      return player.forbiddenFailed && state.turn.actionsLeft > 0
    case 'softSyllable':
      return clan.hasForbiddenSeal && !player.forbiddenUsed && !player.softForbidden
    case 'keepSyllable':
      return clan.hasForbiddenSeal && !player.forbiddenUsed && !player.keepActionOnFail
    case 'callSpirits':
      return clan.usesBonDeck && !state.turn.drawnThisTurn && !player.forceBonDraw
    case 'drumPact':
      return (
        state.turn.actionsLeft > 0 && player.hand.some((card) => card.deck === 'bon')
      )
    default:
      return false
  }
}

function spend(state: GameState): GameState | null {
  if (state.turn.actionsLeft <= 0) {
    return null
  }
  return {
    ...state,
    turn: { ...state.turn, actionsLeft: state.turn.actionsLeft - 1 },
  }
}

function markUsed(state: GameState): GameState {
  return patchCurrent(state, { abilityUsed: true })
}

/** Применяет умение текущего персонажа. Без эффекта состояние не меняется. */
export function applyAbility(state: GameState): GameState {
  if (!canUseAbility(state)) {
    return state
  }
  const player = current(state)
  const character = getCharacter(player.characterId)
  if (!character) {
    return state
  }

  switch (character.abilityId) {
    case 'ironStep':
      return pushLog(
        markUsed(patchCurrent(state, { moveIgnoresAction: true })),
        `${player.name}: уставной шаг. Следующее перемещение не тратит действие.`,
      )
    case 'lampCircle': {
      const ready = spend(state)
      if (!ready) return state
      return pushLog(
        markUsed(patchCurrent(ready, { defenseWard: player.defenseWard + 2 })),
        `${player.name} замыкает круг лампы: +2 к защите.`,
      )
    }
    case 'quietForge':
      return pushLog(
        markUsed(patchCurrent(state, { forgeDiscount: true })),
        `${player.name} готовит тихую кузню: печать стоит на 1 мантру меньше.`,
      )
    case 'djinnInterview': {
      const ready = spend(state)
      if (!ready) return state
      const peeked = peekDeckTop(ready, 'shared')
      const demonHere = Boolean(
        peeked.state.demon && peeked.state.demon.locationId === player.locationId,
      )
      const title = peeked.card?.title ?? 'колода молчит'
      const weak = demonHere ? 1 : 0
      const note = demonHere
        ? `Допрос: следующая карта — «${title}». У прообраза найдено слабое место: сила узла ниже на 1.`
        : `Допрос: следующая карта — «${title}».`
      return pushLog(
        markUsed(
          patchCurrent(
            { ...peeked.state, omenNote: note },
            { weakSpot: player.weakSpot + weak },
          ),
        ),
        `${player.name} допрашивает знамение.`,
      )
    }
    case 'windTrace':
      return pushLog(
        markUsed(patchCurrent(state, { safeMove: true })),
        `${player.name} оставляет след ветра: следующий шаг не сорвёт печать.`,
      )
    case 'pathEcho':
      return pushLog(
        markUsed(patchCurrent(state, { mantras: player.mantras + 2 })),
        `${player.name} ловит эхо тропы: +2 мантры.`,
      )
    case 'rewriteShelf': {
      const ready = spend(state)
      if (!ready) return state
      const card = player.hand[0]
      const discardKey = card.deck === 'bon' ? 'bonDiscard' : 'sharedDiscard'
      let next = patchCurrent(ready, {
        hand: player.hand.filter((item) => item.id !== card.id),
      })
      next = {
        ...next,
        [discardKey]: [...next[discardKey], card],
      }
      next = markUsed(next)
      next = pushLog(next, `${player.name} снимает с полки «${card.title}».`)
      return drawCardIntoHand(next, state.currentPlayerIndex)
    }
    case 'bloodLoan': {
      const ready = spend(state)
      if (!ready) return state
      return pushLog(
        markUsed(patchCurrent(ready, { mantras: player.mantras + 2 })),
        `${player.name} берёт родовую ссуду: +2 мантры.`,
      )
    }
    case 'marginPeek': {
      const ready = spend(state)
      if (!ready) return state
      const peeked = peekDeckTop(ready, 'shared')
      const title = peeked.card?.title ?? 'поля пусты'
      return pushLog(
        markUsed({
          ...peeked.state,
          omenNote: `На полях рукописи: следующая карта — «${title}».`,
        }),
        `${player.name} читает поля рукописи.`,
      )
    }
    case 'rereadTerma':
      return pushLog(
        markUsed(
          patchCurrent(state, {
            forbiddenUsed: false,
            forbiddenFailed: false,
          }),
        ),
        `${player.name} перечитывает терму: запретную печать можно открыть снова.`,
      )
    case 'softSyllable':
      return pushLog(
        markUsed(patchCurrent(state, { softForbidden: true })),
        `${player.name} смягчает слог: запретная печать удастся чаще.`,
      )
    case 'keepSyllable':
      return pushLog(
        markUsed(patchCurrent(state, { keepActionOnFail: true })),
        `${player.name} удерживает слог: при срыве останется одно действие.`,
      )
    case 'callSpirits':
      return pushLog(
        markUsed(patchCurrent(state, { forceBonDraw: true })),
        `${player.name} зовёт духов: следующее взятие пойдёт из колоды Бон.`,
      )
    case 'lakeMirror': {
      const ready = spend(state)
      if (!ready) return state
      const shared = peekDeckTop(ready, 'shared')
      const bon = peekDeckTop(shared.state, 'bon')
      const note = `Озеро показывает: общая — «${shared.card?.title ?? 'пусто'}», Бон — «${bon.card?.title ?? 'пусто'}».`
      return pushLog(
        markUsed({ ...bon.state, omenNote: note }),
        `${player.name} смотрит в два отражения.`,
      )
    }
    case 'drumPact': {
      const ready = spend(state)
      if (!ready) return state
      return pushLog(
        markUsed(patchCurrent(ready, { seals: player.seals + 1 })),
        `${player.name} бьёт в барабан договора: +1 печать.`,
      )
    }
    default:
      return state
  }
}
