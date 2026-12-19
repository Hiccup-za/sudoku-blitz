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

export function nextMilestoneCallout(completed: number, days: number): string {
  if (completed >= days) return 'Gold month complete'
  if (completed >= 20) {
    const left = days - completed
    return `${left} more crown${left === 1 ? '' : 's'} for Gold`
  }
  if (completed >= 10) {
    const left = 20 - completed
    return `${left} more crown${left === 1 ? '' : 's'} for Silver`
  }
  const left = 10 - completed
  return `${left} more crown${left === 1 ? '' : 's'} for Bronze`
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
