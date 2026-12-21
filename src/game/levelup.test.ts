import { describe, expect, it } from 'vitest'
import { createGame, enterDigit, selectCell, toggleNotesMode } from './state'
import { fillProgress } from './progress'
import { loadGameplayPrefs, saveGameplayPrefs, loadTileStyle, saveTileStyle } from './prefs'
import { loadStats, recordSolve } from './stats'
import { nextMilestoneCallout } from './trophies'
import { memoryStore } from './storage'

const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
  .split('')
  .map(Number)
const solution = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
  .split('')
  .map(Number)

function fresh() {
  return createGame({
    id: 'free:easy',
    kind: 'free',
    difficulty: 'easy',
    puzzle,
    solution,
  })
}

describe('level-up gameplay helpers', () => {
  it('measures filled empty cells', () => {
    let game = fresh()
    const start = fillProgress(game)
    expect(start.filled).toBe(0)
    expect(start.pct).toBe(0)
    game = selectCell(game, 2)
    game = enterDigit(game, 4)
    const next = fillProgress(game)
    expect(next.filled).toBe(1)
    expect(next.pct).toBeGreaterThan(0)
  })

  it('leaves peer notes alone when auto-clear is off', () => {
    let game = fresh()
    game = selectCell(game, 3)
    game = toggleNotesMode(game)
    game = enterDigit(game, 4)
    game = toggleNotesMode(game)
    game = enterDigit(selectCell(game, 2), 4, { autoClearNotes: false })
    expect(game.values[2]).toBe(4)
    expect(game.notes[3] & (1 << 3)).toBeTruthy()
  })

  it('persists tile style, gameplay prefs, and solve stats', () => {
    const store = memoryStore()
    saveTileStyle(store, 'classic')
    expect(loadTileStyle(store)).toBe('classic')
    saveGameplayPrefs(store, {
      highlightMatches: false,
      autoClearNotes: false,
      timed: false,
    })
    expect(loadGameplayPrefs(store)).toEqual({
      highlightMatches: false,
      autoClearNotes: false,
      timed: false,
    })
    const first = recordSolve(store, 'easy', 120000)
    expect(first.newBest).toBe(true)
    const second = recordSolve(store, 'easy', 150000)
    expect(second.newBest).toBe(false)
    expect(loadStats(store).easy).toEqual({ solved: 2, bestMs: 120000 })
  })

  it('counts untimed and hinted solves without setting a best time', () => {
    const store = memoryStore()
    expect(recordSolve(store, 'hard', null).newBest).toBe(false)
    expect(loadStats(store).hard).toEqual({ solved: 1, bestMs: null })
    expect(recordSolve(store, 'hard', 300000).newBest).toBe(true)
  })

  it('carries the old Show timer setting over to timed', () => {
    const store = memoryStore()
    store.setItem('sudoku-blitz.prefs.v1', JSON.stringify({ showTimer: false }))
    expect(loadGameplayPrefs(store).timed).toBe(false)
    expect(loadGameplayPrefs(memoryStore()).timed).toBe(true)
  })

  it('describes the next daily trophy milestone', () => {
    expect(nextMilestoneCallout(2, 31)).toBe('8 more crowns for Bronze')
    expect(nextMilestoneCallout(12, 31)).toBe('8 more crowns for Silver')
    expect(nextMilestoneCallout(28, 31)).toBe('3 more crowns for Gold')
    expect(nextMilestoneCallout(31, 31)).toBe('Gold month complete')
  })
})
