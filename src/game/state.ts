import { bitOf, cloneGrid, findConflicts, gridsEqual, remainingCounts } from '../engine/grid'
import type { CellValue, Difficulty, Grid } from '../engine/types'

export interface Snapshot {
  values: Grid
  notes: number[]
}

export interface GameState {
  id: string
  kind: 'free' | 'daily'
  dateKey?: string
  difficulty: Difficulty
  puzzle: Grid
  solution: Grid
  values: Grid
  notes: number[]
  givens: boolean[]
  selected: number | null
  notesMode: boolean
  history: Snapshot[]
  future: Snapshot[]
  elapsedMs: number
  paused: boolean
  completed: boolean
  hintsUsed: number
  mistakes: number
  startedAt: number
}

export interface SavedGame extends Omit<GameState, 'startedAt'> {
  updatedAt: number
}

function emptyNotes(): number[] {
  return Array.from({ length: 81 }, () => 0)
}

export function createGame(options: {
  id: string
  kind: 'free' | 'daily'
  dateKey?: string
  difficulty: Difficulty
  puzzle: Grid
  solution: Grid
}): GameState {
  const puzzle = cloneGrid(options.puzzle)
  return {
    id: options.id,
    kind: options.kind,
    dateKey: options.dateKey,
    difficulty: options.difficulty,
    puzzle,
    solution: cloneGrid(options.solution),
    values: cloneGrid(puzzle),
    notes: emptyNotes(),
    givens: puzzle.map((v) => v !== 0),
    selected: puzzle.findIndex((v) => v === 0),
    notesMode: false,
    history: [],
    future: [],
    elapsedMs: 0,
    paused: false,
    completed: false,
    hintsUsed: 0,
    mistakes: 0,
    startedAt: Date.now(),
  }
}

function snapshot(state: GameState): Snapshot {
  return { values: cloneGrid(state.values), notes: state.notes.slice() }
}

function pushHistory(state: GameState): GameState {
  return {
    ...state,
    history: [...state.history, snapshot(state)].slice(-200),
    future: [],
  }
}

function withCompletion(state: GameState): GameState {
  const completed = gridsEqual(state.values, state.solution)
  return { ...state, completed, paused: completed ? false : state.paused }
}

export function selectCell(state: GameState, index: number): GameState {
  if (index < 0 || index > 80) return state
  return { ...state, selected: index }
}

export function moveSelection(state: GameState, dRow: number, dCol: number): GameState {
  const current = state.selected ?? 0
  const row = Math.max(0, Math.min(8, ((current / 9) | 0) + dRow))
  const col = Math.max(0, Math.min(8, (current % 9) + dCol))
  return { ...state, selected: row * 9 + col }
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

function clearPeerNotes(notes: number[], index: number, digit: number): number[] {
  const next = notes.slice()
  const bit = bitOf(digit)
  const row = (index / 9) | 0
  const col = index % 9
  const boxRow = ((row / 3) | 0) * 3
  const boxCol = ((col / 3) | 0) * 3
  for (let i = 0; i < 81; i++) {
    const r = (i / 9) | 0
    const c = i % 9
    const sameBox = r >= boxRow && r < boxRow + 3 && c >= boxCol && c < boxCol + 3
    if (r === row || c === col || sameBox) next[i] &= ~bit
  }
  next[index] = 0
  return next
}

export function enterDigit(state: GameState, digit: number): GameState {
  if (state.paused || state.completed) return state
  const index = state.selected
  if (index == null || state.givens[index]) return state
  if (digit < 1 || digit > 9) return state

  if (state.notesMode) {
    if (state.values[index]) return state
    const next = pushHistory(state)
    const notes = next.notes.slice()
    notes[index] ^= bitOf(digit)
    return { ...next, notes }
  }

  if (state.values[index] === digit) {
    return eraseCell(state)
  }

  const next = pushHistory(state)
  const values = cloneGrid(next.values)
  values[index] = digit as CellValue
  const notes = clearPeerNotes(next.notes, index, digit)
  const mistakes = digit !== state.solution[index] ? next.mistakes + 1 : next.mistakes
  return withCompletion({ ...next, values, notes, mistakes })
}

export function eraseCell(state: GameState): GameState {
  if (state.paused || state.completed) return state
  const index = state.selected
  if (index == null || state.givens[index]) return state
  if (!state.values[index] && !state.notes[index]) return state
  const next = pushHistory(state)
  const values = cloneGrid(next.values)
  const notes = next.notes.slice()
  values[index] = 0
  notes[index] = 0
  return { ...next, values, notes, completed: false }
}

export function undo(state: GameState): GameState {
  if (state.history.length === 0 || state.paused) return state
  const previous = state.history[state.history.length - 1]
  return {
    ...state,
    values: cloneGrid(previous.values),
    notes: previous.notes.slice(),
    history: state.history.slice(0, -1),
    future: [snapshot(state), ...state.future],
    completed: gridsEqual(previous.values, state.solution),
  }
}

export function redo(state: GameState): GameState {
  if (state.future.length === 0 || state.paused) return state
  const nextSnap = state.future[0]
  return {
    ...state,
    values: cloneGrid(nextSnap.values),
    notes: nextSnap.notes.slice(),
    history: [...state.history, snapshot(state)],
    future: state.future.slice(1),
    completed: gridsEqual(nextSnap.values, state.solution),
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
  const values = cloneGrid(next.values)
  const digit = state.solution[index]
  values[index] = digit
  const notes = clearPeerNotes(next.notes, index, digit)
  return withCompletion({
    ...next,
    values,
    notes,
    selected: index,
    hintsUsed: next.hintsUsed + 1,
  })
}

export function conflictsOf(state: GameState): boolean[] {
  return findConflicts(state.values)
}

export function remainingOf(state: GameState): number[] {
  return remainingCounts(state.values)
}

export function serializeGame(state: GameState): SavedGame {
  const { startedAt: _startedAt, ...rest } = state
  return { ...rest, updatedAt: Date.now() }
}

export function restoreGame(saved: SavedGame): GameState {
  return {
    ...saved,
    puzzle: cloneGrid(saved.puzzle),
    solution: cloneGrid(saved.solution),
    values: cloneGrid(saved.values),
    notes: saved.notes.slice(),
    givens: saved.givens.slice(),
    history: saved.history.map((h) => ({ values: cloneGrid(h.values), notes: h.notes.slice() })),
    future: saved.future.map((h) => ({ values: cloneGrid(h.values), notes: h.notes.slice() })),
    startedAt: Date.now(),
  }
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function freeGameId(difficulty: Difficulty): string {
  return `free:${difficulty}`
}

export function dailyGameId(dateKey: string): string {
  return `daily:${dateKey}`
}
