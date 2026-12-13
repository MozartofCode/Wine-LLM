/** Small seeded shuffle: same seed, same order, so server and browser agree. */
export function hash(input: string): number {
  // FNV-1a: tiny, stable across runtimes
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function shuffle<T>(list: T[], seed: string): T[] {
  return list
    .map((item, i) => ({ item, key: hash(`${seed}:${i}:${seed}`) }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item)
}

/** Scales such as Low/Medium/High or temperatures read better in order. */
export function shuffleOptions(options: string[], seed: string): string[] {
  const isScale = options[0] === "Low" || options.some((o) => /^\d/.test(o))
  return isScale ? options : shuffle(options, seed)
}
