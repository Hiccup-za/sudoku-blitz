import type { AdventureClock, AdventureRun, WorldId } from '../engine/adventure'
import { WORLDS } from '../engine/adventure'
import { readJson, writeJson, type KeyValueStore } from './storage'

const PROGRESS_KEY = 'sudoku-blitz.adventure-progress.v1'
const RUN_KEY = 'sudoku-blitz.adventure-run.v1'
const CLOCK_KEY = 'sudoku-blitz.adventure-clock.v1'

export interface AdventureProgress {
  clearedWorlds: WorldId[]
  highestStage: Record<WorldId, number>
}

const EMPTY_PROGRESS: AdventureProgress = {
  clearedWorlds: [],
  highestStage: { meadow: 0, caverns: 0, dunes: 0, citadel: 0, core: 0 },
}

export function loadAdventureProgress(store: KeyValueStore): AdventureProgress {
  const raw = readJson<AdventureProgress>(store, PROGRESS_KEY, EMPTY_PROGRESS)
  return {
    clearedWorlds: raw.clearedWorlds?.filter((id) => WORLDS.some((world) => world.id === id)) ?? [],
    highestStage: { ...EMPTY_PROGRESS.highestStage, ...raw.highestStage },
  }
}

export function saveAdventureProgress(store: KeyValueStore, progress: AdventureProgress): void {
  writeJson(store, PROGRESS_KEY, progress)
}

export function recordStageClear(store: KeyValueStore, worldId: WorldId, slot: number): AdventureProgress {
  const progress = loadAdventureProgress(store)
  const highestStage = {
    ...progress.highestStage,
    [worldId]: Math.max(progress.highestStage[worldId] ?? 0, slot),
  }
  const clearedWorlds =
    slot >= 10 && !progress.clearedWorlds.includes(worldId)
      ? [...progress.clearedWorlds, worldId]
      : progress.clearedWorlds
  const next = { clearedWorlds, highestStage }
  saveAdventureProgress(store, next)
  return next
}

export function loadAdventureRun(store: KeyValueStore): AdventureRun | null {
  const run = readJson<AdventureRun | null>(store, RUN_KEY, null)
  if (!run || !run.active || !WORLDS.some((world) => world.id === run.worldId)) return null
  return run
}

export function saveAdventureRun(store: KeyValueStore, run: AdventureRun | null): void {
  if (!run || !run.active) store.removeItem(RUN_KEY)
  else writeJson(store, RUN_KEY, run)
}

export function loadAdventureClock(store: KeyValueStore): AdventureClock {
  return store.getItem(CLOCK_KEY) === 'untimed' ? 'untimed' : 'timed'
}

export function saveAdventureClock(store: KeyValueStore, clock: AdventureClock): void {
  store.setItem(CLOCK_KEY, clock)
}
