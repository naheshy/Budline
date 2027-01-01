/** Идентификаторы пяти школ. */
export type ClanId = 'gelug' | 'kagyu' | 'sakya' | 'nyingma' | 'bon'

/** Режим: человек против простой заглушки ИИ или hot-seat на одном устройстве. */
export type GameMode = 'ai' | 'hotseat'

/** Экран приложения. */
export type Screen = 'setup' | 'characters' | 'playing' | 'gameOver'

/** Умение персонажа: меняет правила в редьюсере. */
export type AbilityId =
  | 'ironStep'
  | 'lampCircle'
  | 'quietForge'
  | 'djinnInterview'
  | 'windTrace'
  | 'pathEcho'
  | 'rewriteShelf'
  | 'bloodLoan'
  | 'marginPeek'
  | 'rereadTerma'
  | 'softSyllable'
  | 'keepSyllable'
  | 'callSpirits'
  | 'lakeMirror'
  | 'drumPact'

export interface CharacterStats {
  mantra: number
  seal: number
  path: number
  defense: number
}

export interface CharacterDefinition {
  id: string
  clanId: ClanId
  name: string
  role: string
  quote: string
  stats: CharacterStats
  abilityId: AbilityId
  abilityName: string
  abilityText: string
  /** Зерно для рисованного ризо-портрета. */
  portrait: number
}

/** Тип клетки на карте обета. */
export type LocationKind = 'monastery' | 'pass' | 'lair' | 'shrine' | 'hermitage' | 'lake'

/** Колоды: общая и закрытая колода Бон. */
export type DeckId = 'shared' | 'bon'

/** Описание клана и его рабочей механики. */
export interface ClanDefinition {
  id: ClanId
  name: string
  school: string
  description: string
  mechanicTitle: string
  mechanicText: string
  startLocationId: string
  startMantras: number
  startSeals: number
  /** Сколько карт клан берёт в руку в начале партии. */
  startHand: number
  handLimit: number
  movesPerTurn: number
  /** Гелуг тратит действие ещё и на шаг. */
  moveCostsAction: boolean
  /** Кагью: шанс потерять печать на каждом шаге, 0..1. */
  moveSealRisk: number
  defenseBonus: number
  hasDebate: boolean
  hasForbiddenSeal: boolean
  usesBonDeck: boolean
}

/** Карта события. Бхайрава — особая карта-демон. */
export interface EventCard {
  id: string
  title: string
  text: string
  deck: DeckId
  kind: 'omen' | 'bhairava'
  effect: EventEffect
}

export type EventEffect =
  | { kind: 'none' }
  | { kind: 'gain'; mantras?: number; seals?: number }
  | { kind: 'lose'; mantras?: number; seals?: number }
  | { kind: 'extraMove' }
  | { kind: 'ward'; defense: number }
  | { kind: 'drawAgain' }

/** Чёрный прообраз Бхайравы. */
export interface DemonDefinition {
  id: string
  name: string
  strength: number
  mantraCost: number
  description: string
}

export interface LocationDefinition {
  id: string
  name: string
  kind: LocationKind
  x: number
  y: number
  neighbors: string[]
  visitText: string
  clanHome?: ClanId
}

export interface PlayerState {
  id: string
  name: string
  clanId: ClanId
  isAi: boolean
  locationId: string
  mantras: number
  seals: number
  hand: EventCard[]
  /** Сколько раз игрок запечатал прообраз. */
  vows: number
  defenseWard: number
  debated: boolean
  forbiddenUsed: boolean
  /** Выбранный персонаж. У старых сохранений может отсутствовать. */
  characterId: string | null
  abilityUsed: boolean
  /** Гелуг: следующий шаг не тратит действие. */
  moveIgnoresAction: boolean
  /** Кагью: следующий шаг не срывает печать. */
  safeMove: boolean
  /** Слабое место прообраза, найденное детективом. */
  weakSpot: number
  forgeDiscount: boolean
  softForbidden: boolean
  keepActionOnFail: boolean
  forbiddenFailed: boolean
  forceBonDraw: boolean
}

export interface TurnState {
  actionsLeft: number
  movesLeft: number
  drawnThisTurn: boolean
  playedThisTurn: boolean
}

export interface DemonPresence {
  demonId: string
  locationId: string
}

export interface CombatState {
  demonId: string
  sealsToSpend: number
}

export interface LogEntry {
  id: number
  text: string
}

/** Чистое состояние партии. Его же кладём в localStorage. */
export interface GameState {
  version: 1
  screen: Screen
  mode: GameMode
  pendingClanId: ClanId | null
  pendingCharacterId: string | null
  /** Текст подсказки после умения «подсмотреть». */
  omenNote: string | null
  players: PlayerState[]
  currentPlayerIndex: number
  round: number
  maxRounds: number
  turn: TurnState
  sharedDeck: EventCard[]
  sharedDiscard: EventCard[]
  bonDeck: EventCard[]
  bonDiscard: EventCard[]
  demon: DemonPresence | null
  pendingEvent: EventCard | null
  combat: CombatState | null
  winnerId: string | null
  log: LogEntry[]
  nextLogId: number
  rngSeed: number
}

export type GameAction =
  | { type: 'SET_MODE'; mode: GameMode }
  | { type: 'HIGHLIGHT_CHARACTER'; characterId: string }
  | { type: 'START_GAME' }
  | { type: 'USE_ABILITY' }
  | { type: 'DISMISS_OMEN' }
  | { type: 'RECITE' }
  | { type: 'FORGE_SEAL' }
  | { type: 'DEBATE' }
  | { type: 'FORBIDDEN_SEAL' }
  | { type: 'MOVE'; locationId: string }
  | { type: 'DRAW_EVENT' }
  | { type: 'DISMISS_EVENT' }
  | { type: 'PLAY_CARD'; cardId: string }
  | { type: 'START_COMBAT' }
  | { type: 'SET_COMBAT_SEALS'; seals: number }
  | { type: 'RESOLVE_COMBAT' }
  | { type: 'CANCEL_COMBAT' }
  | { type: 'END_TURN' }
  | { type: 'RESET' }
