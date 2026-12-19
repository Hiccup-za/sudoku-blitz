import { BOX_OF, COL_OF, ROW_OF, bitOf, cloneGrid, isValidGrid, popcount } from './grid'
import { ALL_CANDIDATES, CELLS, type CellValue, type Grid } from './types'

interface SearchState {
  grid: Int8Array
  rowUsed: Uint16Array
  colUsed: Uint16Array
  boxUsed: Uint16Array
}

function initState(input: ArrayLike<number>): SearchState | null {
  const grid = new Int8Array(CELLS)
  const rowUsed = new Uint16Array(9)
  const colUsed = new Uint16Array(9)
  const boxUsed = new Uint16Array(9)
  for (let i = 0; i < CELLS; i++) {
    const v = input[i] | 0
    grid[i] = v
    if (!v) continue
    if (v < 1 || v > 9) return null
    const bit = bitOf(v)
    const r = ROW_OF[i]
    const c = COL_OF[i]
    const b = BOX_OF[i]
    if (rowUsed[r] & bit || colUsed[c] & bit || boxUsed[b] & bit) return null
    rowUsed[r] |= bit
    colUsed[c] |= bit
    boxUsed[b] |= bit
  }
  return { grid, rowUsed, colUsed, boxUsed }
}

function chooseCell(state: SearchState): { index: number; mask: number } | null {
  let best = -1
  let bestMask = 0
  let bestCount = 10
  for (let i = 0; i < CELLS; i++) {
    if (state.grid[i]) continue
    const mask =
      ALL_CANDIDATES &
      ~(state.rowUsed[ROW_OF[i]] | state.colUsed[COL_OF[i]] | state.boxUsed[BOX_OF[i]])
    if (mask === 0) return { index: i, mask: 0 }
    const count = popcount(mask)
    if (count < bestCount) {
      bestCount = count
      best = i
      bestMask = mask
      if (count === 1) break
    }
  }
  if (best === -1) return null
  return { index: best, mask: bestMask }
}

function place(state: SearchState, index: number, bit: number, digit: number): void {
  state.grid[index] = digit
  state.rowUsed[ROW_OF[index]] |= bit
  state.colUsed[COL_OF[index]] |= bit
  state.boxUsed[BOX_OF[index]] |= bit
}

function unplace(state: SearchState, index: number, bit: number): void {
  state.grid[index] = 0
  state.rowUsed[ROW_OF[index]] ^= bit
  state.colUsed[COL_OF[index]] ^= bit
  state.boxUsed[BOX_OF[index]] ^= bit
}

function digitFromBit(bit: number): number {
  return 32 - Math.clz32(bit)
}

/**
 * Count solutions up to `limit` (default 2). Stops as soon as the limit is reached.
 * Returns 0 for invalid boards.
 */
export function countSolutions(input: ArrayLike<number>, limit = 2): number {
  const state = initState(input)
  if (!state) return 0
  let count = 0

  const search = (): boolean => {
    if (count >= limit) return true
    const choice = chooseCell(state)
    if (!choice) {
      count++
      return count >= limit
    }
    if (choice.mask === 0) return false
    let mask = choice.mask
    while (mask) {
      const bit = mask & -mask
      mask ^= bit
      place(state, choice.index, bit, digitFromBit(bit))
      if (search()) {
        unplace(state, choice.index, bit)
        return true
      }
      unplace(state, choice.index, bit)
    }
    return false
  }

  search()
  return count
}

export function hasUniqueSolution(input: ArrayLike<number>): boolean {
  return countSolutions(input, 2) === 1
}

export function solve(input: ArrayLike<number>): Grid | null {
  const state = initState(input)
  if (!state) return null
  let found: Grid | null = null

  const search = (): boolean => {
    const choice = chooseCell(state)
    if (!choice) {
      found = cloneGrid(state.grid)
      return true
    }
    if (choice.mask === 0) return false
    let mask = choice.mask
    while (mask) {
      const bit = mask & -mask
      mask ^= bit
      place(state, choice.index, bit, digitFromBit(bit))
      if (search()) return true
      unplace(state, choice.index, bit)
    }
    return false
  }

  search()
  return found
}

export function solveOrThrow(input: ArrayLike<number>): Grid {
  const solved = solve(input)
  if (!solved) throw new Error('Puzzle has no solution')
  return solved
}

export function isSolvable(input: ArrayLike<number>): boolean {
  return countSolutions(input, 1) >= 1
}

export function assertValidPuzzle(input: ArrayLike<number>): boolean {
  return isValidGrid(input) && hasUniqueSolution(input)
}

export function toGrid(values: ArrayLike<number>): Grid {
  const grid: Grid = []
  for (let i = 0; i < CELLS; i++) grid.push((values[i] || 0) as CellValue)
  return grid
}
