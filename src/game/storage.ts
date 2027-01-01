import { STORAGE_KEY } from './constants'
import { createSetupState } from './createGame'
import type { GameState } from './types'

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function browserStore(): KeyValueStore | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

/** Читает партию. Битый снимок отбрасываем и начинаем с выбора клана. */
export function loadGame(store: KeyValueStore | null = browserStore()): GameState {
  if (!store) {
    return createSetupState()
  }
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (!raw) {
      return createSetupState()
    }
    const parsed = JSON.parse(raw) as GameState
    if (parsed.version !== 1 || !parsed.screen) {
      return createSetupState()
    }
    return parsed
  } catch {
    return createSetupState()
  }
}

export function saveGame(
  state: GameState,
  store: KeyValueStore | null = browserStore(),
): void {
  if (!store) {
    return
  }
  store.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearGame(store: KeyValueStore | null = browserStore()): void {
  store?.removeItem(STORAGE_KEY)
}
