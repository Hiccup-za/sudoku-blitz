import { generatePuzzleSafe } from './generator'
import { hashString } from './rng'
import type { Difficulty, Puzzle } from './types'

/** Sunday → Saturday difficulty rotation, labelled on the daily card. */
export const DAILY_DIFFICULTY_BY_WEEKDAY: Difficulty[] = [
  'ultra', // Sunday
  'easy', // Monday
  'easy', // Tuesday
  'medium', // Wednesday
  'medium', // Thursday
  'hard', // Friday
  'hard', // Saturday
]

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) throw new Error(`Invalid date key: ${dateKey}`)
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

export function weekdayOfDateKey(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey)
  return new Date(year, month - 1, day).getDay()
}

export function dailyDifficulty(dateKey: string): Difficulty {
  return DAILY_DIFFICULTY_BY_WEEKDAY[weekdayOfDateKey(dateKey)]
}

export function dailySeed(dateKey: string): number {
  return hashString(`sudoku-blitz-classic-daily-v1:${dateKey}`)
}

export function generateDailyPuzzle(dateKey: string): Puzzle {
  const difficulty = dailyDifficulty(dateKey)
  const seed = dailySeed(dateKey)
  const puzzle = generatePuzzleSafe({ difficulty, seed })
  return { ...puzzle, difficulty, seed }
}
