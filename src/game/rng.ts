/** Линейный конгруэнтный генератор: зерно хранится в состоянии партии. */
export function nextRandom(seed: number): { seed: number; value: number } {
  const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return { seed: next, value: next / 0x100000000 }
}

export function shuffle<T>(items: T[], seed: number): { items: T[]; seed: number } {
  const copy = [...items]
  let current = seed
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const rolled = nextRandom(current)
    current = rolled.seed
    const j = Math.floor(rolled.value * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return { items: copy, seed: current }
}

export function pickIndex(length: number, seed: number): { index: number; seed: number } {
  const rolled = nextRandom(seed)
  return { index: Math.floor(rolled.value * length), seed: rolled.seed }
}
