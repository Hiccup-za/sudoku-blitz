import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

export type TileStyle = 'color' | 'classic' | 'midnight'

export interface GameplayPrefs {
  highlightMatches: boolean
  autoClearNotes: boolean
  showTimer: boolean
  sound: boolean
}

const DEFAULT_PREFS: GameplayPrefs = {
  highlightMatches: true,
  autoClearNotes: true,
  showTimer: true,
  sound: true,
}

export function loadTileStyle(store: KeyValueStore): TileStyle {
  const value = store.getItem(STORAGE_KEYS.style)
  if (value === 'classic' || value === 'midnight') return value
  return 'color'
}

export function saveTileStyle(store: KeyValueStore, style: TileStyle): void {
  store.setItem(STORAGE_KEYS.style, style)
}

export function loadGameplayPrefs(store: KeyValueStore): GameplayPrefs {
  const saved = readJson<Partial<GameplayPrefs>>(store, STORAGE_KEYS.prefs, {})
  const soundFallback = store.getItem(STORAGE_KEYS.sound) !== 'off'
  return {
    highlightMatches: saved.highlightMatches ?? DEFAULT_PREFS.highlightMatches,
    autoClearNotes: saved.autoClearNotes ?? DEFAULT_PREFS.autoClearNotes,
    showTimer: saved.showTimer ?? DEFAULT_PREFS.showTimer,
    sound: saved.sound ?? soundFallback,
  }
}

export function saveGameplayPrefs(store: KeyValueStore, prefs: GameplayPrefs): void {
  writeJson(store, STORAGE_KEYS.prefs, prefs)
  store.setItem(STORAGE_KEYS.sound, prefs.sound ? 'on' : 'off')
}

export function loadSound(store: KeyValueStore): boolean {
  return loadGameplayPrefs(store).sound
}

export function saveSound(store: KeyValueStore, on: boolean): void {
  saveGameplayPrefs(store, { ...loadGameplayPrefs(store), sound: on })
}
