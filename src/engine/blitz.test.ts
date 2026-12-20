import { describe, expect, it } from 'vitest'
import { generatePuzzle } from './generator'
import {
  applyCorrectHit,
  applyWrongHit,
  baseScore,
  blitzHeat,
  createCasualScoreState,
  createScoreState,
  dailyBlitzSeed,
  generateDailyBlitzPuzzle,
  isFever,
  isImmediatelyDeducible,
  multiplierForStreak,
  pickSpotlight,
  runExpired,
  speedTier,
  spotlightOrder,
  tickClock,
  zoneWaveCells,
} from './blitz'

describe('sudoku blitz engine', () => {
  it('picks an immediately deducible empty cell on an easy board', () => {
    const puzzle = generatePuzzle({ difficulty: 'easy', seed: 20261220 })
    const target = pickSpotlight(puzzle.puzzle, puzzle.solution, null, 'easy', 0)
    expect(target).not.toBeNull()
    expect(puzzle.puzzle[target!.index]).toBe(0)
    expect(target!.digit).toBe(puzzle.solution[target!.index])
    expect(isImmediatelyDeducible(puzzle.puzzle, target!.index, 0)).toBe(true)
    expect(['FH', 'HB', 'HL', 'NS']).toContain(target!.kind)
  }, 30000)

  it('keeps spotlighting deducible cells through a full easy solve order', () => {
    const puzzle = generatePuzzle({ difficulty: 'easy', seed: 77 })
    const values = puzzle.puzzle.slice()
    const order = spotlightOrder(puzzle.puzzle, puzzle.solution, 'easy', 0)
    expect(order.length).toBe(values.filter((v) => !v).length)
    for (const index of order) {
      expect(isImmediatelyDeducible(values, index, 0)).toBe(true)
      values[index] = puzzle.solution[index]
    }
    expect(values).toEqual(puzzle.solution)
  }, 30000)

  it('maps speed tiers and base scores', () => {
    expect(speedTier(1499)).toBe('blitz')
    expect(speedTier(1500)).toBe('fast')
    expect(speedTier(2999)).toBe('fast')
    expect(speedTier(3000)).toBe('clean')
    expect(speedTier(4999)).toBe('clean')
    expect(speedTier(5000)).toBe('normal')
    expect(baseScore('blitz')).toBe(300)
    expect(baseScore('fast')).toBe(200)
    expect(baseScore('clean')).toBe(120)
    expect(baseScore('normal')).toBe(60)
  })

  it('escalates the streak multiplier and enters fever at 8', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(multiplierForStreak)).toEqual([1, 2, 3, 4, 5, 6, 8, 10, 10])
    expect(isFever(7)).toBe(false)
    expect(isFever(8)).toBe(true)

    let state = createScoreState()
    const values = Array.from({ length: 81 }, () => 1)
    for (let i = 0; i < 8; i++) {
      values[i] = 0
    }
    // Use a nearly empty marker board only for zone checks: fill after each synthetic hit.
    const board = Array.from({ length: 81 }, (_, i) => (i === 0 ? 0 : 1))
    for (let hit = 1; hit <= 8; hit++) {
      board[0] = 1
      const result = applyCorrectHit(state, 800, board, 0)
      state = result.state
      expect(state.streak).toBe(hit)
      expect(state.multiplier).toBe(multiplierForStreak(hit))
    }
    expect(state.fever).toBe(true)
    expect(state.multiplier).toBe(10)
    expect(state.blitzHits).toBe(8)
  })

  it('scores a fast hit with the current multiplier and detects a zone clear', () => {
    const values = Array.from({ length: 81 }, () => 1)
    values[8] = 0
    let state = createScoreState()
    state = applyCorrectHit(state, 900, values.map((v, i) => (i === 8 ? 0 : v)), 0).state
    // First hit on a filled board is not realistic; score a clean isolated cell instead.
    const open = Array.from({ length: 81 }, () => 0)
    open[0] = 5
    state = createScoreState()
    const first = applyCorrectHit(state, 1200, open, 0)
    expect(first.tier).toBe('blitz')
    expect(first.gained).toBe(300)
    expect(first.state.multiplier).toBe(1)

    const rowClear = Array.from({ length: 81 }, (_, i) => (i < 9 ? 1 : 0))
    const zoned = applyCorrectHit(createScoreState(), 2000, rowClear, 8)
    expect(zoned.tier).toBe('fast')
    expect(zoned.zones).toBe(1)
    expect(zoned.gained).toBe(200 * 1 + 1000 * 1)
    expect(zoned.state.timeMs).toBe(90_000 + 5000)
    expect(zoneWaveCells(rowClear, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])

    const boxClear = Array.from({ length: 81 }, (_, i) => (i < 3 || (i >= 9 && i < 12) || (i >= 18 && i < 21) ? 1 : 0))
    expect(zoneWaveCells(boxClear, 20)).toEqual([0, 1, 2, 9, 10, 11, 18, 19, 20])
  })

  it('resets the streak and deducts time on a wrong tap', () => {
    let state = createScoreState()
    const board = Array.from({ length: 81 }, () => 0)
    board[0] = 4
    state = applyCorrectHit(state, 700, board, 0).state
    state = applyCorrectHit(state, 700, board, 0).state
    expect(state.streak).toBe(2)
    const wrong = applyWrongHit(state)
    expect(wrong.streak).toBe(0)
    expect(wrong.multiplier).toBe(1)
    expect(wrong.fever).toBe(false)
    expect(wrong.timeMs).toBe(state.timeMs - 3000)
    expect(wrong.score).toBe(state.score)
  })

  it('seeds Daily Blitz puzzles and target order from YYYY-MM-DD', () => {
    expect(dailyBlitzSeed('2026-12-20')).toBe(dailyBlitzSeed('2026-12-20'))
    expect(dailyBlitzSeed('2026-12-20')).not.toBe(dailyBlitzSeed('2026-12-21'))
    const a = generateDailyBlitzPuzzle('2026-12-20')
    const b = generateDailyBlitzPuzzle('2026-12-20')
    expect(a.puzzle).toEqual(b.puzzle)
    expect(a.solution).toEqual(b.solution)
    expect(spotlightOrder(a.puzzle, a.solution, 'easy', 0)).toEqual(spotlightOrder(b.puzzle, b.solution, 'easy', 0))
    const other = generateDailyBlitzPuzzle('2026-12-21')
    expect(other.puzzle).not.toEqual(a.puzzle)
  }, 30000)

  it('raises heat as the run escalates', () => {
    expect(blitzHeat(0, 0, 0)).toBe(0)
    expect(blitzHeat(2, 6, 30)).toBeGreaterThan(0)
  })

  it('keeps Casual Blitz untimed with full speed and zone scoring', () => {
    const casual = createCasualScoreState()
    expect(casual.timeMs).toBe(0)
    expect(runExpired(casual.timeMs, false)).toBe(false)
    expect(runExpired(0, true)).toBe(true)
    expect(tickClock(casual, 90_000).timeMs).toBe(0)

    const open = Array.from({ length: 81 }, () => 0)
    open[0] = 5
    const first = applyCorrectHit(casual, 1200, open, 0, { timed: false })
    expect(first.tier).toBe('blitz')
    expect(first.gained).toBe(300)
    expect(first.state.multiplier).toBe(1)
    expect(first.state.timeMs).toBe(0)

    open[1] = 6
    const second = applyCorrectHit(first.state, 800, open, 1, { timed: false })
    expect(second.tier).toBe('blitz')
    expect(second.state.streak).toBe(2)
    expect(second.state.multiplier).toBe(2)
    expect(second.gained).toBe(300 * 2)
    expect(second.state.timeMs).toBe(0)

    const rowClear = Array.from({ length: 81 }, (_, i) => (i < 9 ? 1 : 0))
    const zoned = applyCorrectHit(createCasualScoreState(), 2000, rowClear, 8, { timed: false })
    expect(zoned.tier).toBe('fast')
    expect(zoned.zones).toBe(1)
    expect(zoned.gained).toBe(200 * 1 + 1000 * 1)
    expect(zoned.state.timeMs).toBe(0)

    const filled = Array.from({ length: 81 }, () => 1)
    const jackpot = applyCorrectHit(second.state, 4000, filled, 80, { timed: false })
    expect(jackpot.boardClear).toBe(true)
    expect(jackpot.zones).toBe(3)
    expect(jackpot.gained).toBe(120 * 3 + 3 * 1000 * 3 + 5000)
    expect(jackpot.state.timeMs).toBe(0)

    const wrong = applyWrongHit(second.state, { timed: false })
    expect(wrong.streak).toBe(0)
    expect(wrong.multiplier).toBe(1)
    expect(wrong.timeMs).toBe(0)
    expect(wrong.score).toBe(second.state.score)
  })

  it('always spotlights a valid empty cell on generated boards', () => {
    for (const seed of [11, 29, 2026]) {
      const puzzle = generatePuzzle({ difficulty: 'easy', seed })
      const target = pickSpotlight(puzzle.puzzle, puzzle.solution, null, 'easy', 0)
      expect(target).not.toBeNull()
      expect(target!.index).toBeGreaterThanOrEqual(0)
      expect(target!.index).toBeLessThan(81)
      expect(puzzle.puzzle[target!.index]).toBe(0)
      expect(isImmediatelyDeducible(puzzle.puzzle, target!.index, 0)).toBe(true)
    }
  }, 30000)
})
