import { describe, expect, it } from 'vitest'
import { createSetupState, startGame } from './createGame'
import { gameReducer } from './reducer'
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

function started(clanId: ClanId, seed = 42): GameState {
  const setup = gameReducer(createSetupState(), {
    type: 'HIGHLIGHT_CLAN',
    clanId,
  })
  return startGame(setup, seed)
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
  })
})
