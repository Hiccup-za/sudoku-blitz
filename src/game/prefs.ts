import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

export type TileStyle = 'color' | 'classic'

export interface GameplayPrefs {
  highlightMatches: boolean
  autoClearNotes: boolean
  timed: boolean
}

const DEFAULT_PREFS: GameplayPrefs = {
  highlightMatches: true,
  autoClearNotes: true,
  timed: true,
}

export function loadTileStyle(store: KeyValueStore): TileStyle {
  return store.getItem(STORAGE_KEYS.style) === 'classic' ? 'classic' : 'color'
}

export function saveTileStyle(store: KeyValueStore, style: TileStyle): void {
  store.setItem(STORAGE_KEYS.style, style)
}

export function loadGameplayPrefs(store: KeyValueStore): GameplayPrefs {
  const saved = readJson<Partial<GameplayPrefs> & { showTimer?: boolean }>(store, STORAGE_KEYS.prefs, {})
  return {
    highlightMatches: saved.highlightMatches ?? DEFAULT_PREFS.highlightMatches,
    autoClearNotes: saved.autoClearNotes ?? DEFAULT_PREFS.autoClearNotes,
    timed: saved.timed ?? saved.showTimer ?? DEFAULT_PREFS.timed,
  }
}

export function saveGameplayPrefs(store: KeyValueStore, prefs: GameplayPrefs): void {
  writeJson(store, STORAGE_KEYS.prefs, prefs)
}
