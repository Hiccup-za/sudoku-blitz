import { generateDailyPuzzle } from './daily'
import { generatePuzzleSafe } from './generator'
import type { Difficulty, Puzzle } from './types'
import type { EngineRequest, EngineResponse } from './worker'

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, { resolve: (puzzle: Puzzle) => void; reject: (error: Error) => void }>()

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null
  if (worker) return worker
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<EngineResponse>) => {
      const msg = event.data
      const wait = pending.get(msg.id)
      if (!wait) return
      pending.delete(msg.id)
      if (msg.ok) wait.resolve(msg.puzzle)
      else wait.reject(new Error(msg.error))
    }
    worker.onerror = () => {
      for (const wait of pending.values()) wait.reject(new Error('Puzzle engine worker failed'))
      pending.clear()
      worker = null
    }
    return worker
  } catch {
    return null
  }
}

function ask(request: EngineRequest): Promise<Puzzle> {
  const instance = getWorker()
  if (!instance) {
    try {
      const puzzle =
        request.type === 'daily'
          ? generateDailyPuzzle(request.dateKey)
          : generatePuzzleSafe({ difficulty: request.difficulty, seed: request.seed })
      return Promise.resolve(puzzle)
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error('Generation failed'))
    }
  }
  return new Promise((resolve, reject) => {
    pending.set(request.id, { resolve, reject })
    instance.postMessage(request)
  })
}

export function generatePuzzleAsync(difficulty: Difficulty, seed?: number): Promise<Puzzle> {
  return ask({ id: nextId++, type: 'generate', difficulty, seed })
}

export function generateDailyAsync(dateKey: string): Promise<Puzzle> {
  return ask({ id: nextId++, type: 'daily', dateKey })
}
