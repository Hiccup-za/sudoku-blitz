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

export function browserStore(): KeyValueStore {
  if (typeof localStorage === 'undefined') return memoryStore()
  return localStorage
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
  store.setItem(key, JSON.stringify(value))
}

export const STORAGE_KEYS = {
  games: 'ninefold.games.v1',
  daily: 'ninefold.daily.v1',
  lastGame: 'ninefold.lastGame',
  style: 'ninefold.style',
  sound: 'ninefold.sound',
  prefs: 'ninefold.prefs.v1',
  stats: 'ninefold.stats.v1',
} as const
