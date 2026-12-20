import {
  BOX_OF,
  COL_OF,
  PEERS,
  ROW_OF,
  UNITS,
  bitOf,
  cloneGrid,
  digitsOf,
  firstDigit,
  popcount,
} from './grid'
import { ALL_CANDIDATES, CELLS, type Difficulty, type Grid, type TechniqueName } from './types'

const EASY_TECHNIQUES: TechniqueName[] = ['naked-single', 'hidden-single']
const MEDIUM_TECHNIQUES: TechniqueName[] = [
  ...EASY_TECHNIQUES,
  'locked-candidates',
  'naked-pair',
  'hidden-pair',
]
const HARD_TECHNIQUES: TechniqueName[] = [
  ...MEDIUM_TECHNIQUES,
  'naked-triple',
  'hidden-triple',
  'x-wing',
]
const ULTRA_TECHNIQUES: TechniqueName[] = [
  ...HARD_TECHNIQUES,
  'swordfish',
  'xy-wing',
  'xyz-wing',
  'simple-coloring',
]

export function techniquesFor(difficulty: Difficulty): TechniqueName[] {
  if (difficulty === 'easy') return EASY_TECHNIQUES
  if (difficulty === 'medium') return MEDIUM_TECHNIQUES
  if (difficulty === 'hard') return HARD_TECHNIQUES
  return ULTRA_TECHNIQUES
}

export class LogicBoard {
  values: Int8Array
  cands: Uint16Array
  invalid = false

  constructor(grid: ArrayLike<number>) {
    this.values = new Int8Array(CELLS)
    this.cands = new Uint16Array(CELLS)
    const rowUsed = new Uint16Array(9)
    const colUsed = new Uint16Array(9)
    const boxUsed = new Uint16Array(9)
    for (let i = 0; i < CELLS; i++) {
      const v = grid[i] | 0
      this.values[i] = v
      if (!v) continue
      const bit = bitOf(v)
      if (rowUsed[ROW_OF[i]] & bit || colUsed[COL_OF[i]] & bit || boxUsed[BOX_OF[i]] & bit) {
        this.invalid = true
      }
      rowUsed[ROW_OF[i]] |= bit
      colUsed[COL_OF[i]] |= bit
      boxUsed[BOX_OF[i]] |= bit
    }
    for (let i = 0; i < CELLS; i++) {
      if (this.values[i]) {
        this.cands[i] = 0
      } else {
        this.cands[i] =
          ALL_CANDIDATES & ~(rowUsed[ROW_OF[i]] | colUsed[COL_OF[i]] | boxUsed[BOX_OF[i]])
        if (this.cands[i] === 0) this.invalid = true
      }
    }
  }

  clone(): LogicBoard {
    const copy = Object.create(LogicBoard.prototype) as LogicBoard
    copy.values = this.values.slice()
    copy.cands = this.cands.slice()
    copy.invalid = this.invalid
    return copy
  }

  isSolved(): boolean {
    if (this.invalid) return false
    for (let i = 0; i < CELLS; i++) if (!this.values[i]) return false
    return true
  }

  toGrid(): Grid {
    return cloneGrid(this.values)
  }

  place(index: number, digit: number): boolean {
    if (this.values[index] === digit) return false
    if (this.values[index]) {
      this.invalid = true
      return false
    }
    const bit = bitOf(digit)
    if ((this.cands[index] & bit) === 0) {
      this.invalid = true
      return false
    }
    this.values[index] = digit
    this.cands[index] = 0
    for (const p of PEERS[index]) {
      if (this.values[p]) continue
      if (this.cands[p] & bit) {
        this.cands[p] &= ~bit
        if (this.cands[p] === 0) this.invalid = true
      }
    }
    return true
  }

  eliminate(index: number, digit: number): boolean {
    if (this.values[index]) return false
    const bit = bitOf(digit)
    if ((this.cands[index] & bit) === 0) return false
    this.cands[index] &= ~bit
    if (this.cands[index] === 0) this.invalid = true
    return true
  }

  eliminateMask(index: number, mask: number): boolean {
    if (this.values[index]) return false
    const next = this.cands[index] & ~mask
    if (next === this.cands[index]) return false
    this.cands[index] = next
    if (next === 0) this.invalid = true
    return true
  }
}

function applyNakedSingles(board: LogicBoard): boolean {
  let progressed = false
  for (let i = 0; i < CELLS; i++) {
    if (board.values[i]) continue
    if (popcount(board.cands[i]) === 1) {
      board.place(i, firstDigit(board.cands[i]))
      progressed = true
      if (board.invalid) return true
    }
  }
  return progressed
}

function applyHiddenSingles(board: LogicBoard): boolean {
  let progressed = false
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d)
      let found = -1
      let count = 0
      let already = false
      for (const i of unit) {
        if (board.values[i] === d) {
          already = true
          break
        }
        if (!board.values[i] && board.cands[i] & bit) {
          found = i
          count++
          if (count > 1) break
        }
      }
      if (already || count !== 1) continue
      board.place(found, d)
      progressed = true
      if (board.invalid) return true
    }
  }
  return progressed
}

function applyLockedCandidates(board: LogicBoard): boolean {
  let progressed = false

  // Pointing: digit in a box confined to one row/col → eliminate from rest of that line.
  for (let b = 0; b < 9; b++) {
    const box = UNITS[18 + b]
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d)
      const cells: number[] = []
      for (const i of box) {
        if (!board.values[i] && board.cands[i] & bit) cells.push(i)
      }
      if (cells.length < 2) continue
      const rows = new Set(cells.map((i) => ROW_OF[i]))
      const cols = new Set(cells.map((i) => COL_OF[i]))
      if (rows.size === 1) {
        const r = ROW_OF[cells[0]]
        for (let c = 0; c < 9; c++) {
          const i = r * 9 + c
          if (BOX_OF[i] === b) continue
          if (board.eliminate(i, d)) progressed = true
        }
      }
      if (cols.size === 1) {
        const c = COL_OF[cells[0]]
        for (let r = 0; r < 9; r++) {
          const i = r * 9 + c
          if (BOX_OF[i] === b) continue
          if (board.eliminate(i, d)) progressed = true
        }
      }
    }
  }

  // Claiming: digit in a row/col confined to one box → eliminate from rest of that box.
  for (let line = 0; line < 18; line++) {
    const unit = UNITS[line]
    for (let d = 1; d <= 9; d++) {
      const bit = bitOf(d)
      const cells: number[] = []
      for (const i of unit) {
        if (!board.values[i] && board.cands[i] & bit) cells.push(i)
      }
      if (cells.length < 2) continue
      const boxes = new Set(cells.map((i) => BOX_OF[i]))
      if (boxes.size !== 1) continue
      const b = BOX_OF[cells[0]]
      for (const i of UNITS[18 + b]) {
        if (unit.includes(i)) continue
        if (board.eliminate(i, d)) progressed = true
      }
    }
  }

  return progressed
}

function combinations<T>(items: T[], k: number): T[][] {
  const out: T[][] = []
  const rec = (start: number, acc: T[]) => {
    if (acc.length === k) {
      out.push(acc.slice())
      return
    }
    for (let i = start; i < items.length; i++) {
      acc.push(items[i])
      rec(i + 1, acc)
      acc.pop()
    }
  }
  rec(0, [])
  return out
}

function applyNakedSubset(board: LogicBoard, size: 2 | 3): boolean {
  let progressed = false
  for (const unit of UNITS) {
    const open = unit.filter((i) => !board.values[i] && popcount(board.cands[i]) >= 2 && popcount(board.cands[i]) <= size)
    if (open.length < size) continue
    for (const combo of combinations(open, size)) {
      let mask = 0
      for (const i of combo) mask |= board.cands[i]
      if (popcount(mask) !== size) continue
      for (const i of unit) {
        if (combo.includes(i) || board.values[i]) continue
        if (board.eliminateMask(i, mask)) progressed = true
      }
    }
  }
  return progressed
}

function applyHiddenSubset(board: LogicBoard, size: 2 | 3): boolean {
  let progressed = false
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  for (const unit of UNITS) {
    for (const combo of combinations(digits, size)) {
      let mask = 0
      for (const d of combo) mask |= bitOf(d)
      const cells: number[] = []
      for (const i of unit) {
        if (board.values[i]) continue
        if (board.cands[i] & mask) cells.push(i)
      }
      if (cells.length !== size) continue
      let present = 0
      for (const i of cells) present |= board.cands[i] & mask
      if (popcount(present) !== size) continue
      for (const i of cells) {
        if (board.eliminateMask(i, ALL_CANDIDATES & ~mask)) progressed = true
      }
    }
  }
  return progressed
}

function positionsForDigit(board: LogicBoard, unit: number[], digit: number): number[] {
  const bit = bitOf(digit)
  const pos: number[] = []
  for (let k = 0; k < unit.length; k++) {
    const i = unit[k]
    if (board.values[i] === digit) return []
    if (!board.values[i] && board.cands[i] & bit) pos.push(k)
  }
  return pos
}

function applyFish(board: LogicBoard, size: 2 | 3): boolean {
  let progressed = false
  for (let d = 1; d <= 9; d++) {
    const bit = bitOf(d)

    const rowPos: number[][] = []
    for (let r = 0; r < 9; r++) rowPos.push(positionsForDigit(board, UNITS[r], d))
    const rowIdx = rowPos.map((p, r) => (p.length >= 2 && p.length <= size ? r : -1)).filter((r) => r >= 0)
    for (const combo of combinations(rowIdx, size)) {
      const cols = new Set<number>()
      for (const r of combo) for (const c of rowPos[r]) cols.add(c)
      if (cols.size !== size) continue
      for (let r = 0; r < 9; r++) {
        if (combo.includes(r)) continue
        for (const c of cols) {
          if (board.eliminate(r * 9 + c, d)) progressed = true
        }
      }
    }

    const colPos: number[][] = []
    for (let c = 0; c < 9; c++) colPos.push(positionsForDigit(board, UNITS[9 + c], d))
    const colIdx = colPos.map((p, c) => (p.length >= 2 && p.length <= size ? c : -1)).filter((c) => c >= 0)
    for (const combo of combinations(colIdx, size)) {
      const rows = new Set<number>()
      for (const c of combo) for (const r of colPos[c]) rows.add(r)
      if (rows.size !== size) continue
      for (let c = 0; c < 9; c++) {
        if (combo.includes(c)) continue
        for (const r of rows) {
          if (board.eliminate(r * 9 + c, d)) progressed = true
        }
      }
    }
    void bit
  }
  return progressed
}

function sees(a: number, b: number): boolean {
  return a !== b && PEERS[a].includes(b)
}

function applyXYWing(board: LogicBoard): boolean {
  let progressed = false
  const bivalue: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (!board.values[i] && popcount(board.cands[i]) === 2) bivalue.push(i)
  }
  for (const pivot of bivalue) {
    const xy = digitsOf(board.cands[pivot])
    const x = xy[0]
    const y = xy[1]
    const pincersX: number[] = []
    const pincersY: number[] = []
    for (const p of bivalue) {
      if (!sees(pivot, p)) continue
      const ds = digitsOf(board.cands[p])
      if (ds.includes(x) && !ds.includes(y)) pincersX.push(p)
      if (ds.includes(y) && !ds.includes(x)) pincersY.push(p)
    }
    for (const px of pincersX) {
      const z1 = digitsOf(board.cands[px]).find((d) => d !== x)
      if (!z1) continue
      for (const py of pincersY) {
        const z2 = digitsOf(board.cands[py]).find((d) => d !== y)
        if (z1 !== z2) continue
        const z = z1
        for (let i = 0; i < CELLS; i++) {
          if (i === pivot || i === px || i === py) continue
          if (board.values[i]) continue
          if (sees(i, px) && sees(i, py) && board.eliminate(i, z)) progressed = true
        }
      }
    }
  }
  return progressed
}

function applyXYZWing(board: LogicBoard): boolean {
  let progressed = false
  const tri: number[] = []
  const bi: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (board.values[i]) continue
    const n = popcount(board.cands[i])
    if (n === 3) tri.push(i)
    if (n === 2) bi.push(i)
  }
  for (const pivot of tri) {
    const xyz = digitsOf(board.cands[pivot])
    for (let a = 0; a < bi.length; a++) {
      const p1 = bi[a]
      if (!sees(pivot, p1)) continue
      if ((board.cands[p1] & board.cands[pivot]) !== board.cands[p1]) continue
      for (let b = a + 1; b < bi.length; b++) {
        const p2 = bi[b]
        if (!sees(pivot, p2)) continue
        if ((board.cands[p2] & board.cands[pivot]) !== board.cands[p2]) continue
        const union = board.cands[p1] | board.cands[p2]
        if (union !== board.cands[pivot]) continue
        const shared = board.cands[p1] & board.cands[p2]
        if (popcount(shared) !== 1) continue
        const z = firstDigit(shared)
        for (let i = 0; i < CELLS; i++) {
          if (i === pivot || i === p1 || i === p2 || board.values[i]) continue
          if (sees(i, pivot) && sees(i, p1) && sees(i, p2) && board.eliminate(i, z)) {
            progressed = true
          }
        }
      }
    }
    void xyz
  }
  return progressed
}

function applySimpleColoring(board: LogicBoard): boolean {
  let progressed = false
  for (let d = 1; d <= 9; d++) {
    const bit = bitOf(d)
    const adj: number[][] = Array.from({ length: CELLS }, () => [])
    for (const unit of UNITS) {
      const cells: number[] = []
      for (const i of unit) {
        if (board.values[i] === d) {
          cells.length = 0
          break
        }
        if (!board.values[i] && board.cands[i] & bit) cells.push(i)
      }
      if (cells.length === 2) {
        adj[cells[0]].push(cells[1])
        adj[cells[1]].push(cells[0])
      }
    }

    const color = new Int8Array(CELLS).fill(-1)
    for (let start = 0; start < CELLS; start++) {
      if (color[start] !== -1) continue
      if (board.values[start] || (board.cands[start] & bit) === 0) continue
      if (adj[start].length === 0) continue
      const stack = [start]
      color[start] = 0
      const groups: [number[], number[]] = [[], []]
      while (stack.length) {
        const i = stack.pop() as number
        groups[color[i] as 0 | 1].push(i)
        for (const n of adj[i]) {
          if (color[n] !== -1) continue
          color[n] = color[i] ^ 1
          stack.push(n)
        }
      }

      // Rule 2: two cells of the same color see each other → that color is false.
      for (const group of groups) {
        let conflict = false
        for (let a = 0; a < group.length && !conflict; a++) {
          for (let b = a + 1; b < group.length; b++) {
            if (sees(group[a], group[b])) {
              conflict = true
              break
            }
          }
        }
        if (conflict) {
          for (const i of group) if (board.eliminate(i, d)) progressed = true
        }
      }

      // Rule 4: uncolored candidate sees both colors → eliminate.
      for (let i = 0; i < CELLS; i++) {
        if (board.values[i] || (board.cands[i] & bit) === 0) continue
        if (color[i] !== -1) continue
        let see0 = false
        let see1 = false
        for (const p of PEERS[i]) {
          if (color[p] === 0) see0 = true
          if (color[p] === 1) see1 = true
        }
        if (see0 && see1 && board.eliminate(i, d)) progressed = true
      }
    }
  }
  return progressed
}

export function applyTechnique(board: LogicBoard, name: TechniqueName): boolean {
  switch (name) {
    case 'naked-single':
      return applyNakedSingles(board)
    case 'hidden-single':
      return applyHiddenSingles(board)
    case 'locked-candidates':
      return applyLockedCandidates(board)
    case 'naked-pair':
      return applyNakedSubset(board, 2)
    case 'hidden-pair':
      return applyHiddenSubset(board, 2)
    case 'naked-triple':
      return applyNakedSubset(board, 3)
    case 'hidden-triple':
      return applyHiddenSubset(board, 3)
    case 'x-wing':
      return applyFish(board, 2)
    case 'swordfish':
      return applyFish(board, 3)
    case 'xy-wing':
      return applyXYWing(board)
    case 'xyz-wing':
      return applyXYZWing(board)
    case 'simple-coloring':
      return applySimpleColoring(board)
    case 'logical-branch':
      return false
  }
}

export interface LogicSolveResult {
  solved: boolean
  grid: Grid
  techniques: TechniqueName[]
  invalid: boolean
}

const ELIMINATION_TECHNIQUES: TechniqueName[] = [
  'locked-candidates',
  'naked-pair',
  'hidden-pair',
  'naked-triple',
  'hidden-triple',
  'x-wing',
  'swordfish',
  'xy-wing',
  'xyz-wing',
  'simple-coloring',
]

export function eliminateUntilStable(board: LogicBoard, allowed: TechniqueName[]): void {
  let progressed = true
  let guard = 0
  while (progressed && !board.invalid && guard < 400) {
    progressed = false
    guard++
    for (const name of allowed) {
      if (!ELIMINATION_TECHNIQUES.includes(name)) continue
      if (applyTechnique(board, name)) progressed = true
    }
  }
}

export function solveWithTechniques(
  grid: ArrayLike<number>,
  allowed: TechniqueName[],
  options?: { maxSteps?: number },
): LogicSolveResult {
  const board = new LogicBoard(grid)
  const used = new Set<TechniqueName>()
  const maxSteps = options?.maxSteps ?? 4000
  let steps = 0

  while (!board.isSolved() && !board.invalid && steps < maxSteps) {
    let progressed = false
    for (const name of allowed) {
      if (applyTechnique(board, name)) {
        used.add(name)
        progressed = true
        break
      }
    }
    if (!progressed) break
    steps++
  }

  return {
    solved: board.isSolved(),
    grid: board.toGrid(),
    techniques: [...used],
    invalid: board.invalid,
  }
}

export function canSolveWith(grid: ArrayLike<number>, difficulty: Difficulty): boolean {
  return solveWithTechniques(grid, techniquesFor(difficulty)).solved
}

const RANK: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3, ultra: 4 }

export function difficultyRank(difficulty: Difficulty): number {
  return RANK[difficulty]
}

export interface GradeResult {
  difficulty: Difficulty
  techniques: TechniqueName[]
  solvedLogically: boolean
}

/**
 * Grade by the hardest human technique family required.
 * Ultra includes puzzles that need swordfish/XY-wing/coloring or deep branching.
 */
export function gradePuzzle(grid: ArrayLike<number>): GradeResult {
  const easy = solveWithTechniques(grid, EASY_TECHNIQUES)
  if (easy.solved) return { difficulty: 'easy', techniques: easy.techniques, solvedLogically: true }

  const medium = solveWithTechniques(grid, MEDIUM_TECHNIQUES)
  if (medium.solved) return { difficulty: 'medium', techniques: medium.techniques, solvedLogically: true }

  const hard = solveWithTechniques(grid, HARD_TECHNIQUES)
  if (hard.solved) return { difficulty: 'hard', techniques: hard.techniques, solvedLogically: true }

  const ultra = solveWithTechniques(grid, ULTRA_TECHNIQUES)
  if (ultra.solved) return { difficulty: 'ultra', techniques: ultra.techniques, solvedLogically: true }

  return {
    difficulty: 'ultra',
    techniques: [...ultra.techniques, 'logical-branch'],
    solvedLogically: false,
  }
}
