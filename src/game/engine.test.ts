import { describe, expect, it } from 'vitest'
import { CHARACTERS, charactersOf, defaultCharacterId } from '../data/characters'
import { BON_EVENTS } from '../data/events'
import { canUseAbility } from './abilities'
import { requiredSealPower } from './combat'
import { createSetupState, startGame } from './createGame'
import { gameReducer } from './reducer'
import { nextRandom } from './rng'
import { loadGame, saveGame, type KeyValueStore } from './storage'
import type { ClanId, GameState } from './types'

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

function started(clanId: ClanId, seed = 42, characterId?: string): GameState {
  const setup = {
    ...createSetupState(),
    pendingClanId: clanId,
    pendingCharacterId: characterId ?? defaultCharacterId(clanId),
  }
  return startGame(setup, seed)
}

function withCharacter(state: GameState, characterId: string): GameState {
  return {
    ...state,
    pendingCharacterId: characterId,
    players: state.players.map((player, index) =>
      index === 0 ? { ...player, characterId } : player,
    ),
  }
}

function findSeed(predicate: (seed: number) => boolean): number {
  for (let seed = 1; seed < 4000; seed += 1) {
    if (predicate(seed)) {
      return seed
    }
  }
  throw new Error('Не нашлось зерно для проверки')
}

describe('Жёлтый обет: правила каркаса', () => {
  it('Сакья стартует богаче и с узкой рукой', () => {
    const state = started('sakya')
    const sakya = state.players[0]
    expect(sakya.mantras).toBeGreaterThanOrEqual(6)
    expect(sakya.seals).toBe(3)
    expect(sakya.hand.length).toBe(2)
    expect(sakya.hand.length).toBeLessThanOrEqual(2)
  })

  it('Гелуг тратит действие на шаг', () => {
    let state = started('gelug')
    const before = state.turn.actionsLeft
    const dest = 'tho'
    state = gameReducer(state, { type: 'MOVE', locationId: dest })
    expect(state.players[0].locationId).toBe(dest)
    expect(state.turn.actionsLeft).toBe(before - 1)
    expect(state.turn.movesLeft).toBe(0)
  })

  it('Кагью может шагнуть дважды за ход', () => {
    let state = started('kagyu')
    expect(state.turn.movesLeft).toBe(2)
    state = gameReducer(state, { type: 'MOVE', locationId: 'sakya' })
    expect(state.turn.movesLeft).toBe(1)
    state = gameReducer(state, { type: 'MOVE', locationId: 'gyalpo' })
    expect(state.players[0].locationId).toBe('gyalpo')
  })

  it('Ньингма открывает запретную печать', () => {
    let state = started('nyingma', 7)
    const seals = state.players[0].seals
    const mantras = state.players[0].mantras
    state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
    const player = state.players[0]
    const rewarded = player.seals > seals || player.mantras > mantras
    const failed = state.turn.actionsLeft === 0 && state.turn.movesLeft === 0
    expect(rewarded || failed).toBe(true)
    expect(player.forbiddenUsed).toBe(true)
  })

  it('чужой клан не получает карты Бон', () => {
    let state = started('gelug', 99)
    for (let i = 0; i < 6; i += 1) {
      state = {
        ...state,
        turn: { ...state.turn, actionsLeft: 2, drawnThisTurn: false },
        pendingEvent: null,
      }
      state = gameReducer(state, { type: 'DRAW_EVENT' })
      if (state.pendingEvent) {
        expect(state.pendingEvent.deck).not.toBe('bon')
        state = gameReducer(state, { type: 'DISMISS_EVENT' })
      }
      for (const card of state.players[0].hand) {
        expect(card.deck).not.toBe('bon')
      }
    }
  })

  it('прообраз запечатывается песней-мантрой и печатями', () => {
    let state = started('gelug')
    state = {
      ...state,
      demon: { demonId: 'bhairava', locationId: state.players[0].locationId },
      players: state.players.map((player, index) =>
        index === 0 ? { ...player, seals: 5, mantras: 5 } : player,
      ),
    }
    state = gameReducer(state, { type: 'START_COMBAT' })
    expect(state.combat).not.toBeNull()
    state = gameReducer(state, { type: 'SET_COMBAT_SEALS', seals: 4 })
    state = gameReducer(state, { type: 'RESOLVE_COMBAT' })
    expect(state.demon).toBeNull()
    expect(state.players[0].vows).toBe(1)
  })

  it('снимок партии переживает запись и чтение', () => {
    const store = memoryStore()
    const state = started('bon')
    saveGame(state, store)
    const loaded = loadGame(store)
    expect(loaded.screen).toBe('playing')
    expect(loaded.players[0].clanId).toBe('bon')
    expect(loaded.players[0].hand.length).toBe(1)
    expect(loaded.players[0].characterId).toBe(defaultCharacterId('bon'))
  })
})

describe('Жёлтый обет: персонажи', () => {
  it('в каждой линии по три персонажа, всего пятнадцать', () => {
    expect(CHARACTERS).toHaveLength(15)
    for (const clanId of ['gelug', 'kagyu', 'sakya', 'nyingma', 'bon'] as ClanId[]) {
      expect(charactersOf(clanId)).toHaveLength(3)
    }
  })

  it('выбор персонажа задаёт клан и открывает партию', () => {
    let state = createSetupState()
    state = gameReducer(state, {
      type: 'HIGHLIGHT_CHARACTER',
      characterId: 'kagyu-norbu',
    })
    expect(state.pendingClanId).toBe('kagyu')
    expect(state.pendingCharacterId).toBe('kagyu-norbu')
    state = gameReducer(state, { type: 'START_GAME' })
    expect(state.screen).toBe('playing')
    expect(state.players[0].clanId).toBe('kagyu')
    expect(state.players[0].characterId).toBe('kagyu-norbu')
    expect(state.players[0].locationId).toBe('tsurphu')
  })

  it('без персонажа партия не начинается', () => {
    const state = gameReducer(createSetupState(), { type: 'START_GAME' })
    expect(state.screen).toBe('setup')
  })

  it('старое сохранение без персонажа получает героя своего клана', () => {
    const store = memoryStore()
    const fresh = started('sakya')
    const old = {
      ...fresh,
      pendingCharacterId: undefined,
      omenNote: undefined,
      players: fresh.players.map((player) => {
        const copy = { ...player } as Record<string, unknown>
        delete copy.characterId
        delete copy.abilityUsed
        delete copy.weakSpot
        return copy
      }),
    }
    saveGame(old as unknown as GameState, store)
    const loaded = loadGame(store)
    expect(loaded.screen).toBe('playing')
    expect(loaded.players[0].characterId).toBe(defaultCharacterId('sakya'))
    expect(loaded.players[0].hand.length).toBe(2)
  })

  it('уставной шаг Гелуга не тратит действие', () => {
    let state = withCharacter(started('gelug'), 'gelug-lobsang')
    const before = state.turn.actionsLeft
    state = gameReducer(state, { type: 'USE_ABILITY' })
    state = gameReducer(state, { type: 'MOVE', locationId: 'tho' })
    expect(state.players[0].locationId).toBe('tho')
    expect(state.turn.actionsLeft).toBe(before)
  })

  it('круг лампы поднимает защиту', () => {
    let state = withCharacter(started('gelug'), 'gelug-tashi')
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.players[0].defenseWard).toBe(2)
    expect(state.turn.actionsLeft).toBe(1)
  })

  it('тихая кузня снижает цену печати', () => {
    let state = withCharacter(started('gelug'), 'gelug-dolkar')
    state = {
      ...state,
      players: state.players.map((player, index) =>
        index === 0 ? { ...player, mantras: 2 } : player,
      ),
    }
    state = gameReducer(state, { type: 'FORGE_SEAL' })
    expect(state.players[0].seals).toBe(started('gelug').players[0].seals)
    state = gameReducer(state, { type: 'USE_ABILITY' })
    state = gameReducer(state, { type: 'FORGE_SEAL' })
    expect(state.players[0].seals).toBe(started('gelug').players[0].seals + 1)
    expect(state.players[0].mantras).toBe(0)
  })

  it('детектив по джиннам открывает карту и слабое место прообраза', () => {
    let state = withCharacter(started('kagyu'), 'kagyu-norbu')
    const top = state.sharedDeck[0]
    state = {
      ...state,
      demon: { demonId: 'bhairava', locationId: state.players[0].locationId },
    }
    const needBefore = requiredSealPower(state, state.players[0])
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.omenNote).toContain(top.title)
    expect(state.players[0].weakSpot).toBe(1)
    expect(requiredSealPower(state, state.players[0])).toBe(needBefore - 1)
    expect(state.sharedDeck[0].id).toBe(top.id)
  })

  it('след ветра спасает печать Кагью', () => {
    const seed = findSeed((value) => {
      let state = withCharacter(started('kagyu', value), 'kagyu-tsewang')
      const seals = state.players[0].seals
      state = gameReducer(state, { type: 'MOVE', locationId: 'sakya' })
      return state.players[0].seals < seals
    })
    let safe = withCharacter(started('kagyu', seed), 'kagyu-tsewang')
    const seals = safe.players[0].seals
    safe = gameReducer(safe, { type: 'USE_ABILITY' })
    safe = gameReducer(safe, { type: 'MOVE', locationId: 'sakya' })
    expect(safe.players[0].seals).toBe(seals)
  })

  it('эхо тропы даёт мантры после шага', () => {
    let state = withCharacter(started('kagyu'), 'kagyu-dechen')
    expect(canUseAbility(state)).toBe(false)
    state = gameReducer(state, { type: 'MOVE', locationId: 'sakya' })
    const mantras = state.players[0].mantras
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.players[0].mantras).toBe(mantras + 2)
  })

  it('архивариус переписывает полку при лимите руки', () => {
    let state = withCharacter(started('sakya'), 'sakya-legpa')
    expect(state.players[0].hand.length).toBe(2)
    const removed = state.players[0].hand[0].id
    state = gameReducer(state, { type: 'USE_ABILITY' })
    if (state.pendingEvent) {
      state = gameReducer(state, { type: 'DISMISS_EVENT' })
    }
    expect(state.players[0].hand.some((card) => card.id === removed)).toBe(false)
    expect(state.players[0].hand.length).toBeLessThanOrEqual(2)
  })

  it('родовая ссуда даёт две мантры', () => {
    let state = withCharacter(started('sakya'), 'sakya-rinchen')
    const mantras = state.players[0].mantras
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.players[0].mantras).toBe(mantras + 2)
  })

  it('поля рукописи показывают карту, не забирая её', () => {
    let state = withCharacter(started('sakya'), 'sakya-pelmo')
    const top = state.sharedDeck[0]
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.omenNote).toContain(top.title)
    expect(state.sharedDeck[0].id).toBe(top.id)
  })

  it('мягкий слог спасает перевод, который иначе сорвался бы', () => {
    const seed = findSeed((value) => {
      const state = started('nyingma', value)
      const rolled = nextRandom(state.rngSeed)
      return rolled.value >= 0.25 && rolled.value < 0.45
    })
    let plain = started('nyingma', seed)
    plain = gameReducer(plain, { type: 'FORBIDDEN_SEAL' })
    expect(plain.players[0].forbiddenFailed).toBe(true)

    let soft = withCharacter(started('nyingma', seed), 'nyingma-yeshe')
    soft = gameReducer(soft, { type: 'USE_ABILITY' })
    soft = gameReducer(soft, { type: 'FORBIDDEN_SEAL' })
    expect(soft.players[0].forbiddenFailed).toBe(false)
    expect(soft.players[0].seals).toBeGreaterThan(started('nyingma', seed).players[0].seals)
  })

  it('перечитать терму можно после срыва', () => {
    const seed = findSeed((value) => {
      let state = started('nyingma', value)
      state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
      return state.players[0].forbiddenFailed
    })
    let state = withCharacter(started('nyingma', seed), 'nyingma-urgyen')
    state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
    expect(state.players[0].forbiddenFailed).toBe(true)
    state = {
      ...state,
      turn: { ...state.turn, actionsLeft: 1, movesLeft: 1 },
    }
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.players[0].forbiddenUsed).toBe(false)
    state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
    expect(state.players[0].forbiddenUsed).toBe(true)
  })

  it('удержанный слог оставляет действие после срыва', () => {
    const seed = findSeed((value) => {
      let state = started('nyingma', value)
      state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
      return state.players[0].forbiddenFailed
    })
    let state = withCharacter(started('nyingma', seed), 'nyingma-dorje')
    state = gameReducer(state, { type: 'USE_ABILITY' })
    state = gameReducer(state, { type: 'FORBIDDEN_SEAL' })
    expect(state.players[0].forbiddenFailed).toBe(true)
    expect(state.turn.actionsLeft).toBe(1)
  })

  it('зов духов тянет карту из колоды Бон', () => {
    let state = withCharacter(started('bon'), 'bon-shenrab')
    state = gameReducer(state, { type: 'USE_ABILITY' })
    state = gameReducer(state, { type: 'DRAW_EVENT' })
    expect(state.pendingEvent?.deck).toBe('bon')
  })

  it('два отражения показывают обе колоды', () => {
    let state = withCharacter(started('bon'), 'bon-lhamo')
    const shared = state.sharedDeck[0].title
    const bon = state.bonDeck[0].title
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.omenNote).toContain(shared)
    expect(state.omenNote).toContain(bon)
  })

  it('ночной договор даёт печать за карту Бон', () => {
    let state = withCharacter(started('bon'), 'bon-takpa')
    state = {
      ...state,
      players: state.players.map((player, index) =>
        index === 0 ? { ...player, hand: [BON_EVENTS[0]] } : player,
      ),
    }
    const seals = state.players[0].seals
    state = gameReducer(state, { type: 'USE_ABILITY' })
    expect(state.players[0].seals).toBe(seals + 1)
  })
})
