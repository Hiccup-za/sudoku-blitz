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
}

export function loadGame(store: KeyValueStore, id: string): GameState | null {
  const saved = loadGames(store)[id]
  return saved ? restoreGame(saved) : null
}
