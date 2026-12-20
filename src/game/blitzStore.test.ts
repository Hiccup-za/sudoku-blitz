import { describe, expect, it } from 'vitest'
import { loadBlitzBest, loadCasualBest, recordBlitzBest, recordCasualBest } from './blitzStore'
import { memoryStore } from './storage'

describe('blitz best scores', () => {
  it('keeps Casual Blitz best score separate from timed Blitz', () => {
    const store = memoryStore()
    recordBlitzBest(store, 12000, 6)
    recordCasualBest(store, 44000, 11)

    expect(loadBlitzBest(store)).toEqual({ score: 12000, streak: 6 })
    expect(loadCasualBest(store)).toEqual({ score: 44000, streak: 11 })

    const casual = recordCasualBest(store, 18000, 4)
    expect(casual.newBest).toBe(false)
    expect(loadCasualBest(store).score).toBe(44000)
    expect(loadBlitzBest(store).score).toBe(12000)

    const timed = recordBlitzBest(store, 15000, 7)
    expect(timed.newBest).toBe(true)
    expect(loadBlitzBest(store)).toEqual({ score: 15000, streak: 7 })
    expect(loadCasualBest(store).score).toBe(44000)
  })
})
