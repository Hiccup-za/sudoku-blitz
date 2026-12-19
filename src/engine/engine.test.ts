import { describe, expect, it } from 'vitest'
import { generateDailyPuzzle } from './daily'
import { generatePuzzle } from './generator'
import { gradePuzzle } from './logic'
import { isSolvedGrid, isValidGrid, serializeGrid } from './grid'
import { countSolutions, hasUniqueSolution, solve } from './solver'
import { DIFFICULTIES, type Difficulty } from './types'

describe('sudoku engine', () => {
  it('counts a unique classic puzzle solution and stops at 2', () => {
    const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
      .split('')
      .map(Number)
    expect(countSolutions(puzzle, 2)).toBe(1)
    const solved = solve(puzzle)
    expect(solved).not.toBeNull()
    expect(isSolvedGrid(solved!)).toBe(true)
  })

  it('detects multi-solution boards', () => {
    const empty = Array.from({ length: 81 }, () => 0)
    expect(countSolutions(empty, 2)).toBe(2)
    expect(hasUniqueSolution(empty)).toBe(false)
  })

  it.each(DIFFICULTIES)('generates a valid unique %s puzzle', (difficulty: Difficulty) => {
    const generated = generatePuzzle({ difficulty, seed: 20261219 })
    expect(isValidGrid(generated.puzzle)).toBe(true)
    expect(hasUniqueSolution(generated.puzzle)).toBe(true)
    expect(countSolutions(generated.puzzle, 2)).toBe(1)
    const solved = solve(generated.puzzle)
    expect(solved).toEqual(generated.solution)
    expect(isSolvedGrid(generated.solution)).toBe(true)
    expect(gradePuzzle(generated.puzzle).difficulty).toBe(difficulty)
  }, 120000)

  it('grades the four logical tiers distinctly', () => {
    const grades = DIFFICULTIES.map((difficulty) => {
      const generated = generatePuzzle({ difficulty, seed: 77 + difficulty.length * 13 })
      return gradePuzzle(generated.puzzle).difficulty
    })
    expect(new Set(grades).size).toBe(4)
    expect(grades).toEqual(['easy', 'medium', 'hard', 'ultra'])
  }, 180000)

  it('generates the same daily puzzle for a date and different puzzles across dates', () => {
    const a = generateDailyPuzzle('2026-12-19')
    const b = generateDailyPuzzle('2026-12-19')
    const c = generateDailyPuzzle('2026-12-18')
    expect(serializeGrid(a.puzzle)).toBe(serializeGrid(b.puzzle))
    expect(serializeGrid(a.solution)).toBe(serializeGrid(b.solution))
    expect(a.difficulty).toBe(b.difficulty)
    expect(serializeGrid(a.puzzle)).not.toBe(serializeGrid(c.puzzle))
    expect(hasUniqueSolution(a.puzzle)).toBe(true)
    expect(hasUniqueSolution(c.puzzle)).toBe(true)
  }, 180000)
})
