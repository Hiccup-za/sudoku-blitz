import { ALL_CANDIDATES, CELLS, SIZE, type CellValue, type Digit, type Grid } from './types'

export const ROW_OF = new Uint8Array(CELLS)
export const COL_OF = new Uint8Array(CELLS)
export const BOX_OF = new Uint8Array(CELLS)

for (let i = 0; i < CELLS; i++) {
  const r = (i / SIZE) | 0
  const c = i % SIZE
  ROW_OF[i] = r
  COL_OF[i] = c
  BOX_OF[i] = ((r / 3) | 0) * 3 + ((c / 3) | 0)
}

export const UNITS: number[][] = []
for (let r = 0; r < SIZE; r++) {
  const row: number[] = []
  for (let c = 0; c < SIZE; c++) row.push(r * SIZE + c)
  UNITS.push(row)
}
for (let c = 0; c < SIZE; c++) {
  const col: number[] = []
  for (let r = 0; r < SIZE; r++) col.push(r * SIZE + c)
  UNITS.push(col)
}
for (let b = 0; b < SIZE; b++) {
  const box: number[] = []
  const br = ((b / 3) | 0) * 3
  const bc = (b % 3) * 3
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) box.push((br + r) * SIZE + (bc + c))
  }
  UNITS.push(box)
}

export const PEERS: number[][] = Array.from({ length: CELLS }, () => [])
for (let i = 0; i < CELLS; i++) {
  const seen = new Set<number>()
  for (const unit of UNITS) {
    if (!unit.includes(i)) continue
    for (const j of unit) {
      if (j !== i) seen.add(j)
    }
  }
  PEERS[i] = [...seen]
}

export function bitOf(digit: number): number {
  return 1 << (digit - 1)
}

export function popcount(mask: number): number {
  let n = 0
  let m = mask & ALL_CANDIDATES
  while (m) {
    m &= m - 1
    n++
  }
  return n
}

export function digitsOf(mask: number): Digit[] {
  const out: Digit[] = []
  for (let d = 1; d <= 9; d++) {
    if (mask & bitOf(d)) out.push(d as Digit)
  }
  return out
}

export function firstDigit(mask: number): Digit {
  for (let d = 1; d <= 9; d++) {
    if (mask & bitOf(d)) return d as Digit
  }
  return 1
}

export function emptyGrid(): Grid {
  return Array.from({ length: CELLS }, () => 0 as CellValue)
}

export function cloneGrid(grid: ArrayLike<number>): Grid {
  const out: Grid = emptyGrid()
  for (let i = 0; i < CELLS; i++) out[i] = (grid[i] || 0) as CellValue
  return out
}

export function clueCount(grid: ArrayLike<number>): number {
  let n = 0
  for (let i = 0; i < CELLS; i++) if (grid[i]) n++
  return n
}

export function isComplete(grid: ArrayLike<number>): boolean {
  for (let i = 0; i < CELLS; i++) if (!grid[i]) return false
  return true
}

export function gridsEqual(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  for (let i = 0; i < CELLS; i++) if (a[i] !== b[i]) return false
  return true
}

export function isValidPlacement(grid: ArrayLike<number>, index: number, digit: number): boolean {
  if (digit < 1 || digit > 9) return false
  const r = ROW_OF[index]
  const c = COL_OF[index]
  const b = BOX_OF[index]
  for (let i = 0; i < CELLS; i++) {
    if (i === index) continue
    if (grid[i] !== digit) continue
    if (ROW_OF[i] === r || COL_OF[i] === c || BOX_OF[i] === b) return false
  }
  return true
}

export function isValidGrid(grid: ArrayLike<number>): boolean {
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i]
    if (!v) continue
    if (v < 1 || v > 9) return false
    if (!isValidPlacement(grid, i, v)) return false
  }
  return true
}

export function isSolvedGrid(grid: ArrayLike<number>): boolean {
  return isComplete(grid) && isValidGrid(grid)
}

export function serializeGrid(grid: ArrayLike<number>): string {
  let s = ''
  for (let i = 0; i < CELLS; i++) s += String(grid[i] || 0)
  return s
}

export function parseGrid(text: string): Grid {
  const grid = emptyGrid()
  for (let i = 0; i < CELLS; i++) {
    const n = Number(text[i] || '0')
    grid[i] = (n >= 1 && n <= 9 ? n : 0) as CellValue
  }
  return grid
}

export function candidatesFromGrid(grid: ArrayLike<number>): Uint16Array {
  const cands = new Uint16Array(CELLS)
  const rowUsed = new Uint16Array(SIZE)
  const colUsed = new Uint16Array(SIZE)
  const boxUsed = new Uint16Array(SIZE)
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i]
    if (!v) continue
    const bit = bitOf(v)
    rowUsed[ROW_OF[i]] |= bit
    colUsed[COL_OF[i]] |= bit
    boxUsed[BOX_OF[i]] |= bit
  }
  for (let i = 0; i < CELLS; i++) {
    if (grid[i]) {
      cands[i] = 0
    } else {
      cands[i] = ALL_CANDIDATES & ~(rowUsed[ROW_OF[i]] | colUsed[COL_OF[i]] | boxUsed[BOX_OF[i]])
    }
  }
  return cands
}

export function findConflicts(grid: ArrayLike<number>): boolean[] {
  const conflicts = Array.from({ length: CELLS }, () => false)
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i]
    if (!v) continue
    for (const p of PEERS[i]) {
      if (grid[p] === v) {
        conflicts[i] = true
        conflicts[p] = true
      }
    }
  }
  return conflicts
}

export function remainingCounts(grid: ArrayLike<number>): number[] {
  const counts = [0, 9, 9, 9, 9, 9, 9, 9, 9, 9]
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i]
    if (v) counts[v]--
  }
  return counts
}
