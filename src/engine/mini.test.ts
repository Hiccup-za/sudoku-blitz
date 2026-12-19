import { describe, expect, it } from 'vitest'
import { countMiniSolutions, generateMiniPuzzle, hasUniqueMiniSolution } from './mini'

describe('mini sudoku engine', () => {
  it('generates a unique 4×4 puzzle', () => {
    const generated = generateMiniPuzzle(4, 20261219)
    expect(generated.puzzle).toHaveLength(16)
    expect(generated.solution).toHaveLength(16)
    expect(generated.clues).toBeGreaterThanOrEqual(6)
    expect(hasUniqueMiniSolution(generated.puzzle, 4)).toBe(true)
    expect(countMiniSolutions(generated.puzzle, 4, 2)).toBe(1)
    expect(countMiniSolutions(generated.solution, 4, 2)).toBe(1)
  })

  it('generates a unique 6×6 puzzle', () => {
    const generated = generateMiniPuzzle(6, 77)
    expect(generated.puzzle).toHaveLength(36)
    expect(generated.solution).toHaveLength(36)
    expect(generated.clues).toBeGreaterThanOrEqual(14)
    expect(hasUniqueMiniSolution(generated.puzzle, 6)).toBe(true)
    expect(countMiniSolutions(generated.puzzle, 6, 2)).toBe(1)
  })

  it('detects multi-solution mini boards', () => {
    const empty4 = Array.from({ length: 16 }, () => 0)
    expect(countMiniSolutions(empty4, 4, 2)).toBe(2)
    expect(hasUniqueMiniSolution(empty4, 4)).toBe(false)
  })

  it('is deterministic for the same seed', () => {
    const a = generateMiniPuzzle(4, 99)
    const b = generateMiniPuzzle(4, 99)
    expect(a.puzzle).toEqual(b.puzzle)
    expect(a.solution).toEqual(b.solution)
  })
})
