import type { Difficulty } from '../engine/types'
import { restoreGame, serializeGame, type GameState, type SavedGame } from './state'
import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

export type GameMap = Record<string, SavedGame>

export function loadGames(store: KeyValueStore): GameMap {
  return readJson<GameMap>(store, STORAGE_KEYS.games, {})
}

export function saveGames(store: KeyValueStore, games: GameMap): void {
  writeJson(store, STORAGE_KEYS.games, games)
}

export function saveGame(store: KeyValueStore, state: GameState): void {
  const games = loadGames(store)
  games[state.id] = serializeGame(state)
  saveGames(store, games)
  store.setItem(STORAGE_KEYS.lastGame, state.id)
}

export function loadGame(store: KeyValueStore, id: string): GameState | null {
  const saved = loadGames(store)[id]
  return saved ? restoreGame(saved) : null
}

export function loadLastGame(store: KeyValueStore): GameState | null {
  const id = store.getItem(STORAGE_KEYS.lastGame)
  if (!id) return null
  return loadGame(store, id)
}

export function clearGame(store: KeyValueStore, id: string): void {
  const games = loadGames(store)
  delete games[id]
  saveGames(store, games)
}

export function hasInProgress(store: KeyValueStore, id: string): boolean {
  const game = loadGames(store)[id]
  return Boolean(game && !game.completed)
}

export type ThemePreference = 'light' | 'dark' | 'system'

export function loadTheme(store: KeyValueStore): ThemePreference {
  const value = store.getItem(STORAGE_KEYS.theme)
  if (value === 'light' || value === 'dark' || value === 'system') return value
  return 'system'
}

export function saveTheme(store: KeyValueStore, theme: ThemePreference): void {
  store.setItem(STORAGE_KEYS.theme, theme)
}

export function resolveTheme(theme: ThemePreference, prefersDark: boolean): 'light' | 'dark' {
  if (theme === 'system') return prefersDark ? 'dark' : 'light'
  return theme
}

export function freeId(difficulty: Difficulty): string {
  return `free:${difficulty}`
}
