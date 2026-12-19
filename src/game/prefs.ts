import { STORAGE_KEYS, type KeyValueStore } from './storage'

export type TileStyle = 'color' | 'classic'

export function loadTileStyle(store: KeyValueStore): TileStyle {
  return store.getItem(STORAGE_KEYS.style) === 'classic' ? 'classic' : 'color'
}

export function saveTileStyle(store: KeyValueStore, style: TileStyle): void {
  store.setItem(STORAGE_KEYS.style, style)
}

export function loadSound(store: KeyValueStore): boolean {
  return store.getItem(STORAGE_KEYS.sound) !== 'off'
}

export function saveSound(store: KeyValueStore, on: boolean): void {
  store.setItem(STORAGE_KEYS.sound, on ? 'on' : 'off')
}
