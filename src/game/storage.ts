export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const memoryStore = (): KeyValueStore => {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

const LEGACY_KEYS: Record<string, string> = {
  'sudoku-blitz.games.v1': 'ninefold.games.v1',
  'sudoku-blitz.daily.v1': 'ninefold.daily.v1',
  'sudoku-blitz.style': 'ninefold.style',
  'sudoku-blitz.sound': 'ninefold.sound',
  'sudoku-blitz.prefs.v1': 'ninefold.prefs.v1',
  'sudoku-blitz.stats.v1': 'ninefold.stats.v1',
}

function migrateLegacyKeys(store: Storage): void {
  for (const [next, prev] of Object.entries(LEGACY_KEYS)) {
    if (store.getItem(next) == null) {
      const value = store.getItem(prev)
      if (value != null) store.setItem(next, value)
    }
  }
}

let fallbackStore: KeyValueStore | null = null

export function browserStore(): KeyValueStore {
  // Reading localStorage can throw when the browser blocks site data.
  try {
    if (typeof localStorage !== 'undefined') {
      migrateLegacyKeys(localStorage)
      return localStorage
    }
  } catch {
    // Fall through to a store that lasts for this visit.
  }
  fallbackStore ??= memoryStore()
  return fallbackStore
}

export function readJson<T>(store: KeyValueStore, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // Storage is full or blocked. Losing a save beats crashing the game.
  }
}

export const STORAGE_KEYS = {
  games: 'sudoku-blitz.games.v1',
  daily: 'sudoku-blitz.daily.v1',
  style: 'sudoku-blitz.style',
  sound: 'sudoku-blitz.sound',
  prefs: 'sudoku-blitz.prefs.v1',
  stats: 'sudoku-blitz.stats.v1',
} as const
