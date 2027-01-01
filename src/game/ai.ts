import { getClan } from '../data/clans'
import { getLocation } from '../data/locations'
import { canUseAbility, forgeCost } from './abilities'
import { canSeal, requiredSealPower, songMantraCost } from './combat'
import { currentPlayer } from './selectors'
import type { GameAction, GameState } from './types'

function neighborsToward(
  fromId: string,
  goalId: string,
): string | null {
  if (fromId === goalId) {
    return null
  }
  const visited = new Set<string>([fromId])
  const queue: Array<{ id: string; first: string }> = []
  for (const neighbor of getLocation(fromId).neighbors) {
    queue.push({ id: neighbor, first: neighbor })
    visited.add(neighbor)
  }
  while (queue.length > 0) {
    const node = queue.shift()
    if (!node) break
    if (node.id === goalId) {
      return node.first
    }
    for (const next of getLocation(node.id).neighbors) {
      if (!visited.has(next)) {
        visited.add(next)
        queue.push({ id: next, first: node.first })
      }
    }
  }
  return getLocation(fromId).neighbors[0] ?? null
}

/**
 * Один шаг простого ИИ. Полный ход собирает вызывающий код.
 * Заглушка: без глубокой стратегии, но с понятными приоритетами.
 */
export function nextAiAction(state: GameState): GameAction | null {
  const player = currentPlayer(state)
  if (!player?.isAi || state.screen !== 'playing') {
    return null
  }
  if (state.pendingEvent) {
    return { type: 'DISMISS_EVENT' }
  }
  if (state.omenNote) {
    return { type: 'DISMISS_OMEN' }
  }
  if (state.combat) {
    const need = requiredSealPower(state, player)
    if (canSeal(state, player, Math.max(state.combat.sealsToSpend, need))) {
      return { type: 'RESOLVE_COMBAT' }
    }
    return { type: 'CANCEL_COMBAT' }
  }

  const clan = getClan(player.clanId)

  if (canUseAbility(state)) {
    return { type: 'USE_ABILITY' }
  }

  if (
    state.demon &&
    state.demon.locationId === player.locationId &&
    player.mantras >= songMantraCost(state) &&
    player.seals >= requiredSealPower(state, player)
  ) {
    return { type: 'START_COMBAT' }
  }

  if (state.demon && state.turn.movesLeft > 0) {
    const step = neighborsToward(player.locationId, state.demon.locationId)
    if (
      step &&
      (!clan.moveCostsAction || state.turn.actionsLeft > 0 || player.moveIgnoresAction)
    ) {
      return { type: 'MOVE', locationId: step }
    }
  }

  if (clan.hasDebate && !player.debated && state.turn.actionsLeft > 0) {
    return { type: 'DEBATE' }
  }

  if (player.hand.length > 0 && !state.turn.playedThisTurn && state.turn.actionsLeft > 0) {
    return { type: 'PLAY_CARD', cardId: player.hand[0].id }
  }

  if (!state.turn.drawnThisTurn && state.turn.actionsLeft > 0) {
    return { type: 'DRAW_EVENT' }
  }

  if (player.mantras >= forgeCost(state, player) && state.turn.actionsLeft > 0) {
    return { type: 'FORGE_SEAL' }
  }

  if (state.turn.actionsLeft > 0) {
    return { type: 'RECITE' }
  }

  if (
    state.turn.movesLeft > 0 &&
    (!clan.moveCostsAction || state.turn.actionsLeft > 0 || player.moveIgnoresAction)
  ) {
    const wander = getLocation(player.locationId).neighbors[0]
    if (wander) {
      return { type: 'MOVE', locationId: wander }
    }
  }

  return { type: 'END_TURN' }
}
