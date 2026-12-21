import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  endGameSession,
  GameSessionTracker,
  resetAnalyticsForTests,
  startGameSession,
  stripUndefined,
  updateGameSessionStats,
} from './analytics'

type TrackFn = (eventName: string, properties?: Record<string, string | number | boolean>) => void

function installWindow(track?: TrackFn) {
  const listeners = new Map<string, Set<() => void>>()
  const win = {
    databuddy: track ? { track } : undefined,
    addEventListener(type: string, listener: () => void) {
      const bucket = listeners.get(type) ?? new Set()
      bucket.add(listener)
      listeners.set(type, bucket)
    },
    removeEventListener(type: string, listener: () => void) {
      listeners.get(type)?.delete(listener)
    },
    dispatch(type: string) {
      for (const listener of listeners.get(type) ?? []) listener()
    },
  }
  vi.stubGlobal('window', win)
  return win
}

describe('analytics', () => {
  beforeEach(() => {
    resetAnalyticsForTests()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-21T12:00:00Z'))
  })

  afterEach(() => {
    resetAnalyticsForTests()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('emits game_start payloads for each mode', () => {
    const track = vi.fn()
    installWindow(track)

    startGameSession({ mode: 'blitz' })
    expect(track).toHaveBeenLastCalledWith('game_start', { mode: 'blitz' })

    startGameSession({ mode: 'casual' })
    expect(track).toHaveBeenCalledWith('game_end', expect.objectContaining({ mode: 'blitz', reason: 'abandoned' }))
    expect(track).toHaveBeenLastCalledWith('game_start', { mode: 'casual' })

    startGameSession({ mode: 'daily', daily_date: '2026-12-21' })
    expect(track).toHaveBeenLastCalledWith('game_start', { mode: 'daily', daily_date: '2026-12-21' })

    startGameSession({ mode: 'classic', difficulty: 'hard' })
    expect(track).toHaveBeenLastCalledWith('game_start', { mode: 'classic', difficulty: 'hard' })
  })

  it('emits completed and abandoned game_end payloads with duration and stats', () => {
    const track = vi.fn()
    installWindow(track)

    startGameSession({ mode: 'blitz' })
    vi.setSystemTime(new Date('2026-12-21T12:00:04.400Z'))
    endGameSession('completed', {
      score: 18400,
      boards_cleared: 3,
      cells_filled: 42,
      mistakes: 2,
      best_streak: 11,
      is_new_best: true,
    })

    expect(track).toHaveBeenLastCalledWith('game_end', {
      mode: 'blitz',
      reason: 'completed',
      duration_sec: 4,
      score: 18400,
      boards_cleared: 3,
      cells_filled: 42,
      mistakes: 2,
      best_streak: 11,
      is_new_best: true,
    })

    startGameSession({ mode: 'daily', daily_date: '2026-12-21' })
    updateGameSessionStats({
      score: 900,
      boards_cleared: 0,
      cells_filled: 8,
      mistakes: 1,
      best_streak: 4,
      daily_date: '2026-12-21',
      trophy: 'bronze',
    })
    vi.setSystemTime(new Date('2026-12-21T12:00:07.600Z'))
    endGameSession('abandoned')

    expect(track).toHaveBeenLastCalledWith('game_end', {
      mode: 'daily',
      reason: 'abandoned',
      duration_sec: 3,
      score: 900,
      boards_cleared: 0,
      cells_filled: 8,
      mistakes: 1,
      best_streak: 4,
      daily_date: '2026-12-21',
      trophy: 'bronze',
    })
  })

  it('fires game_end at most once and resets cleanly for a new session', () => {
    const track = vi.fn()
    installWindow(track)
    const tracker = new GameSessionTracker()

    tracker.start({ mode: 'classic', difficulty: 'easy' })
    tracker.end('completed', { cells_filled: 12, mistakes: 1, difficulty: 'easy' })
    tracker.end('abandoned', { cells_filled: 99, mistakes: 9, difficulty: 'easy' })
    endGameSession('abandoned')

    const endCalls = track.mock.calls.filter(([name]) => name === 'game_end')
    expect(endCalls).toHaveLength(1)
    expect(endCalls[0]?.[1]).toMatchObject({ reason: 'completed', cells_filled: 12, mistakes: 1 })

    tracker.start({ mode: 'classic', difficulty: 'ultra' })
    tracker.end('abandoned', { cells_filled: 3, mistakes: 0, difficulty: 'ultra' })

    expect(track.mock.calls.filter(([name]) => name === 'game_start')).toHaveLength(2)
    expect(track.mock.calls.filter(([name]) => name === 'game_end')).toHaveLength(2)
    expect(track).toHaveBeenLastCalledWith(
      'game_end',
      expect.objectContaining({ mode: 'classic', reason: 'abandoned', difficulty: 'ultra', cells_filled: 3 }),
    )
  })

  it('is a safe no-op when window.databuddy is missing', () => {
    installWindow()
    expect(() => {
      startGameSession({ mode: 'blitz' })
      updateGameSessionStats({ score: 10, mistakes: 1 })
      endGameSession('completed', { score: 10, mistakes: 1 })
    }).not.toThrow()
  })

  it('never throws when databuddy.track throws', () => {
    installWindow(() => {
      throw new Error('blocked')
    })
    expect(() => {
      startGameSession({ mode: 'casual' })
      endGameSession('abandoned', { score: 0 })
    }).not.toThrow()
  })

  it('strips undefined fields before tracking', () => {
    const track = vi.fn()
    installWindow(track)

    expect(stripUndefined({ mode: 'blitz', difficulty: undefined, daily_date: undefined, score: 0, flag: false })).toEqual({
      mode: 'blitz',
      score: 0,
      flag: false,
    })

    startGameSession({ mode: 'blitz', difficulty: undefined, daily_date: undefined })
    endGameSession('completed', {
      score: 1200,
      boards_cleared: 1,
      cells_filled: 5,
      mistakes: 0,
      best_streak: 5,
      is_new_best: false,
      difficulty: undefined,
      daily_date: undefined,
      trophy: undefined,
    })

    for (const [, properties] of track.mock.calls) {
      expect(properties).toBeTruthy()
      expect(Object.values(properties ?? {}).every((value) => value !== undefined)).toBe(true)
      expect(properties).not.toHaveProperty('difficulty')
      expect(properties).not.toHaveProperty('daily_date')
      expect(properties).not.toHaveProperty('trophy')
    }
  })

  it('ends an active session as abandoned on pagehide', () => {
    const track = vi.fn()
    const win = installWindow(track)

    startGameSession({ mode: 'casual' })
    updateGameSessionStats({ score: 250, boards_cleared: 1, cells_filled: 9, mistakes: 0, best_streak: 6 })
    win.dispatch('pagehide')
    win.dispatch('pagehide')

    const endCalls = track.mock.calls.filter(([name]) => name === 'game_end')
    expect(endCalls).toHaveLength(1)
    expect(endCalls[0]?.[1]).toMatchObject({
      mode: 'casual',
      reason: 'abandoned',
      score: 250,
      boards_cleared: 1,
      cells_filled: 9,
      best_streak: 6,
    })
  })
})
