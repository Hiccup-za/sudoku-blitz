import { describe, expect, it } from 'vitest'
import { bitOf } from '../engine/grid'
import {
  computeStreaks,
  dayStatus,
  isPlayableDate,
  loadDailyMap,
  monthlyCompletionCount,
  upsertDailyRecord,
  yearlyCompletionCount,
} from './calendar'
import { loadGame, saveGame } from './persist'
import {
  conflictsOf,
  createGame,
  enterDigit,
  eraseCell,
  giveHint,
  redo,
  selectCell,
  toggleNotesMode,
  undo,
} from './state'
import { memoryStore } from './storage'

const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
  .split('')
  .map((n) => Number(n)) as Array<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9>
const solution = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
  .split('')
  .map((n) => Number(n)) as Array<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9>

function fresh() {
  return createGame({
    id: 'free:easy',
    kind: 'free',
    difficulty: 'easy',
    puzzle,
    solution,
  })
}

describe('gameplay state', () => {
  it('places digits, supports undo/redo, and tracks notes', () => {
    let game = fresh()
    game = selectCell(game, 2)
    game = enterDigit(game, 4)
    expect(game.values[2]).toBe(4)
    game = undo(game)
    expect(game.values[2]).toBe(0)
    game = redo(game)
    expect(game.values[2]).toBe(4)

    game = selectCell(game, 3)
    game = toggleNotesMode(game)
    game = enterDigit(game, 6)
    game = enterDigit(game, 7)
    expect(game.notes[3] & bitOf(6)).toBeTruthy()
    expect(game.notes[3] & bitOf(7)).toBeTruthy()
  })

  it('auto-clears conflicting pencil marks when a digit is placed', () => {
    let game = fresh()
    game = selectCell(game, 3)
    game = toggleNotesMode(game)
    game = enterDigit(game, 6)
    game = selectCell(game, 2)
    game = toggleNotesMode(game)
    game = enterDigit(game, 4)
    expect(game.values[2]).toBe(4)
    expect(game.notes[3] & bitOf(4)).toBe(0)
    expect(game.notes[3] & bitOf(6)).toBeTruthy()
  })

  it('detects live conflicts', () => {
    let game = fresh()
    game = selectCell(game, 2)
    game = enterDigit(game, 5)
    const conflicts = conflictsOf(game)
    expect(conflicts[0]).toBe(true)
    expect(conflicts[2]).toBe(true)
  })

  it('starts Classic with no selected cell and keeps that cell after a placement', () => {
    let game = fresh()
    expect(game.selected).toBeNull()
    game = enterDigit(game, 4)
    expect(game.values[2]).toBe(0)
    game = selectCell(game, 2)
    game = enterDigit(game, 4)
    expect(game.values[2]).toBe(4)
    expect(game.selected).toBe(2)
    game = eraseCell(game)
    expect(game.values[2]).toBe(0)
    expect(game.selected).toBe(2)
  })

  it('erase and hint mutate the selected cell', () => {
    let game = fresh()
    game = selectCell(game, 2)
    game = enterDigit(game, 4)
    game = eraseCell(game)
    expect(game.values[2]).toBe(0)
    game = giveHint(game)
    expect(game.values[2]).toBe(4)
    expect(game.hintsUsed).toBe(1)
  })

  it('persists in-progress games and daily calendar records', () => {
    const store = memoryStore()
    let game = fresh()
    game = selectCell(game, 2)
    game = enterDigit(game, 4)
    saveGame(store, game)
    const restored = loadGame(store, 'free:easy')
    expect(restored?.values[2]).toBe(4)

    upsertDailyRecord(store, {
      dateKey: '2026-12-18',
      difficulty: 'hard',
      status: 'completed',
      elapsedMs: 125000,
      completedAt: 1,
    })
    upsertDailyRecord(store, {
      dateKey: '2026-12-19',
      difficulty: 'ultra',
      status: 'in-progress',
      elapsedMs: 4000,
    })
    const map = loadDailyMap(store)
    expect(dayStatus('2026-12-18', '2026-12-19', map)).toBe('completed')
    expect(dayStatus('2026-12-19', '2026-12-19', map)).toBe('in-progress')
    expect(dayStatus('2026-12-20', '2026-12-19', map)).toBe('future')
    expect(isPlayableDate('2026-12-20', '2026-12-19')).toBe(false)
    expect(isPlayableDate('2026-12-01', '2026-12-19')).toBe(true)
    expect(monthlyCompletionCount(map, 2026, 12)).toBe(1)
    expect(yearlyCompletionCount(map, 2026)).toBe(1)
    expect(computeStreaks(map, '2026-12-19').current).toBe(1)
  })
})
