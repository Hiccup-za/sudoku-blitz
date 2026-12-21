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
  canErase,
  createGame,
  digitOutcome,
  enterDigit,
  eraseNotes,
  freeGameId,
  giveHint,
  redo,
  resetBoard,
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

  it('refuses a wrong digit, counts it, and leaves the cell empty and selected', () => {
    let game = selectCell(fresh(), 2)
    expect(digitOutcome(game, 5)).toBe('rejected')
    game = enterDigit(game, 5)
    expect(game.values[2]).toBe(0)
    expect(game.mistakes).toBe(1)
    expect(game.selected).toBe(2)
    expect(game.history).toHaveLength(0)
    expect(digitOutcome(game, 4)).toBe('placed')
    expect(enterDigit(game, 4).values[2]).toBe(4)
  })

  it('never carries a digit over to the next cell that is selected', () => {
    let game = enterDigit(selectCell(fresh(), 2), 4)
    game = selectCell(game, 3)
    expect(game.values[3]).toBe(0)
    game = enterDigit(selectCell(game, 3), 1)
    game = selectCell(game, 5)
    expect(game.values[3]).toBe(0)
    expect(game.values[5]).toBe(0)
  })

  it('ignores digits with nothing selected and locks cells that are already right', () => {
    let game = fresh()
    expect(game.selected).toBeNull()
    expect(digitOutcome(game, 4)).toBe('ignored')
    expect(enterDigit(game, 4)).toBe(game)
    game = enterDigit(selectCell(game, 2), 4)
    expect(game.selected).toBe(2)
    expect(digitOutcome(game, 4)).toBe('ignored')
    expect(enterDigit(game, 9).values[2]).toBe(4)
    expect(enterDigit(game, 9).mistakes).toBe(0)
  })

  it('clears notes but not placed digits', () => {
    let game = toggleNotesMode(selectCell(fresh(), 2))
    expect(canErase(game)).toBe(false)
    game = enterDigit(enterDigit(game, 1), 2)
    expect(canErase(game)).toBe(true)
    game = eraseNotes(game)
    expect(game.notes[2]).toBe(0)
    game = enterDigit(toggleNotesMode(game), 4)
    expect(eraseNotes(game).values[2]).toBe(4)
  })

  it('hint fills the selected cell', () => {
    const game = giveHint(selectCell(fresh(), 2))
    expect(game.values[2]).toBe(4)
    expect(game.hintsUsed).toBe(1)
  })

  it('restarting clears the clock along with the board', () => {
    let game = enterDigit(selectCell(fresh(), 2), 4)
    game = { ...game, elapsedMs: 90_000, mistakes: 3 }
    const again = resetBoard(game)
    expect(again.elapsedMs).toBe(0)
    expect(again.mistakes).toBe(0)
    expect(again.values).toEqual(game.puzzle)
  })

  it('drops wrong digits and defaults to timed when loading an older save', () => {
    const store = memoryStore()
    const game = fresh()
    const values = game.values.slice()
    values[2] = 9
    values[3] = 6
    saveGame(store, { ...game, values, history: [{ values, notes: game.notes }] })
    const raw = JSON.parse(store.getItem('sudoku-blitz.games.v1')!)
    delete raw['free:easy'].timed
    store.setItem('sudoku-blitz.games.v1', JSON.stringify(raw))
    const restored = loadGame(store, 'free:easy')!
    expect(restored.values[2]).toBe(0)
    expect(restored.values[3]).toBe(6)
    expect(restored.history[0].values[2]).toBe(0)
    expect(restored.timed).toBe(true)
  })

  it('keeps timed and untimed puzzles in separate saves', () => {
    expect(freeGameId('easy')).toBe('free:easy')
    expect(freeGameId('easy', false)).not.toBe(freeGameId('easy', true))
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
    expect(isPlayableDate('2026-12-19', '2026-12-19')).toBe(true)
    expect(isPlayableDate('2026-12-01', '2026-12-19')).toBe(true)
    expect(isPlayableDate('2026-11-30', '2026-12-19')).toBe(false)
    expect(isPlayableDate('2025-12-10', '2026-12-19')).toBe(false)
    expect(isPlayableDate('2026-12-31', '2027-01-01')).toBe(false)
    expect(monthlyCompletionCount(map, 2026, 12)).toBe(1)
    expect(yearlyCompletionCount(map, 2026)).toBe(1)
    expect(computeStreaks(map, '2026-12-19').current).toBe(1)
  })
})
