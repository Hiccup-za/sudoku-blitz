import { generateDailyPuzzle } from './daily'
import { generatePuzzleSafe } from './generator'
import type { Difficulty, Puzzle } from './types'
import type { EngineRequest, EngineResponse } from './worker'

let worker: Worker | null = null
let workerFailed = false
let nextId = 1
interface Waiting {
  request: EngineRequest
  resolve: (puzzle: Puzzle) => void
  reject: (error: Error) => void
}

const pending = new Map<number, Waiting>()

function generateHere(request: EngineRequest): Puzzle {
  return request.type === 'daily'
    ? generateDailyPuzzle(request.dateKey)
    : generatePuzzleSafe({ difficulty: request.difficulty, seed: request.seed })
}

function settleHere(waiting: Waiting): void {
  try {
    waiting.resolve(generateHere(waiting.request))
  } catch (error) {
    waiting.reject(error instanceof Error ? error : new Error('Generation failed'))
  }
}

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null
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
      // The worker could not load or crashed, so finish the work on this thread.
      const waiting = [...pending.values()]
      pending.clear()
      workerFailed = true
      worker = null
      waiting.forEach(settleHere)
    }
    return worker
  } catch {
    return null
  }
}

function ask(request: EngineRequest): Promise<Puzzle> {
  const instance = getWorker()
  return new Promise((resolve, reject) => {
    const waiting = { request, resolve, reject }
    if (!instance) {
      settleHere(waiting)
      return
    }
    pending.set(request.id, waiting)
    instance.postMessage(request)
  })
}

export function generatePuzzleAsync(difficulty: Difficulty, seed?: number): Promise<Puzzle> {
  return ask({ id: nextId++, type: 'generate', difficulty, seed })
}

export function generateDailyAsync(dateKey: string): Promise<Puzzle> {
  return ask({ id: nextId++, type: 'daily', dateKey })
}
