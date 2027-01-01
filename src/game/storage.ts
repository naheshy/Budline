import { defaultCharacterId, getCharacter } from '../data/characters'
import { STORAGE_KEY } from './constants'
import { createSetupState, freshAbilityFlags } from './createGame'
import type { ClanId, GameState, PlayerState, Screen } from './types'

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

function isClanId(value: unknown): value is ClanId {
  return (
    value === 'gelug' ||
    value === 'kagyu' ||
    value === 'sakya' ||
    value === 'nyingma' ||
    value === 'bon'
  )
}

/** Дописывает поля персонажа в снимок старой партии. */
function migratePlayer(raw: Partial<PlayerState> & { clanId?: unknown }): PlayerState | null {
  if (!isClanId(raw.clanId) || typeof raw.id !== 'string') {
    return null
  }
  const known = getCharacter(raw.characterId)
  const characterId =
    known && known.clanId === raw.clanId ? known.id : defaultCharacterId(raw.clanId)
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : 'Паломник',
    clanId: raw.clanId,
    isAi: Boolean(raw.isAi),
    locationId: typeof raw.locationId === 'string' ? raw.locationId : 'ganden',
    mantras: Number(raw.mantras) || 0,
    seals: Number(raw.seals) || 0,
    hand: Array.isArray(raw.hand) ? raw.hand : [],
    vows: Number(raw.vows) || 0,
    defenseWard: Number(raw.defenseWard) || 0,
    debated: Boolean(raw.debated),
    forbiddenUsed: Boolean(raw.forbiddenUsed),
    characterId,
    ...freshAbilityFlags(),
    abilityUsed: Boolean(raw.abilityUsed),
    moveIgnoresAction: Boolean(raw.moveIgnoresAction),
    safeMove: Boolean(raw.safeMove),
    weakSpot: Number(raw.weakSpot) || 0,
    forgeDiscount: Boolean(raw.forgeDiscount),
    softForbidden: Boolean(raw.softForbidden),
    keepActionOnFail: Boolean(raw.keepActionOnFail),
    forbiddenFailed: Boolean(raw.forbiddenFailed),
    forceBonDraw: Boolean(raw.forceBonDraw),
  }
}

function migrateScreen(screen: unknown): Screen | null {
  if (screen === 'setup' || screen === 'characters' || screen === 'playing' || screen === 'gameOver') {
    // Старый экран выбора клана теперь открывает выбор персонажа.
    return screen === 'characters' ? 'setup' : screen
  }
  return null
}

/** Собирает валидное состояние из снимка, в том числе без персонажей. */
export function migrateGame(parsed: unknown): GameState | null {
  if (!parsed || typeof parsed !== 'object') {
    return null
  }
  const raw = parsed as Partial<GameState> & { players?: unknown }
  if (raw.version !== 1) {
    return null
  }
  const screen = migrateScreen(raw.screen)
  if (!screen) {
    return null
  }
  const setup = createSetupState()
  const players = Array.isArray(raw.players)
    ? raw.players
        .map((item) => migratePlayer((item ?? {}) as Partial<PlayerState>))
        .filter((item): item is PlayerState => item !== null)
    : []

  if ((screen === 'playing' || screen === 'gameOver') && players.length === 0) {
    return null
  }

  const pendingCharacter = getCharacter(raw.pendingCharacterId)
  return {
    ...setup,
    ...raw,
    version: 1,
    screen,
    mode: raw.mode === 'hotseat' ? 'hotseat' : 'ai',
    pendingClanId: pendingCharacter?.clanId ?? (isClanId(raw.pendingClanId) ? raw.pendingClanId : null),
    pendingCharacterId: pendingCharacter?.id ?? null,
    omenNote: typeof raw.omenNote === 'string' ? raw.omenNote : null,
    players,
    currentPlayerIndex: Number(raw.currentPlayerIndex) || 0,
    round: Number(raw.round) || 1,
    maxRounds: Number(raw.maxRounds) || setup.maxRounds,
    turn: raw.turn ?? setup.turn,
    sharedDeck: Array.isArray(raw.sharedDeck) ? raw.sharedDeck : [],
    sharedDiscard: Array.isArray(raw.sharedDiscard) ? raw.sharedDiscard : [],
    bonDeck: Array.isArray(raw.bonDeck) ? raw.bonDeck : [],
    bonDiscard: Array.isArray(raw.bonDiscard) ? raw.bonDiscard : [],
    demon: raw.demon ?? null,
    pendingEvent: raw.pendingEvent ?? null,
    combat: raw.combat ?? null,
    winnerId: typeof raw.winnerId === 'string' ? raw.winnerId : null,
    log: Array.isArray(raw.log) ? raw.log : [],
    nextLogId: Number(raw.nextLogId) || 1,
    rngSeed: Number(raw.rngSeed) || setup.rngSeed,
  }
}

/** Читает партию. Битый снимок отбрасываем и начинаем с выбора персонажа. */
export function loadGame(store: KeyValueStore | null = browserStore()): GameState {
  if (!store) {
    return createSetupState()
  }
  try {
    const raw = store.getItem(STORAGE_KEY)
    if (!raw) {
      return createSetupState()
    }
    const migrated = migrateGame(JSON.parse(raw))
    return migrated ?? createSetupState()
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
