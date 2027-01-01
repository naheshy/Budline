import type { DemonDefinition } from '../game/types'

/** Единственный демон каркаса: является картой события. */
export const BHAIRAVA: DemonDefinition = {
  id: 'bhairava',
  name: 'Чёрный прообраз Бхайравы',
  strength: 4,
  mantraCost: 2,
  description:
    'Тень гневного защитника ещё без лица. Её вяжут печатями и запирают песней-мантрой.',
}

export function getDemon(id: string): DemonDefinition {
  if (id !== BHAIRAVA.id) {
    throw new Error(`Неизвестный демон: ${id}`)
  }
  return BHAIRAVA
}
