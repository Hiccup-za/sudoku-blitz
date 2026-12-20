import { describe, expect, it } from 'vitest'
import { createRun } from '../engine/adventure'
import {
  loadAdventureProgress,
  loadAdventureRun,
  recordStageClear,
  saveAdventureRun,
} from './adventureStore'
import { memoryStore } from './storage'

describe('adventure persistence', () => {
  it('stores highest stage, cleared worlds, and the active run', () => {
    const store = memoryStore()
    recordStageClear(store, 'meadow', 4)
    recordStageClear(store, 'meadow', 10)
    const progress = loadAdventureProgress(store)
    expect(progress.highestStage.meadow).toBe(10)
    expect(progress.clearedWorlds).toEqual(['meadow'])
    expect(progress.highestStage.core).toBe(0)

    const run = { ...createRun('dunes', 'untimed', 42), hp: 64, gold: 90, stage: 3 }
    saveAdventureRun(store, run)
    expect(loadAdventureRun(store)).toEqual(run)
    saveAdventureRun(store, { ...run, active: false })
    expect(loadAdventureRun(store)).toBeNull()
  })
})
