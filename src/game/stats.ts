import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

export interface ModeStats {
  solved: number
  bestMs: number | null
}

export type StatsMap = Record<string, ModeStats>

export function statsKey(kind: 'free' | 'daily' | 'mini', difficulty: string, size = 9): string {
  if (kind === 'mini') return `mini:${size}`
  if (kind === 'daily') return 'daily'
  return difficulty
}

export function loadStats(store: KeyValueStore): StatsMap {
  return readJson<StatsMap>(store, STORAGE_KEYS.stats, {})
}

export function modeStats(map: StatsMap, key: string): ModeStats {
  return map[key] ?? { solved: 0, bestMs: null }
}

/** Pass null for a solve that has no time to rank, such as an untimed or hinted one. */
export function recordSolve(
  store: KeyValueStore,
  key: string,
  elapsedMs: number | null,
): { map: StatsMap; newBest: boolean } {
  const map = loadStats(store)
  const prev = modeStats(map, key)
  const newBest = elapsedMs != null && (prev.bestMs == null || elapsedMs < prev.bestMs)
  map[key] = {
    solved: prev.solved + 1,
    bestMs: newBest ? elapsedMs : prev.bestMs,
  }
  writeJson(store, STORAGE_KEYS.stats, map)
  return { map, newBest }
}
