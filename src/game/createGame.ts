import { BON_EVENTS, SHARED_EVENTS } from '../data/events'
import { getClan } from '../data/clans'
import {
  ACTIONS_PER_TURN,
  HOME_INCOME_MANTRAS,
  MAX_ROUNDS,
  TURN_INCOME_MANTRAS,
} from './constants'
import { shuffle } from './rng'
import type { ClanId, GameState, PlayerState } from './types'

const AI_CLAN_ORDER: ClanId[] = ['sakya', 'gelug', 'nyingma', 'kagyu', 'bon']

/** Пустой экран выбора клана. */
export function createSetupState(): GameState {
  return {
    version: 1,
    screen: 'setup',
    mode: 'ai',
    pendingClanId: null,
    players: [],
    currentPlayerIndex: 0,
    round: 1,
    maxRounds: MAX_ROUNDS,
    turn: emptyTurn('gelug'),
    sharedDeck: [],
    sharedDiscard: [],
    bonDeck: [],
    bonDiscard: [],
    demon: null,
    pendingEvent: null,
    combat: null,
    winnerId: null,
    log: [],
    nextLogId: 1,
    rngSeed: Date.now() >>> 0,
  }
}

export function emptyTurn(clanId: ClanId): GameState['turn'] {
  const clan = getClan(clanId)
  return {
    actionsLeft: ACTIONS_PER_TURN,
    movesLeft: clan.movesPerTurn,
    drawnThisTurn: false,
    playedThisTurn: false,
  }
}

function makePlayer(
  id: string,
  name: string,
  clanId: ClanId,
  isAi: boolean,
): PlayerState {
  const clan = getClan(clanId)
  return {
    id,
    name,
    clanId,
    isAi,
    locationId: clan.startLocationId,
    mantras: clan.startMantras,
    seals: clan.startSeals,
    hand: [],
    vows: 0,
    defenseWard: 0,
    debated: false,
    forbiddenUsed: false,
  }
}

function opponentClan(playerClan: ClanId): ClanId {
  return AI_CLAN_ORDER.find((id) => id !== playerClan) ?? 'sakya'
}

/** Старт партии после выбора клана. */
export function startGame(setup: GameState, seed = Date.now() >>> 0): GameState {
  const clanId = setup.pendingClanId
  if (!clanId) {
    return setup
  }

  const shared = shuffle(SHARED_EVENTS, seed)
  const bon = shuffle(BON_EVENTS, shared.seed)
  const human = makePlayer('p1', 'Паломник', clanId, false)
  const rivalClan = opponentClan(clanId)
  const rival =
    setup.mode === 'ai'
      ? makePlayer('p2', 'Соперник', rivalClan, true)
      : makePlayer('p2', 'Второй паломник', rivalClan, false)

  let state: GameState = {
    ...createSetupState(),
    screen: 'playing',
    mode: setup.mode,
    pendingClanId: clanId,
    players: [human, rival],
    currentPlayerIndex: 0,
    round: 1,
    sharedDeck: shared.items,
    bonDeck: bon.items,
    rngSeed: bon.seed,
    log: [],
    nextLogId: 1,
  }

  state = pushLog(state, `Обет открыт. ${getClan(clanId).name} выходит на тропу.`)
  state = dealStartingHands(state)
  return beginTurn(state)
}

function dealStartingHands(state: GameState): GameState {
  let next = state
  next = {
    ...next,
    players: next.players.map((player) => ({ ...player, hand: [] })),
  }
  // Стартовые карты раздаём по очереди, колода общая.
  for (let i = 0; i < next.players.length; i += 1) {
    const clan = getClan(next.players[i].clanId)
    for (let n = 0; n < clan.startHand; n += 1) {
      next = drawCardIntoHand(next, i, true)
    }
  }
  return next
}

/** Доход и сброс флагов хода. */
export function beginTurn(state: GameState): GameState {
  const index = state.currentPlayerIndex
  const player = state.players[index]
  const clan = getClan(player.clanId)
  const atHome = player.locationId === clan.startLocationId
  const income = TURN_INCOME_MANTRAS + (atHome ? HOME_INCOME_MANTRAS : 0)
  const players = state.players.map((item, i) =>
    i === index
      ? {
          ...item,
          mantras: item.mantras + income,
          defenseWard: 0,
          debated: false,
          forbiddenUsed: false,
        }
      : item,
  )
  const named = players[index]
  return pushLog(
    {
      ...state,
      players,
      turn: emptyTurn(player.clanId),
      pendingEvent: null,
      combat: null,
    },
    `Ход ${named.name} (${clan.name}): +${income} мантр.`,
  )
}

export function pushLog(state: GameState, text: string): GameState {
  return {
    ...state,
    log: [...state.log.slice(-40), { id: state.nextLogId, text }],
    nextLogId: state.nextLogId + 1,
  }
}

/**
 * Тянет карту. Прообраз Бхайравы не идёт в руку — он встаёт на клетку игрока.
 * silentHand нужен для стартовой раздачи Сакья и Бон.
 */
export function drawCardIntoHand(
  state: GameState,
  playerIndex: number,
  silentHand = false,
): GameState {
  const player = state.players[playerIndex]
  const clan = getClan(player.clanId)
  let next = recycleIfNeeded(state, clan.usesBonDeck)
  let useBon = false
  if (clan.usesBonDeck && next.bonDeck.length > 0) {
    const rolled = rollBon(next)
    useBon = rolled.useBon
    next = { ...next, rngSeed: rolled.seed }
  }

  const fromBon = Boolean(useBon && next.bonDeck.length > 0)
  const deck = fromBon ? next.bonDeck : next.sharedDeck
  if (deck.length === 0) {
    return pushLog(next, 'Колоды пусты, знамений больше нет.')
  }

  const [card, ...rest] = deck
  next = fromBon
    ? { ...next, bonDeck: rest }
    : { ...next, sharedDeck: rest }

  if (card.kind === 'bhairava') {
    // На стартовой раздаче прообраз не является: кладём карту вниз колоды и тянем снова.
    if (silentHand) {
      return drawCardIntoHand(
        { ...next, sharedDeck: [...rest, card] },
        playerIndex,
        true,
      )
    }
    return pushLog(
      {
        ...next,
        demon: { demonId: 'bhairava', locationId: player.locationId },
        pendingEvent: card,
        sharedDiscard: [...next.sharedDiscard, card],
      },
      `${player.name} открывает чёрный прообраз Бхайравы.`,
    )
  }

  if (player.hand.length >= clan.handLimit) {
    const discardKey = card.deck === 'bon' ? 'bonDiscard' : 'sharedDiscard'
    return pushLog(
      {
        ...next,
        [discardKey]: [...next[discardKey], card],
      },
      `${player.name}: рука полна, карта «${card.title}» сброшена.`,
    )
  }

  const players = next.players.map((item, i) =>
    i === playerIndex ? { ...item, hand: [...item.hand, card] } : item,
  )
  if (silentHand) {
    return { ...next, players }
  }
  return pushLog(
    { ...next, players, pendingEvent: card },
    `${player.name} берёт карту «${card.title}».`,
  )
}

function rollBon(state: GameState): { useBon: boolean; seed: number } {
  const seed = (Math.imul(state.rngSeed, 1664525) + 1013904223) >>> 0
  return { useBon: seed / 0x100000000 < 0.55, seed }
}

function recycleIfNeeded(state: GameState, wantsBon: boolean): GameState {
  let next = state
  if (next.sharedDeck.length === 0 && next.sharedDiscard.length > 0) {
    const shuffled = shuffle(next.sharedDiscard, next.rngSeed)
    next = {
      ...next,
      sharedDeck: shuffled.items,
      sharedDiscard: [],
      rngSeed: shuffled.seed,
    }
  }
  if (wantsBon && next.bonDeck.length === 0 && next.bonDiscard.length > 0) {
    const shuffled = shuffle(next.bonDiscard, next.rngSeed)
    next = {
      ...next,
      bonDeck: shuffled.items,
      bonDiscard: [],
      rngSeed: shuffled.seed,
    }
  }
  return next
}
