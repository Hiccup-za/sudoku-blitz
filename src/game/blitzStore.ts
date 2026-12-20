import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

const BEST_KEY = 'sudoku-blitz.best.v1'
export interface BlitzBest {
  score: number
  streak: number
}

export function loadBlitzBest(store: KeyValueStore): BlitzBest {
  return readJson<BlitzBest>(store, BEST_KEY, { score: 0, streak: 0 })
}

export function saveBlitzBest(store: KeyValueStore, best: BlitzBest): void {
  writeJson(store, BEST_KEY, best)
}

export function recordBlitzBest(store: KeyValueStore, score: number, streak: number): { best: BlitzBest; newBest: boolean } {
  const prev = loadBlitzBest(store)
  const next = {
    score: Math.max(prev.score, score),
    streak: Math.max(prev.streak, streak),
  }
  const newBest = score > prev.score
  saveBlitzBest(store, next)
  return { best: next, newBest }
}

export function loadSoundOn(store: KeyValueStore): boolean {
  return store.getItem(STORAGE_KEYS.sound) !== 'off'
}

export function saveSoundOn(store: KeyValueStore, on: boolean): void {
  store.setItem(STORAGE_KEYS.sound, on ? 'on' : 'off')
}

