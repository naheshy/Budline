import { getClan } from '../data/clans'
import { getDemon } from '../data/demons'
import type { GameState, PlayerState } from './types'

/** Сколько силы нужно, чтобы связать прообраз. Защита снижает требование. */
export function requiredSealPower(state: GameState, player: PlayerState): number {
  if (!state.demon) {
    return 0
  }
  const demon = getDemon(state.demon.demonId)
  const clan = getClan(player.clanId)
  const defense = clan.defenseBonus + player.defenseWard + (player.weakSpot ?? 0)
  return Math.max(1, demon.strength - defense)
}

export function songMantraCost(state: GameState): number {
  if (!state.demon) {
    return 0
  }
  return getDemon(state.demon.demonId).mantraCost
}

export function canSeal(state: GameState, player: PlayerState, seals: number): boolean {
  return (
    seals >= requiredSealPower(state, player) &&
    player.seals >= seals &&
    player.mantras >= songMantraCost(state)
  )
}
