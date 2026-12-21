import { parseDateKey } from '../engine/daily'
import type { Difficulty } from '../engine/types'
import { STORAGE_KEYS, readJson, writeJson, type KeyValueStore } from './storage'

export type DayStatus = 'completed' | 'in-progress' | 'today' | 'unplayed' | 'future'

export interface DailyRecord {
  dateKey: string
  difficulty: Difficulty
  status: 'in-progress' | 'completed'
  elapsedMs: number
  completedAt?: number
}

export type DailyMap = Record<string, DailyRecord>

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function compareDateKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function isFutureDate(dateKey: string, todayKey: string): boolean {
  return compareDateKeys(dateKey, todayKey) > 0
}

/** Daily boards open on their day and close when the month ends. */
export function isPlayableDate(dateKey: string, todayKey: string): boolean {
  return dateKey.slice(0, 7) === todayKey.slice(0, 7) && !isFutureDate(dateKey, todayKey)
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

export function monthDateKeys(year: number, month: number): string[] {
  const count = daysInMonth(year, month)
  const keys: string[] = []
  for (let d = 1; d <= count; d++) {
    keys.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  }
  return keys
}

export function yearDateKeys(year: number): string[] {
  const keys: string[] = []
  for (let m = 1; m <= 12; m++) keys.push(...monthDateKeys(year, m))
  return keys
}

export function loadDailyMap(store: KeyValueStore): DailyMap {
  return readJson<DailyMap>(store, STORAGE_KEYS.daily, {})
}

export function saveDailyMap(store: KeyValueStore, map: DailyMap): void {
  writeJson(store, STORAGE_KEYS.daily, map)
}

export function upsertDailyRecord(store: KeyValueStore, record: DailyRecord): DailyMap {
  const map = loadDailyMap(store)
  const prev = map[record.dateKey]
  if (prev?.status === 'completed' && record.status !== 'completed') {
    return map
  }
  map[record.dateKey] = record
  saveDailyMap(store, map)
  return map
}

export function dayStatus(
  dateKey: string,
  todayKey: string,
  map: DailyMap,
): DayStatus {
  if (isFutureDate(dateKey, todayKey)) return 'future'
  const rec = map[dateKey]
  if (rec?.status === 'completed') return 'completed'
  if (rec?.status === 'in-progress') return 'in-progress'
  if (dateKey === todayKey) return 'today'
  return 'unplayed'
}

function addDays(dateKey: string, delta: number): string {
  const { year, month, day } = parseDateKey(dateKey)
  const dt = new Date(year, month - 1, day + delta)
  return localDateKey(dt)
}

export function computeStreaks(map: DailyMap, todayKey: string): { current: number; longest: number } {
  const completed = Object.values(map)
    .filter((r) => r.status === 'completed')
    .map((r) => r.dateKey)
    .sort()

  let longest = 0
  let run = 0
  let prev: string | null = null
  for (const key of completed) {
    if (prev && addDays(prev, 1) === key) run++
    else run = 1
    if (run > longest) longest = run
    prev = key
  }

  let current = 0
  let cursor = map[todayKey]?.status === 'completed' ? todayKey : addDays(todayKey, -1)
  while (map[cursor]?.status === 'completed') {
    current++
    cursor = addDays(cursor, -1)
  }

  return { current, longest }
}

export function monthlyCompletionCount(map: DailyMap, year: number, month: number): number {
  return monthDateKeys(year, month).filter((k) => map[k]?.status === 'completed').length
}

export function yearlyCompletionCount(map: DailyMap, year: number): number {
  return yearDateKeys(year).filter((k) => map[k]?.status === 'completed').length
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
