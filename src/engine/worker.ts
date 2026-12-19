import { generateDailyPuzzle } from './daily'
import { generatePuzzleSafe } from './generator'
import type { Difficulty, Puzzle } from './types'

export type EngineRequest =
  | { id: number; type: 'generate'; difficulty: Difficulty; seed?: number }
  | { id: number; type: 'daily'; dateKey: string }

export type EngineResponse =
  | { id: number; ok: true; puzzle: Puzzle }
  | { id: number; ok: false; error: string }

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null
  postMessage: (message: EngineResponse) => void
}

workerScope.onmessage = (event) => {
  const msg = event.data
  try {
    const puzzle =
      msg.type === 'daily'
        ? generateDailyPuzzle(msg.dateKey)
        : generatePuzzleSafe({ difficulty: msg.difficulty, seed: msg.seed })
    workerScope.postMessage({ id: msg.id, ok: true, puzzle })
  } catch (error) {
    workerScope.postMessage({
      id: msg.id,
      ok: false,
      error: error instanceof Error ? error.message : 'Generation failed',
    })
  }
}
