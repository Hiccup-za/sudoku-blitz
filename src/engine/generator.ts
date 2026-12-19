import { cloneGrid, clueCount, emptyGrid, isValidGrid } from './grid'
import { canSolveWith, gradePuzzle } from './logic'
import { mulberry32, randomSeed, shuffleInPlace } from './rng'
import { hasUniqueSolution, solve } from './solver'
import {
  CELLS,
  type CellValue,
  type Difficulty,
  type Grid,
  type Puzzle,
} from './types'

const MAX_ATTEMPTS: Record<Difficulty, number> = {
  easy: 16,
  medium: 36,
  hard: 80,
  ultra: 60,
}

const DIG_ORDERS: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 10,
  ultra: 4,
}

function fillDiagonalBoxes(grid: Grid, rng: () => number): void {
  for (const box of [0, 4, 8]) {
    const digits = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)
    const br = ((box / 3) | 0) * 3
    const bc = (box % 3) * 3
    let k = 0
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[(br + r) * 9 + (bc + c)] = digits[k++] as CellValue
      }
    }
  }
}

function fillRemaining(grid: Grid, rng: () => number): boolean {
  const findEmpty = (): number => {
    for (let i = 0; i < CELLS; i++) if (!grid[i]) return i
    return -1
  }

  const search = (): boolean => {
    const index = findEmpty()
    if (index === -1) return true
    const digits = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)
    const r = (index / 9) | 0
    const c = index % 9
    for (const d of digits) {
      let ok = true
      for (let i = 0; i < 9; i++) {
        if (grid[r * 9 + i] === d || grid[i * 9 + c] === d) {
          ok = false
          break
        }
      }
      if (ok) {
        const br = ((r / 3) | 0) * 3
        const bc = ((c / 3) | 0) * 3
        for (let rr = 0; rr < 3 && ok; rr++) {
          for (let cc = 0; cc < 3; cc++) {
            if (grid[(br + rr) * 9 + (bc + cc)] === d) {
              ok = false
              break
            }
          }
        }
      }
      if (!ok) continue
      grid[index] = d as CellValue
      if (search()) return true
      grid[index] = 0
    }
    return false
  }

  return search()
}

export function generateSolution(rng: () => number): Grid {
  for (let attempt = 0; attempt < 8; attempt++) {
    const grid = emptyGrid()
    fillDiagonalBoxes(grid, rng)
    if (fillRemaining(grid, rng)) return grid
  }
  throw new Error('Failed to generate a complete Sudoku grid')
}

function matchesDifficulty(puzzle: Grid, target: Difficulty): boolean {
  const grade = gradePuzzle(puzzle)
  if (target === 'ultra') return grade.difficulty === 'ultra' && !canSolveWith(puzzle, 'hard')
  return grade.difficulty === target
}

function digForDifficulty(solution: Grid, rng: () => number, target: Difficulty): Grid | null {
  const puzzle = cloneGrid(solution)
  const order = shuffleInPlace(
    Array.from({ length: CELLS }, (_, i) => i),
    rng,
  )
  let matched: Grid | null = null
  for (const index of order) {
    if (!puzzle[index]) continue
    const backup = puzzle[index]
    puzzle[index] = 0
    if (!hasUniqueSolution(puzzle)) {
      puzzle[index] = backup
      continue
    }

    if (target === 'easy') {
      if (!canSolveWith(puzzle, 'easy')) {
        puzzle[index] = backup
        continue
      }
      matched = cloneGrid(puzzle)
      if (clueCount(puzzle) <= 36) break
      continue
    }

    const clues = clueCount(puzzle)
    if (clues > 40) continue
    if (target === 'medium' && canSolveWith(puzzle, 'easy')) continue
    if (target === 'hard' && canSolveWith(puzzle, 'medium')) continue
    if (target === 'ultra' && canSolveWith(puzzle, 'hard')) continue
    if (matchesDifficulty(puzzle, target)) {
      matched = cloneGrid(puzzle)
    }
  }

  return matched
}

function buildPuzzle(solution: Grid, puzzle: Grid, seed: number, difficulty: Difficulty): Puzzle {
  const grade = gradePuzzle(puzzle)
  return {
    puzzle: cloneGrid(puzzle),
    solution: cloneGrid(solution),
    difficulty,
    clues: clueCount(puzzle),
    seed,
    techniques: grade.techniques,
  }
}

export interface GenerateOptions {
  difficulty: Difficulty
  seed?: number
  maxAttempts?: number
}

export function generatePuzzle(options: GenerateOptions): Puzzle {
  const difficulty = options.difficulty
  const baseSeed = options.seed ?? randomSeed()
  const attempts = options.maxAttempts ?? MAX_ATTEMPTS[difficulty]

  for (let attempt = 0; attempt < attempts; attempt++) {
    const seed = (baseSeed + attempt * 0x9e3779b9) >>> 0
    const rng = mulberry32(seed)
    const solution = generateSolution(rng)
    let puzzle: Grid | null = null
    for (let order = 0; order < DIG_ORDERS[difficulty]; order++) {
      puzzle = digForDifficulty(solution, rng, difficulty)
      if (puzzle) break
    }
    if (!puzzle) continue
    if (!isValidGrid(puzzle) || !hasUniqueSolution(puzzle)) continue
    if (!matchesDifficulty(puzzle, difficulty)) continue
    const solved = solve(puzzle)
    if (!solved) continue
    return buildPuzzle(solved, puzzle, seed, difficulty)
  }

  throw new Error(`Unable to generate a unique ${difficulty} puzzle`)
}

export function generatePuzzleSafe(options: GenerateOptions): Puzzle {
  try {
    return generatePuzzle(options)
  } catch {
    return generatePuzzle({ ...options, maxAttempts: (options.maxAttempts ?? 40) + 80 })
  }
}
