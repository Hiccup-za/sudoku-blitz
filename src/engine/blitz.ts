import { generatePuzzleSafe } from './generator'
import { BOX_OF, COL_OF, ROW_OF, UNITS, bitOf, firstDigit, popcount } from './grid'
import { LogicBoard, eliminateUntilStable, techniquesFor } from './logic'
import { hashString } from './rng'
import type { Difficulty, Puzzle } from './types'
import { CELLS } from './types'

export type SpeedTier = 'blitz' | 'fast' | 'clean' | 'normal'
export type SpotlightKind = 'naked-single' | 'hidden-single' | 'tight-deduction' | 'fallback'

export interface SpotlightTarget {
  index: number
  digit: number
  kind: SpotlightKind
}

export interface BlitzScoreState {
  score: number
  streak: number
  maxStreak: number
  multiplier: number
  fever: boolean
  cellsCleared: number
  blitzHits: number
  zonesCleared: number
  boardsCleared: number
  timeMs: number
}

export interface HitResult {
  state: BlitzScoreState
  tier: SpeedTier
  gained: number
  zones: number
  boardClear: boolean
  feverStarted: boolean
}

export interface BlitzHitOptions {
  timed?: boolean
}

export const BLITZ_START_MS = 90_000
export const ZONE_BONUS = 1000
export const ZONE_TIME_MS = 5000
export const BOARD_BONUS = 5000
export const BOARD_TIME_MS = 15_000
export const WRONG_PENALTY_MS = 3000

export function dailyBlitzSeed(dateKey: string): number {
  return hashString(`sudoku-blitz-daily-v1:${dateKey}`)
}

export function blitzBoardDifficulty(boardIndex: number): Difficulty {
  if (boardIndex <= 1) return 'easy'
  if (boardIndex <= 3) return 'medium'
  if (boardIndex <= 5) return 'hard'
  return 'ultra'
}

export function generateBlitzPuzzle(seed: number, boardIndex = 0): Puzzle {
  const difficulty = blitzBoardDifficulty(boardIndex)
  const boardSeed = (seed + boardIndex * 0x9e3779b9) >>> 0
  return generatePuzzleSafe({ difficulty, seed: boardSeed })
}

export function generateDailyBlitzPuzzle(dateKey: string): Puzzle {
  return generatePuzzleSafe({ difficulty: 'easy', seed: dailyBlitzSeed(dateKey) })
}

export function multiplierForStreak(streak: number): number {
  if (streak <= 1) return 1
  if (streak === 2) return 2
  if (streak === 3) return 3
  if (streak === 4) return 4
  if (streak === 5) return 5
  if (streak === 6) return 6
  if (streak === 7) return 8
  return 10
}

export function isFever(streak: number): boolean {
  return streak >= 8
}

export function speedTier(elapsedMs: number): SpeedTier {
  if (elapsedMs < 1500) return 'blitz'
  if (elapsedMs < 3000) return 'fast'
  if (elapsedMs < 5000) return 'clean'
  return 'normal'
}

export function baseScore(tier: SpeedTier): number {
  if (tier === 'blitz') return 300
  if (tier === 'fast') return 200
  if (tier === 'clean') return 120
  return 60
}

export function speedLabel(tier: SpeedTier): string {
  if (tier === 'blitz') return 'BLITZ!'
  if (tier === 'fast') return 'FAST!'
  if (tier === 'clean') return 'CLEAN'
  return ''
}

function nakedSingleCells(board: LogicBoard): number[] {
  const cells: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (!board.values[i] && popcount(board.cands[i]) === 1) cells.push(i)
  }
  return cells
}

function hiddenSingleCells(board: LogicBoard): number[] {
  const cells = new Set<number>()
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
          count++
          found = i
        }
      }
      if (!already && count === 1 && found >= 0) cells.add(found)
    }
  }
  return [...cells].sort((a, b) => a - b)
}

function eliminationTechniquesForHeat(heat: number) {
  if (heat <= 0) return []
  if (heat === 1) return techniquesFor('medium')
  if (heat === 2) return techniquesFor('hard')
  return techniquesFor('ultra')
}

function pickLowest(cells: number[]): number {
  return cells.reduce((best, cell) => (cell < best ? cell : best), cells[0])
}

export function isNakedSingle(values: ArrayLike<number>, index: number): boolean {
  const board = new LogicBoard(values)
  return !board.values[index] && popcount(board.cands[index]) === 1
}

export function isHiddenSingle(values: ArrayLike<number>, index: number): boolean {
  const board = new LogicBoard(values)
  return hiddenSingleCells(board).includes(index)
}

export function isImmediatelyDeducible(values: ArrayLike<number>, index: number, heat = 0): boolean {
  if (values[index]) return false
  if (isNakedSingle(values, index) || isHiddenSingle(values, index)) return true
  if (heat <= 0) return false
  const board = new LogicBoard(values)
  eliminateUntilStable(board, eliminationTechniquesForHeat(heat))
  return nakedSingleCells(board).includes(index) || hiddenSingleCells(board).includes(index)
}

export function pickSpotlight(
  values: ArrayLike<number>,
  solution: ArrayLike<number>,
  heat = 0,
): SpotlightTarget | null {
  const board = new LogicBoard(values)
  if (board.isSolved()) return null

  const naked = nakedSingleCells(board)
  if (naked.length) {
    const index = pickLowest(naked)
    return { index, digit: solution[index], kind: 'naked-single' }
  }

  const hidden = hiddenSingleCells(board)
  if (hidden.length) {
    const index = pickLowest(hidden)
    return { index, digit: solution[index], kind: 'hidden-single' }
  }

  if (heat > 0) {
    const reduced = board.clone()
    eliminateUntilStable(reduced, eliminationTechniquesForHeat(heat))
    const tight = [...new Set([...nakedSingleCells(reduced), ...hiddenSingleCells(reduced)])].filter(
      (index) => !values[index],
    )
    if (tight.length) {
      const index = pickLowest(tight)
      return { index, digit: solution[index], kind: 'tight-deduction' }
    }
  }

  let best = -1
  let bestCount = 10
  for (let i = 0; i < CELLS; i++) {
    if (values[i]) continue
    const count = popcount(board.cands[i])
    if (count < bestCount) {
      bestCount = count
      best = i
    }
  }
  if (best < 0) return null
  return { index: best, digit: solution[best] || firstDigit(board.cands[best]), kind: 'fallback' }
}

export function spotlightOrder(
  puzzle: ArrayLike<number>,
  solution: ArrayLike<number>,
  heat = 0,
): number[] {
  const values = Array.from(puzzle)
  const order: number[] = []
  for (let step = 0; step < CELLS; step++) {
    const target = pickSpotlight(values, solution, heat)
    if (!target) break
    order.push(target.index)
    values[target.index] = solution[target.index]
  }
  return order
}

export function createCasualScoreState(): BlitzScoreState {
  return createScoreState(0)
}

export function runExpired(timeMs: number, timed: boolean): boolean {
  return timed && timeMs <= 0
}

export function createScoreState(timeMs = BLITZ_START_MS): BlitzScoreState {
  return {
    score: 0,
    streak: 0,
    maxStreak: 0,
    multiplier: 1,
    fever: false,
    cellsCleared: 0,
    blitzHits: 0,
    zonesCleared: 0,
    boardsCleared: 0,
    timeMs,
  }
}

export function completedZones(values: ArrayLike<number>, index: number): number {
  const row = ROW_OF[index]
  const col = COL_OF[index]
  const box = BOX_OF[index]
  let zones = 0
  let rowFull = true
  let colFull = true
  let boxFull = true
  for (let i = 0; i < CELLS; i++) {
    if (ROW_OF[i] === row && !values[i]) rowFull = false
    if (COL_OF[i] === col && !values[i]) colFull = false
    if (BOX_OF[i] === box && !values[i]) boxFull = false
  }
  if (rowFull) zones++
  if (colFull) zones++
  if (boxFull) zones++
  return zones
}

export function zoneWaveCells(values: ArrayLike<number>, index: number): number[] {
  const row = ROW_OF[index]
  const col = COL_OF[index]
  const box = BOX_OF[index]
  const rowCells: number[] = []
  const colCells: number[] = []
  const boxCells: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (ROW_OF[i] === row) rowCells.push(i)
    if (COL_OF[i] === col) colCells.push(i)
    if (BOX_OF[i] === box) boxCells.push(i)
  }
  const wave: number[] = []
  if (rowCells.every((cell) => values[cell])) wave.push(...rowCells)
  if (colCells.every((cell) => values[cell])) wave.push(...colCells)
  if (boxCells.every((cell) => values[cell])) wave.push(...boxCells)
  return [...new Set(wave)]
}

export function isBoardClear(values: ArrayLike<number>): boolean {
  for (let i = 0; i < CELLS; i++) if (!values[i]) return false
  return true
}

export function applyCorrectHit(
  state: BlitzScoreState,
  elapsedMs: number,
  valuesAfter: ArrayLike<number>,
  index: number,
  options: BlitzHitOptions = {},
): HitResult {
  const timed = options.timed !== false
  const streak = state.streak + 1
  const multiplier = multiplierForStreak(streak)
  const fever = isFever(streak)
  const tier = speedTier(elapsedMs)
  const zones = completedZones(valuesAfter, index)
  const boardClear = isBoardClear(valuesAfter)
  let gained = baseScore(tier) * multiplier
  gained += zones * ZONE_BONUS * multiplier
  if (boardClear) gained += BOARD_BONUS
  const timeMs = timed ? state.timeMs + zones * ZONE_TIME_MS + (boardClear ? BOARD_TIME_MS : 0) : state.timeMs
  return {
    state: {
      score: state.score + gained,
      streak,
      maxStreak: Math.max(state.maxStreak, streak),
      multiplier,
      fever,
      cellsCleared: state.cellsCleared + 1,
      blitzHits: state.blitzHits + (tier === 'blitz' ? 1 : 0),
      zonesCleared: state.zonesCleared + zones,
      boardsCleared: state.boardsCleared + (boardClear ? 1 : 0),
      timeMs,
    },
    tier,
    gained,
    zones,
    boardClear,
    feverStarted: fever && !state.fever,
  }
}

export function applyWrongHit(state: BlitzScoreState, options: BlitzHitOptions = {}): BlitzScoreState {
  const timed = options.timed !== false
  return {
    ...state,
    streak: 0,
    multiplier: 1,
    fever: false,
    timeMs: timed ? Math.max(0, state.timeMs - WRONG_PENALTY_MS) : state.timeMs,
  }
}

export function tickClock(state: BlitzScoreState, deltaMs: number): BlitzScoreState {
  return { ...state, timeMs: Math.max(0, state.timeMs - deltaMs) }
}

export function blitzHeat(boardsCleared: number, streak: number, cellsCleared: number): number {
  return Math.min(3, boardsCleared + Math.floor(streak / 5) + Math.floor(cellsCleared / 24))
}
