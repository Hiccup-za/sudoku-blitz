import { describe, expect, it } from 'vitest'
import { generatePuzzle } from './generator'
import { BOX_OF, COL_OF, ROW_OF } from './grid'
import {
  labelSpotlightCell,
  pickSpotlight,
  poolACells,
  type LastMove,
  type Profile,
} from './spotlight'
import type { Difficulty } from './types'

const PROFILES: Profile[] = ['easy', 'medium', 'hard']

function sharesLocal(a: number, b: number): boolean {
  return ROW_OF[a] === ROW_OF[b] || COL_OF[a] === COL_OF[b] || BOX_OF[a] === BOX_OF[b]
}

function boxCheb(a: number, b: number): number {
  return Math.max(
    Math.abs(((BOX_OF[a] / 3) | 0) - ((BOX_OF[b] / 3) | 0)),
    Math.abs((BOX_OF[a] % 3) - (BOX_OF[b] % 3)),
  )
}

function isFullHouseCell(values: ArrayLike<number>, index: number): boolean {
  const emptyIn = (same: (i: number) => boolean) => {
    let empty = 0
    for (let i = 0; i < 81; i++) if (same(i) && !values[i]) empty++
    return empty === 1
  }
  return (
    emptyIn((i) => ROW_OF[i] === ROW_OF[index]) ||
    emptyIn((i) => COL_OF[i] === COL_OF[index]) ||
    emptyIn((i) => BOX_OF[i] === BOX_OF[index])
  )
}

function playBoard(difficulty: Difficulty, seed: number, profile: Profile) {
  const puzzle = generatePuzzle({ difficulty, seed })
  const values = puzzle.puzzle.slice()
  let lastMove: LastMove | null = null
  let eligible = 0
  let skipped = 0
  let steps = 0
  while (values.some((value) => !value)) {
    const pool = poolACells(values, puzzle.solution, profile)
    const target = pickSpotlight(values, puzzle.solution, lastMove, profile, 0)
    expect(target).not.toBeNull()
    expect(values[target!.index]).toBe(0)
    expect(target!.digit).toBe(puzzle.solution[target!.index])
    if (pool.length) expect(pool).toContain(target!.index)
    if (lastMove && pool.some((index) => sharesLocal(index, lastMove!.index))) {
      eligible++
      const teleported = !sharesLocal(target!.index, lastMove.index) && boxCheb(target!.index, lastMove.index) >= 2
      if (teleported) skipped++
    }
    values[target!.index] = puzzle.solution[target!.index]
    lastMove = { index: target!.index, digit: puzzle.solution[target!.index] }
    steps++
    expect(steps).toBeLessThan(82)
  }
  expect(values).toEqual(puzzle.solution)
  return { eligible, skipped, steps }
}

describe('human-flow spotlight', () => {
  it('returns a deterministic empty cell whose digit matches the solution', () => {
    const puzzle = generatePuzzle({ difficulty: 'easy', seed: 4242 })
    const first = pickSpotlight(puzzle.puzzle, puzzle.solution, null, 'easy', 0)
    const second = pickSpotlight(puzzle.puzzle, puzzle.solution, null, 'easy', 0)
    expect(first).toEqual(second)
    expect(first).not.toBeNull()
    expect(puzzle.puzzle[first!.index]).toBe(0)
    expect(first!.digit).toBe(puzzle.solution[first!.index])
    const pool = poolACells(puzzle.puzzle, puzzle.solution, 'easy')
    expect(pool.length).toBeGreaterThan(0)
    expect(pool).toContain(first!.index)
  }, 30000)

  it('never leaves Pool A while a single-step cell is open', () => {
    for (const profile of PROFILES) {
      const puzzle = generatePuzzle({ difficulty: 'medium', seed: 91 })
      const values = puzzle.puzzle.slice()
      let lastMove: LastMove | null = null
      for (let step = 0; step < 12; step++) {
        const pool = poolACells(values, puzzle.solution, profile)
        const target = pickSpotlight(values, puzzle.solution, lastMove, profile, 3)
        expect(target).not.toBeNull()
        if (pool.length) {
          expect(pool).toContain(target!.index)
          expect(['FH', 'HB', 'HL', 'NS']).toContain(target!.kind)
        }
        values[target!.index] = puzzle.solution[target!.index]
        lastMove = { index: target!.index, digit: puzzle.solution[target!.index] }
      }
    }
  }, 30000)

  it('lets a newly created Full House win on every profile', () => {
    let found = false
    for (const seed of [17, 23, 31, 42, 55, 68]) {
      const puzzle = generatePuzzle({ difficulty: 'easy', seed })
      const values = puzzle.puzzle.slice()
      let lastMove: LastMove | null = null
      while (values.some((value) => !value)) {
        const before = new Set(poolACells(values, puzzle.solution, 'easy'))
        const target = pickSpotlight(values, puzzle.solution, lastMove, 'easy', 0)
        expect(target).not.toBeNull()
        values[target!.index] = puzzle.solution[target!.index]
        lastMove = { index: target!.index, digit: puzzle.solution[target!.index] }
        const created = poolACells(values, puzzle.solution, 'easy').filter(
          (index) => !before.has(index) && sharesLocal(index, lastMove!.index) && isFullHouseCell(values, index),
        )
        if (created.length !== 1) continue
        for (const profile of PROFILES) {
          const next = pickSpotlight(values, puzzle.solution, lastMove, profile, 0)
          expect(next?.index).toBe(created[0])
          expect(next?.kind).toBe('FH')
        }
        found = true
        break
      }
      if (found) break
    }
    expect(found).toBe(true)
  }, 30000)

  it('prefers an unlocked box hidden single over a far sparse naked single', () => {
    let found = false
    for (const seed of [5, 12, 19, 27, 36, 44, 58, 71, 88, 2026]) {
      const puzzle = generatePuzzle({ difficulty: 'easy', seed })
      const values = puzzle.puzzle.slice()
      let lastMove: LastMove | null = null
      while (values.some((value) => !value)) {
        const before = new Set(poolACells(values, puzzle.solution, 'easy'))
        const target = pickSpotlight(values, puzzle.solution, lastMove, 'easy', 0)
        expect(target).not.toBeNull()
        values[target!.index] = puzzle.solution[target!.index]
        lastMove = { index: target!.index, digit: puzzle.solution[target!.index] }
        const pool = poolACells(values, puzzle.solution, 'easy')
        const hb = pool.filter(
          (index) =>
            !before.has(index) &&
            BOX_OF[index] === BOX_OF[lastMove!.index] &&
            labelSpotlightCell(values, puzzle.solution, index, 'easy') === 'HB',
        )
        const sparse = pool.filter(
          (index) =>
            labelSpotlightCell(values, puzzle.solution, index, 'easy') === 'NS' &&
            boxCheb(index, lastMove!.index) >= 2,
        )
        if (!hb.length || !sparse.length) continue
        for (const profile of PROFILES) {
          const next = pickSpotlight(values, puzzle.solution, lastMove, profile, 0)
          expect(next).not.toBeNull()
          expect(next!.kind).toBe('HB')
          expect(BOX_OF[next!.index]).toBe(BOX_OF[lastMove.index])
        }
        found = true
        break
      }
      if (found) break
    }
    expect(found).toBe(true)
  }, 30000)

  it('ranks a box hidden single above a sparse naked single on easy and medium', () => {
    let found = false
    for (const seed of [3, 8, 14, 21, 33, 48, 64, 77, 90, 101, 140, 180]) {
      const puzzle = generatePuzzle({ difficulty: 'easy', seed })
      const values = puzzle.puzzle.slice()
      const pool = poolACells(values, puzzle.solution, 'easy')
      const kinds = pool.map((index) => labelSpotlightCell(values, puzzle.solution, index, 'easy'))
      if (kinds.includes('FH') || !kinds.includes('HB') || !kinds.includes('NS')) continue
      for (const profile of ['easy', 'medium'] as Profile[]) {
        const target = pickSpotlight(values, puzzle.solution, null, profile, 0)
        expect(target?.kind).toBe('HB')
      }
      found = true
      break
    }
    expect(found).toBe(true)
  }, 30000)

  it('keeps self-played runs local and finishes every difficulty', () => {
    const cases: Array<{ difficulty: Difficulty; seed: number; profile: Profile }> = [
      { difficulty: 'easy', seed: 11, profile: 'easy' },
      { difficulty: 'medium', seed: 29, profile: 'medium' },
      { difficulty: 'hard', seed: 47, profile: 'hard' },
      { difficulty: 'ultra', seed: 63, profile: 'hard' },
    ]
    for (const entry of cases) {
      const result = playBoard(entry.difficulty, entry.seed, entry.profile)
      const rate = result.eligible ? result.skipped / result.eligible : 0
      expect(rate).toBeLessThanOrEqual(0.12)
    }
  }, 60000)
})
