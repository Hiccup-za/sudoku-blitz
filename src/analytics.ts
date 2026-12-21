export type AnalyticsMode = 'blitz' | 'casual' | 'daily' | 'classic'
export type GameEndReason = 'completed' | 'abandoned'
export type DailyTrophy = 'gold' | 'silver' | 'bronze' | 'none'

export interface GameStartProps {
  mode: AnalyticsMode
  difficulty?: string
  daily_date?: string
}

export interface GameEndStats {
  score?: number
  boards_cleared?: number
  cells_filled?: number
  mistakes?: number
  best_streak?: number
  is_new_best?: boolean
  difficulty?: string
  daily_date?: string
  trophy?: DailyTrophy
}

export type AnalyticsPrimitive = string | number | boolean

interface DatabuddyClient {
  track: (eventName: string, properties?: Record<string, AnalyticsPrimitive>) => void
}

interface ActiveSession {
  start: GameStartProps
  startedAt: number
  stats: GameEndStats
  ended: boolean
}

declare global {
  interface Window {
    databuddy?: DatabuddyClient
  }
}

let active: ActiveSession | null = null
let pageHideBound = false
let mountEpoch = 0

export function stripUndefined(properties: Record<string, unknown>): Record<string, AnalyticsPrimitive> {
  const clean: Record<string, AnalyticsPrimitive> = {}
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined) continue
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      clean[key] = value
    }
  }
  return clean
}

function track(eventName: string, properties: Record<string, unknown>): void {
  try {
    if (typeof window === 'undefined') return
    window.databuddy?.track(eventName, stripUndefined(properties))
  } catch {
    // Analytics must never interrupt gameplay.
  }
}

function sameStart(left: GameStartProps, right: GameStartProps): boolean {
  return left.mode === right.mode && left.difficulty === right.difficulty && left.daily_date === right.daily_date
}

function bindPageHide(): void {
  if (pageHideBound) return
  try {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
    pageHideBound = true
    window.addEventListener('pagehide', () => {
      endGameSession('abandoned')
    })
  } catch {
    pageHideBound = false
  }
}

export function startGameSession(start: GameStartProps, options?: { resumeIfActive?: boolean }): void {
  try {
    if (active && !active.ended) {
      if (options?.resumeIfActive && sameStart(active.start, start)) return
      endGameSession('abandoned')
    }
    active = {
      start: { ...start },
      startedAt: Date.now(),
      stats: {
        difficulty: start.difficulty,
        daily_date: start.daily_date,
      },
      ended: false,
    }
    bindPageHide()
    track('game_start', {
      mode: start.mode,
      difficulty: start.difficulty,
      daily_date: start.daily_date,
    })
  } catch {
    // Analytics must never interrupt gameplay.
  }
}

export function updateGameSessionStats(stats: GameEndStats): void {
  if (!active || active.ended) return
  active.stats = { ...active.stats, ...stats }
}

export function endGameSession(reason: GameEndReason, stats?: GameEndStats): void {
  try {
    if (!active || active.ended) return
    if (stats) active.stats = { ...active.stats, ...stats }
    active.ended = true
    const duration_sec = Math.max(0, Math.round((Date.now() - active.startedAt) / 1000))
    track('game_end', {
      mode: active.start.mode,
      reason,
      duration_sec,
      score: active.stats.score,
      boards_cleared: active.stats.boards_cleared,
      cells_filled: active.stats.cells_filled,
      mistakes: active.stats.mistakes,
      best_streak: active.stats.best_streak,
      is_new_best: active.stats.is_new_best,
      difficulty: active.stats.difficulty ?? active.start.difficulty,
      daily_date: active.stats.daily_date ?? active.start.daily_date,
      trophy: active.stats.trophy,
    })
  } catch {
    // Analytics must never interrupt gameplay.
  }
}

export function isGameSessionActive(): boolean {
  return Boolean(active && !active.ended)
}

export function claimAnalyticsMount(): number {
  mountEpoch += 1
  return mountEpoch
}

export function releaseAnalyticsMount(epoch: number): void {
  const schedule = typeof queueMicrotask === 'function' ? queueMicrotask : (callback: () => void) => setTimeout(callback, 0)
  schedule(() => {
    if (mountEpoch === epoch) endGameSession('abandoned')
  })
}

export function resetAnalyticsForTests(): void {
  active = null
  pageHideBound = false
  mountEpoch = 0
}

export class GameSessionTracker {
  start(start: GameStartProps, options?: { resumeIfActive?: boolean }): void {
    startGameSession(start, options)
  }

  update(stats: GameEndStats): void {
    updateGameSessionStats(stats)
  }

  end(reason: GameEndReason, stats?: GameEndStats): void {
    endGameSession(reason, stats)
  }

  get active(): boolean {
    return isGameSessionActive()
  }
}

export const gameSessionTracker = new GameSessionTracker()
