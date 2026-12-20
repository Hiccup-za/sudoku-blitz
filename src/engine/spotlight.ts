import { BOX_OF, COL_OF, PEERS, ROW_OF, UNITS, bitOf, popcount } from './grid'
import { LogicBoard, eliminateUntilStable, techniquesFor } from './logic'
import type { Difficulty } from './types'
import { CELLS } from './types'

export type Profile = 'easy' | 'medium' | 'hard'
export type Technique = 'FH' | 'HB' | 'HL' | 'NS' | 'tight' | 'fallback'
export type NakedSplit = 'NSD' | 'NSS'

export interface LastMove {
  index: number
  digit: number
}

export interface Spotlight {
  index: number
  digit: number
  kind: Technique
  score: number
}

interface Weights {
  FH: number
  HB: number
  HL: number
  NSD: number
  NSS: number
  domino: number
  sameBox: number
  sameLine: number
  adjBox: number
  far: number
  sameDigit: number
  hotDigit: number
  zone8: number
  zone7: number
}

const WEIGHTS: Record<Profile, Weights> = {
  easy: {
    FH: 120, HB: 80, HL: 50, NSD: 35, NSS: 10, domino: 40, sameBox: 35, sameLine: 18, adjBox: 8, far: -4, sameDigit: 12, hotDigit: 6, zone8: 25, zone7: 10,
  },
  medium: {
    FH: 110, HB: 75, HL: 55, NSD: 45, NSS: 22, domino: 35, sameBox: 30, sameLine: 16, adjBox: 7, far: -4, sameDigit: 12, hotDigit: 6, zone8: 22, zone7: 9,
  },
  hard: {
    FH: 100, HB: 70, HL: 58, NSD: 50, NSS: 35, domino: 30, sameBox: 26, sameLine: 14, adjBox: 6, far: -3, sameDigit: 10, hotDigit: 5, zone8: 20, zone7: 8,
  },
}

const PROFILE_RANK: Record<Profile, number> = { easy: 0, medium: 1, hard: 2 }

export function profileForBoard(difficulty: Difficulty): Profile {
  if (difficulty === 'easy') return 'easy'
  if (difficulty === 'medium') return 'medium'
  return 'hard'
}

export function profileForTier(tier: number): Profile {
  if (tier <= 0) return 'easy'
  if (tier <= 2) return 'medium'
  return 'hard'
}

export function strongerProfile(a: Profile, b: Profile): Profile {
  return PROFILE_RANK[a] >= PROFILE_RANK[b] ? a : b
}

export function blitzSpotlightProfile(
  mode: 'sprint' | 'daily' | 'casual',
  tier: number,
  difficulty: Difficulty,
): Profile {
  if (mode !== 'sprint') return 'easy'
  return strongerProfile(profileForTier(tier), profileForBoard(difficulty))
}

function boxRow(index: number): number {
  return (BOX_OF[index] / 3) | 0
}

function boxCol(index: number): number {
  return BOX_OF[index] % 3
}

function boxCheb(a: number, b: number): number {
  return Math.max(Math.abs(boxRow(a) - boxRow(b)), Math.abs(boxCol(a) - boxCol(b)))
}

function cellCheb(a: number, b: number): number {
  return Math.max(Math.abs(ROW_OF[a] - ROW_OF[b]), Math.abs(COL_OF[a] - COL_OF[b]))
}

function cellManhattan(a: number, b: number): number {
  return Math.abs(ROW_OF[a] - ROW_OF[b]) + Math.abs(COL_OF[a] - COL_OF[b])
}

function unitEmptyCount(values: ArrayLike<number>, unit: number[]): number {
  let empty = 0
  for (const i of unit) if (!values[i]) empty++
  return empty
}

function rowUnit(index: number): number[] {
  return UNITS[ROW_OF[index]]
}

function colUnit(index: number): number[] {
  return UNITS[9 + COL_OF[index]]
}

function boxUnit(index: number): number[] {
  return UNITS[18 + BOX_OF[index]]
}

function isFullHouse(values: ArrayLike<number>, index: number): boolean {
  return (
    unitEmptyCount(values, rowUnit(index)) === 1 ||
    unitEmptyCount(values, colUnit(index)) === 1 ||
    unitEmptyCount(values, boxUnit(index)) === 1
  )
}

function hiddenSingleIn(board: LogicBoard, index: number, digit: number, unit: number[]): boolean {
  const bit = bitOf(digit)
  let count = 0
  for (const i of unit) {
    if (board.values[i]) continue
    if (board.cands[i] & bit) count++
  }
  return count === 1 && Boolean(board.cands[index] & bit)
}

function naked8(values: ArrayLike<number>, index: number): number {
  const seen = new Set<number>()
  for (const peer of PEERS[index]) {
    if (values[peer]) seen.add(values[peer])
  }
  return seen.size
}

function filledCount(values: ArrayLike<number>, unit: number[]): number {
  let filled = 0
  for (const i of unit) if (values[i]) filled++
  return filled
}

function maxFill(values: ArrayLike<number>, index: number): number {
  return Math.max(
    filledCount(values, rowUnit(index)),
    filledCount(values, colUnit(index)),
    filledCount(values, boxUnit(index)),
  )
}

function digitCount(values: ArrayLike<number>, digit: number): number {
  let count = 0
  for (let i = 0; i < CELLS; i++) if (values[i] === digit) count++
  return count
}

function classify(
  values: ArrayLike<number>,
  board: LogicBoard,
  index: number,
  digit: number,
  profile: Profile,
): { kind: Technique; split: NakedSplit | null } | null {
  if (values[index]) return null
  if (isFullHouse(values, index)) return { kind: 'FH', split: null }
  if (hiddenSingleIn(board, index, digit, boxUnit(index))) return { kind: 'HB', split: null }
  if (
    hiddenSingleIn(board, index, digit, rowUnit(index)) ||
    hiddenSingleIn(board, index, digit, colUnit(index))
  ) {
    return { kind: 'HL', split: null }
  }
  if (popcount(board.cands[index]) === 1) {
    const density = naked8(values, index)
    const crowded = density >= 7 || ((profile === 'medium' || profile === 'hard') && density === 6)
    return { kind: 'NS', split: crowded ? 'NSD' : 'NSS' }
  }
  return null
}

export function labelSpotlightCell(
  values: ArrayLike<number>,
  solution: ArrayLike<number>,
  index: number,
  profile: Profile,
): Technique | null {
  const board = new LogicBoard(values)
  return classify(values, board, index, solution[index], profile)?.kind ?? null
}

export function poolACells(
  values: ArrayLike<number>,
  solution: ArrayLike<number>,
  profile: Profile,
): number[] {
  const board = new LogicBoard(values)
  const cells: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (values[i]) continue
    if (classify(values, board, i, solution[i], profile)) cells.push(i)
  }
  return cells
}

function techniquesForTier(tier: number) {
  if (tier <= 0) return []
  if (tier === 1) return techniquesFor('medium')
  if (tier === 2) return techniquesFor('hard')
  return techniquesFor('ultra')
}

function poolBCells(values: ArrayLike<number>, solution: ArrayLike<number>, tier: number, profile: Profile): number[] {
  const techniques = techniquesForTier(tier)
  if (!techniques.length) return []
  const board = new LogicBoard(values)
  eliminateUntilStable(board, techniques)
  const cells: number[] = []
  for (let i = 0; i < CELLS; i++) {
    if (values[i]) continue
    if (classify(board.values, board, i, solution[i], profile)) cells.push(i)
  }
  return cells
}

function localityBonus(index: number, lastMove: LastMove | null, weights: Weights): number {
  if (!lastMove) return 0
  if (BOX_OF[index] === BOX_OF[lastMove.index]) return weights.sameBox
  if (ROW_OF[index] === ROW_OF[lastMove.index] || COL_OF[index] === COL_OF[lastMove.index]) return weights.sameLine
  const cheb = boxCheb(index, lastMove.index)
  if (cheb === 1) return weights.adjBox
  return weights.far * cheb
}

function digitBonus(
  values: ArrayLike<number>,
  digit: number,
  lastMove: LastMove | null,
  weights: Weights,
): number {
  if (lastMove && digit === lastMove.digit) return weights.sameDigit
  if (digitCount(values, digit) >= 6) return weights.hotDigit
  return 0
}

function zoneBonus(values: ArrayLike<number>, index: number, weights: Weights): number {
  const fill = maxFill(values, index)
  if (fill === 8) return weights.zone8
  if (fill === 7) return weights.zone7
  return 0
}

function techWeight(kind: Technique, split: NakedSplit | null, weights: Weights): number {
  if (kind === 'FH') return weights.FH
  if (kind === 'HB') return weights.HB
  if (kind === 'HL') return weights.HL
  if (kind === 'NS') return split === 'NSD' ? weights.NSD : weights.NSS
  return 0
}

interface Ranked {
  index: number
  digit: number
  kind: Technique
  score: number
}

function better(a: Ranked, b: Ranked, lastMove: LastMove | null): boolean {
  if (a.score !== b.score) return a.score > b.score
  if (lastMove) {
    const cheb = cellCheb(a.index, lastMove.index) - cellCheb(b.index, lastMove.index)
    if (cheb !== 0) return cheb < 0
    const man = cellManhattan(a.index, lastMove.index) - cellManhattan(b.index, lastMove.index)
    if (man !== 0) return man < 0
  }
  return a.index < b.index
}

function choose(ranked: Ranked[], lastMove: LastMove | null): Spotlight | null {
  if (!ranked.length) return null
  let best = ranked[0]
  for (let i = 1; i < ranked.length; i++) {
    if (better(ranked[i], best, lastMove)) best = ranked[i]
  }
  return best
}

export function pickSpotlight(
  values: ArrayLike<number>,
  solution: ArrayLike<number>,
  lastMove: LastMove | null,
  profile: Profile,
  tier: number,
): Spotlight | null {
  const board = new LogicBoard(values)
  if (board.isSolved()) return null
  const weights = WEIGHTS[profile]
  const poolA = poolACells(values, solution, profile)

  let unlocked = new Set<number>()
  if (lastMove && poolA.length) {
    const prev = Array.from(values)
    prev[lastMove.index] = 0
    const before = new Set(poolACells(prev, solution, profile))
    unlocked = new Set(poolA.filter((index) => !before.has(index)))
  }

  if (poolA.length) {
    const ranked: Ranked[] = poolA.map((index) => {
      const digit = solution[index]
      const label = classify(values, board, index, digit, profile)!
      const score =
        techWeight(label.kind, label.split, weights) +
        (unlocked.has(index) ? weights.domino : 0) +
        localityBonus(index, lastMove, weights) +
        digitBonus(values, digit, lastMove, weights) +
        zoneBonus(values, index, weights)
      return { index, digit, kind: label.kind, score }
    })
    return choose(ranked, lastMove)
  }

  const poolB = poolBCells(values, solution, tier, profile)
  const pool = poolB.length ? poolB : Array.from({ length: CELLS }, (_, i) => i).filter((i) => !values[i])
  const kind: Technique = poolB.length ? 'tight' : 'fallback'
  const ranked: Ranked[] = pool.map((index) => {
    const digit = solution[index]
    let score =
      localityBonus(index, lastMove, weights) +
      digitBonus(values, digit, lastMove, weights) +
      zoneBonus(values, index, weights)
    if (kind === 'fallback') {
      score += 6 * (9 - popcount(board.cands[index])) + 2 * naked8(values, index)
    }
    return { index, digit, kind, score }
  })
  return choose(ranked, lastMove)
}
