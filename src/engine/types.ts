export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
export type CellValue = 0 | Digit
export type Grid = CellValue[]

export type Difficulty = 'easy' | 'medium' | 'hard' | 'ultra'

export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'ultra']

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  ultra: 'Ultra Hard',
}

export type TechniqueName =
  | 'naked-single'
  | 'hidden-single'
  | 'locked-candidates'
  | 'naked-pair'
  | 'hidden-pair'
  | 'naked-triple'
  | 'hidden-triple'
  | 'x-wing'
  | 'swordfish'
  | 'xy-wing'
  | 'xyz-wing'
  | 'simple-coloring'
  | 'logical-branch'

export interface Puzzle {
  puzzle: Grid
  solution: Grid
  difficulty: Difficulty
  clues: number
  seed: number
  techniques: TechniqueName[]
}

export const SIZE = 9
export const CELLS = 81
export const ALL_CANDIDATES = 0b111111111
