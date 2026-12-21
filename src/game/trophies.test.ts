import { describe, expect, it } from 'vitest'
import type { DailyMap } from './calendar'
import { allTimeCrowns, monthTrophyProgress, trophyTier } from './trophies'
import { remainingForBoard } from './board'
import { createGame, enterDigit, selectCell } from './state'

function completed(dateKey: string): DailyMap[string] {
  return {
    dateKey,
    difficulty: 'easy',
    status: 'completed',
    elapsedMs: 1000,
    completedAt: 1,
  }
}

describe('daily crowns and trophies', () => {
  it('counts all-time crowns from completed days', () => {
    const map: DailyMap = {
      '2026-03-12': completed('2026-03-12'),
      '2026-03-13': completed('2026-03-13'),
      '2026-03-17': {
        dateKey: '2026-03-17',
        difficulty: 'medium',
        status: 'in-progress',
        elapsedMs: 4000,
      },
    }
    expect(allTimeCrowns(map)).toBe(2)
  })

  it('awards bronze at 10, silver at 20, and gold for a full month', () => {
    expect(trophyTier(9, 31)).toBe('none')
    expect(trophyTier(10, 31)).toBe('bronze')
    expect(trophyTier(20, 31)).toBe('silver')
    expect(trophyTier(31, 31)).toBe('gold')
    expect(trophyTier(28, 28)).toBe('gold')
  })

  it('reports monthly trophy progress', () => {
    const map: DailyMap = {}
    for (let day = 1; day <= 10; day++) {
      const key = `2026-03-${String(day).padStart(2, '0')}`
      map[key] = completed(key)
    }
    const progress = monthTrophyProgress(map, 2026, 3)
    expect(progress.completed).toBe(10)
    expect(progress.days).toBe(31)
    expect(progress.bronze).toBe(true)
    expect(progress.silver).toBe(false)
    expect(progress.gold).toBe(false)
    expect(progress.tier).toBe('bronze')
  })
})

describe('mini board remaining counts', () => {
  it('tracks remaining digits on a 4×4 board', () => {
    const puzzle = [1, 0, 0, 4, 0, 4, 1, 0, 0, 1, 4, 0, 4, 0, 0, 1]
    const solution = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1]
    let game = createGame({
      id: 'mini:4',
      kind: 'mini',
      difficulty: 'easy',
      size: 4,
      puzzle,
      solution,
    })
    expect(remainingForBoard(game.values, game.size)[1]).toBe(0)
    expect(remainingForBoard(game.values, game.size)[2]).toBe(4)
    game = selectCell(game, 1)
    game = enterDigit(game, 2)
    expect(remainingForBoard(game.values, game.size)[2]).toBe(3)
    expect(remainingForBoard(game.values, 4)[1]).toBe(0)
  })
})
