import { bitOf } from '../engine/grid'
import type { BoardSize } from '../engine/mini'
import type { Difficulty } from '../engine/types'
import {
  boardsEqual,
  cloneBoard,
  colOf,
  completedUnits,
  inferSize,
  rowOf,
  sameBox,
} from './board'

export interface Snapshot {
  values: number[]
  notes: number[]
}

export interface GameState {
  id: string
  kind: 'free' | 'daily' | 'mini'
  dateKey?: string
  difficulty: Difficulty
  size: BoardSize
  puzzle: number[]
  solution: number[]
  values: number[]
  notes: number[]
  givens: boolean[]
  selected: number | null
  notesMode: boolean
  history: Snapshot[]
  future: Snapshot[]
  elapsedMs: number
  paused: boolean
  completed: boolean
  timed: boolean
  hintsUsed: number
  mistakes: number
  startedAt: number
  glowUnits: string[]
  hintIndex: number | null
}

export interface SavedGame extends Omit<GameState, 'startedAt' | 'glowUnits' | 'hintIndex' | 'size' | 'timed'> {
  updatedAt: number
  size?: BoardSize
  timed?: boolean
}

export type DigitOutcome = 'placed' | 'rejected' | 'noted' | 'ignored'

function emptyNotes(size: BoardSize): number[] {
  return Array.from({ length: size * size }, () => 0)
}

export function createGame(options: {
  id: string
  kind: 'free' | 'daily' | 'mini'
  dateKey?: string
  difficulty: Difficulty
  puzzle: ArrayLike<number>
  solution: ArrayLike<number>
  size?: BoardSize
  timed?: boolean
}): GameState {
  const puzzle = cloneBoard(options.puzzle)
  const size = options.size ?? inferSize(puzzle.length)
  return {
    id: options.id,
    kind: options.kind,
    dateKey: options.dateKey,
    difficulty: options.difficulty,
    size,
    puzzle,
    solution: cloneBoard(options.solution),
    values: cloneBoard(puzzle),
    notes: emptyNotes(size),
    givens: puzzle.map((v) => v !== 0),
    selected: null,
    notesMode: false,
    history: [],
    future: [],
    elapsedMs: 0,
    paused: false,
    completed: false,
    timed: options.timed ?? true,
    hintsUsed: 0,
    mistakes: 0,
    startedAt: Date.now(),
    glowUnits: [],
    hintIndex: null,
  }
}

function snapshot(state: GameState): Snapshot {
  return { values: cloneBoard(state.values), notes: state.notes.slice() }
}

function pushHistory(state: GameState): GameState {
  return {
    ...state,
    history: [...state.history, snapshot(state)].slice(-200),
    future: [],
    glowUnits: [],
    hintIndex: null,
  }
}

function withCompletion(state: GameState, previous: GameState): GameState {
  const completed = boardsEqual(state.values, state.solution)
  const before = new Set(completedUnits(previous.values, previous.solution, previous.size))
  const glowUnits = completedUnits(state.values, state.solution, state.size).filter((unit) => !before.has(unit))
  return { ...state, completed, paused: completed ? false : state.paused, glowUnits }
}

export function selectCell(state: GameState, index: number): GameState {
  if (index < 0 || index >= state.size * state.size) return state
  return { ...state, selected: index, hintIndex: null }
}

export function moveSelection(state: GameState, dRow: number, dCol: number): GameState {
  const current = state.selected ?? 0
  const row = Math.max(0, Math.min(state.size - 1, rowOf(current, state.size) + dRow))
  const col = Math.max(0, Math.min(state.size - 1, colOf(current, state.size) + dCol))
  return { ...state, selected: row * state.size + col }
}

export function toggleNotesMode(state: GameState): GameState {
  return { ...state, notesMode: !state.notesMode }
}

export function setPaused(state: GameState, paused: boolean): GameState {
  if (state.completed) return state
  return { ...state, paused }
}

export function tick(state: GameState, deltaMs: number): GameState {
  if (state.paused || state.completed) return state
  return { ...state, elapsedMs: state.elapsedMs + deltaMs }
}

function clearPeerNotes(notes: number[], index: number, digit: number, size: BoardSize): number[] {
  const next = notes.slice()
  const bit = bitOf(digit)
  for (let i = 0; i < size * size; i++) {
    if (
      rowOf(i, size) === rowOf(index, size) ||
      colOf(i, size) === colOf(index, size) ||
      sameBox(i, index, size)
    ) {
      next[i] &= ~bit
    }
  }
  next[index] = 0
  return next
}

/**
 * What tapping a digit will do to the selected cell. Only the right digit is ever
 * written to the board, so a filled cell is always correct and stays locked.
 */
export function digitOutcome(state: GameState, digit: number): DigitOutcome {
  const index = state.selected
  if (state.paused || state.completed || index == null) return 'ignored'
  if (digit < 1 || digit > state.size) return 'ignored'
  if (state.givens[index] || state.values[index]) return 'ignored'
  if (state.notesMode) return 'noted'
  return digit === state.solution[index] ? 'placed' : 'rejected'
}

export function enterDigit(
  state: GameState,
  digit: number,
  options?: { autoClearNotes?: boolean },
): GameState {
  const outcome = digitOutcome(state, digit)
  const index = state.selected
  if (outcome === 'ignored' || index == null) return state
  if (outcome === 'rejected') return { ...state, mistakes: state.mistakes + 1 }

  const next = pushHistory(state)
  if (outcome === 'noted') {
    const notes = next.notes.slice()
    notes[index] ^= bitOf(digit)
    return { ...next, notes }
  }

  const values = cloneBoard(next.values)
  values[index] = digit
  const autoClear = options?.autoClearNotes !== false
  const notes = autoClear ? clearPeerNotes(next.notes, index, digit, state.size) : next.notes.slice()
  if (!autoClear) notes[index] = 0
  return withCompletion({ ...next, values, notes }, state)
}

export function canErase(state: GameState): boolean {
  return state.selected != null && !state.paused && !state.completed && state.notes[state.selected] !== 0
}

/** Clears the pencil marks in the selected cell. Placed digits are correct, so they stay. */
export function eraseNotes(state: GameState): GameState {
  if (!canErase(state) || state.selected == null) return state
  const next = pushHistory(state)
  const notes = next.notes.slice()
  notes[state.selected] = 0
  return { ...next, notes }
}

export function undo(state: GameState): GameState {
  if (state.history.length === 0 || state.paused) return state
  const previous = state.history[state.history.length - 1]
  return {
    ...state,
    values: cloneBoard(previous.values),
    notes: previous.notes.slice(),
    history: state.history.slice(0, -1),
    future: [snapshot(state), ...state.future],
    completed: boardsEqual(previous.values, state.solution),
    glowUnits: [],
    hintIndex: null,
  }
}

export function redo(state: GameState): GameState {
  if (state.future.length === 0 || state.paused) return state
  const nextSnap = state.future[0]
  return {
    ...state,
    values: cloneBoard(nextSnap.values),
    notes: nextSnap.notes.slice(),
    history: [...state.history, snapshot(state)],
    future: state.future.slice(1),
    completed: boardsEqual(nextSnap.values, state.solution),
    glowUnits: [],
    hintIndex: null,
  }
}

export function giveHint(state: GameState): GameState {
  if (state.paused || state.completed) return state
  let index = state.selected
  if (index == null || state.givens[index] || state.values[index] === state.solution[index]) {
    index = state.values.findIndex((v, i) => !state.givens[i] && v !== state.solution[i])
  }
  if (index < 0) return state
  const next = pushHistory(state)
  const values = cloneBoard(next.values)
  const digit = state.solution[index]
  values[index] = digit
  const notes = clearPeerNotes(next.notes, index, digit, state.size)
  return withCompletion(
    {
      ...next,
      values,
      notes,
      selected: index,
      hintsUsed: next.hintsUsed + 1,
      hintIndex: index,
    },
    state,
  )
}

export function resetBoard(state: GameState): GameState {
  return {
    ...state,
    values: cloneBoard(state.puzzle),
    notes: emptyNotes(state.size),
    history: [],
    future: [],
    completed: false,
    mistakes: 0,
    hintsUsed: 0,
    glowUnits: [],
    hintIndex: null,
    paused: false,
    selected: null,
    notesMode: false,
    elapsedMs: 0,
  }
}

export function serializeGame(state: GameState): SavedGame {
  const { startedAt: _startedAt, glowUnits: _glow, hintIndex: _hint, ...rest } = state
  return { ...rest, updatedAt: Date.now() }
}

export function restoreGame(saved: SavedGame): GameState {
  const size = saved.size ?? inferSize(saved.puzzle.length)
  const notes = saved.notes?.slice() ?? emptyNotes(size)
  // Older saves could hold wrong digits. They would now be locked in place, so drop them.
  const onlyCorrect = (values: number[]) =>
    cloneBoard(values).map((value, index) => (value === saved.solution[index] ? value : 0))
  return {
    ...saved,
    size,
    kind: saved.kind ?? 'free',
    puzzle: cloneBoard(saved.puzzle),
    solution: cloneBoard(saved.solution),
    values: onlyCorrect(saved.values),
    notes,
    timed: saved.timed ?? true,
    givens: saved.givens?.slice() ?? saved.puzzle.map((v) => v !== 0),
    history: (saved.history ?? []).map((h) => ({ values: onlyCorrect(h.values), notes: h.notes.slice() })),
    future: (saved.future ?? []).map((h) => ({ values: onlyCorrect(h.values), notes: h.notes.slice() })),
    startedAt: Date.now(),
    glowUnits: [],
    hintIndex: null,
  }
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function freeGameId(difficulty: Difficulty, timed = true): string {
  return timed ? `free:${difficulty}` : `free:${difficulty}:untimed`
}

export function miniGameId(size: 4 | 6): string {
  return `mini:${size}`
}

export function dailyGameId(dateKey: string): string {
  return `daily:${dateKey}`
}

export function unitContains(unit: string, index: number, size: BoardSize): boolean {
  if (unit.startsWith('r')) return rowOf(index, size) === Number(unit.slice(1))
  if (unit.startsWith('c')) return colOf(index, size) === Number(unit.slice(1))
  if (unit.startsWith('b')) {
    const [br, bc] = unit.slice(1).split('-').map(Number)
    const { rows, cols } = { rows: size === 6 ? 2 : size === 4 ? 2 : 3, cols: size === 6 ? 3 : size === 4 ? 2 : 3 }
    const r = rowOf(index, size)
    const c = colOf(index, size)
    return r >= br && r < br + rows && c >= bc && c < bc + cols
  }
  return false
}
