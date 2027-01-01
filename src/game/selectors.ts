import { getClan } from '../data/clans'
import { getLocation } from '../data/locations'
import { requiredSealPower, songMantraCost } from './combat'
import type { GameState, PlayerState } from './types'

export function currentPlayer(state: GameState): PlayerState | null {
  return state.players[state.currentPlayerIndex] ?? null
}

export function isHumanTurn(state: GameState): boolean {
  const player = currentPlayer(state)
  return Boolean(player && !player.isAi && state.screen === 'playing')
}

export function demonHere(state: GameState, player: PlayerState): boolean {
  return Boolean(state.demon && state.demon.locationId === player.locationId)
}

export function clanOf(player: PlayerState) {
  return getClan(player.clanId)
}

export function locationOf(player: PlayerState) {
  return getLocation(player.locationId)
}

export function combatPreview(state: GameState, player: PlayerState) {
  return {
    need: requiredSealPower(state, player),
    mantraCost: songMantraCost(state),
  }
}
