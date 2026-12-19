import { mulberry32, randomSeed, shuffleInPlace } from './rng'

export type MiniSize = 4 | 6
export type BoardSize = 4 | 6 | 9

export function boxShape(size: BoardSize): { rows: number; cols: number } {
  if (size === 4) return { rows: 2, cols: 2 }
  if (size === 6) return { rows: 2, cols: 3 }
  return { rows: 3, cols: 3 }
}

function peersConflict(grid: number[], size: BoardSize, index: number, digit: number): boolean {
  const { rows: boxRows, cols: boxCols } = boxShape(size)
  const row = (index / size) | 0
  const col = index % size
  const boxRow = ((row / boxRows) | 0) * boxRows
  const boxCol = ((col / boxCols) | 0) * boxCols
  for (let i = 0; i < size * size; i++) {
    if (i === index || grid[i] !== digit) continue
    const r = (i / size) | 0
    const c = i % size
    if (r === row || c === col) return true
    if (r >= boxRow && r < boxRow + boxRows && c >= boxCol && c < boxCol + boxCols) return true
  }
  return false
}

export function countMiniSolutions(input: ArrayLike<number>, size: MiniSize, limit = 2): number {
  const grid = Array.from({ length: size * size }, (_, i) => input[i] || 0)
  let count = 0

  const search = (): boolean => {
    if (count >= limit) return true
    let best = -1
    let bestCount = size + 1
    let bestDigits: number[] = []
    for (let i = 0; i < grid.length; i++) {
      if (grid[i]) continue
      const digits: number[] = []
      for (let d = 1; d <= size; d++) {
        if (!peersConflict(grid, size, i, d)) digits.push(d)
      }
      if (digits.length === 0) return false
      if (digits.length < bestCount) {
        best = i
        bestCount = digits.length
        bestDigits = digits
        if (bestCount === 1) break
      }
    }
    if (best === -1) {
      count++
      return count >= limit
    }
    for (const d of bestDigits) {
      grid[best] = d
      if (search()) {
        grid[best] = 0
        return true
      }
      grid[best] = 0
    }
    return false
  }

  search()
  return count
}

export function hasUniqueMiniSolution(grid: ArrayLike<number>, size: MiniSize): boolean {
  return countMiniSolutions(grid, size, 2) === 1
}

function fillSolution(size: MiniSize, rng: () => number): number[] {
  const grid = Array.from({ length: size * size }, () => 0)
  const search = (index: number): boolean => {
    if (index === grid.length) return true
    const digits = shuffleInPlace(
      Array.from({ length: size }, (_, i) => i + 1),
      rng,
    )
    for (const d of digits) {
      if (peersConflict(grid, size, index, d)) continue
      grid[index] = d
      if (search(index + 1)) return true
      grid[index] = 0
    }
    return false
  }
  if (!search(0)) throw new Error(`Failed to generate a ${size}×${size} grid`)
  return grid
}

export interface MiniPuzzle {
  size: MiniSize
  puzzle: number[]
  solution: number[]
  clues: number
  seed: number
}

export function generateMiniPuzzle(size: MiniSize, seed = randomSeed()): MiniPuzzle {
  const rng = mulberry32(seed >>> 0)
  const solution = fillSolution(size, rng)
  const puzzle = solution.slice()
  const order = shuffleInPlace(
    Array.from({ length: size * size }, (_, i) => i),
    rng,
  )
  const floor = size === 4 ? 6 : 14
  for (const index of order) {
    if (puzzle.filter(Boolean).length <= floor) break
    const backup = puzzle[index]
    puzzle[index] = 0
    if (!hasUniqueMiniSolution(puzzle, size)) puzzle[index] = backup
  }
  return {
    size,
    puzzle,
    solution,
    clues: puzzle.filter(Boolean).length,
    seed: seed >>> 0,
  }
}
