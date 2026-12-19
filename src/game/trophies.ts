import { daysInMonth, monthlyCompletionCount, type DailyMap } from './calendar'

export type TrophyTier = 'none' | 'bronze' | 'silver' | 'gold'

export function allTimeCrowns(map: DailyMap): number {
  return Object.values(map).filter((record) => record.status === 'completed').length
}

export function trophyTier(completed: number, days: number): TrophyTier {
  if (completed >= days) return 'gold'
  if (completed >= 20) return 'silver'
  if (completed >= 10) return 'bronze'
  return 'none'
}

export function monthTrophyProgress(map: DailyMap, year: number, month: number): {
  completed: number
  days: number
  tier: TrophyTier
  bronze: boolean
  silver: boolean
  gold: boolean
} {
  const completed = monthlyCompletionCount(map, year, month)
  const days = daysInMonth(year, month)
  return {
    completed,
    days,
    tier: trophyTier(completed, days),
    bronze: completed >= 10,
    silver: completed >= 20,
    gold: completed >= days,
  }
}
