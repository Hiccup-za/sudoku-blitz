import { boxShape, type BoardSize } from '../engine/mini'

export function cellCount(size: BoardSize): number {
  return size * size
}

export function cloneBoard(grid: ArrayLike<number>): number[] {
  return Array.from({ length: grid.length }, (_, i) => grid[i] || 0)
}

export function boardsEqual(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

export function inferSize(length: number): BoardSize {
  if (length === 16) return 4
  if (length === 36) return 6
  return 9
}

export function rowOf(index: number, size: BoardSize): number {
  return (index / size) | 0
}

export function colOf(index: number, size: BoardSize): number {
  return index % size
}

export function sameBox(a: number, b: number, size: BoardSize): boolean {
  const { rows, cols } = boxShape(size)
  const ar = rowOf(a, size)
  const ac = colOf(a, size)
  const br = rowOf(b, size)
  const bc = colOf(b, size)
  return ((ar / rows) | 0) === ((br / rows) | 0) && ((ac / cols) | 0) === ((bc / cols) | 0)
}

export function findBoardConflicts(grid: ArrayLike<number>, size: BoardSize): boolean[] {
  const n = cellCount(size)
  const conflicts = Array.from({ length: n }, () => false)
  for (let i = 0; i < n; i++) {
    const v = grid[i]
    if (!v) continue
    for (let j = i + 1; j < n; j++) {
      if (grid[j] !== v) continue
      if (rowOf(i, size) === rowOf(j, size) || colOf(i, size) === colOf(j, size) || sameBox(i, j, size)) {
        conflicts[i] = true
        conflicts[j] = true
      }
    }
  }
  return conflicts
}

export function remainingForBoard(grid: ArrayLike<number>, size: BoardSize): number[] {
  const counts: number[] = Array.from({ length: size + 1 }, () => size)
  counts[0] = 0
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i]
    if (v >= 1 && v <= size) counts[v]--
  }
  for (let d = 1; d <= size; d++) counts[d] = Math.max(0, counts[d])
  return counts
}

export function completedUnits(
  values: ArrayLike<number>,
  solution: ArrayLike<number>,
  size: BoardSize,
): string[] {
  const { rows, cols } = boxShape(size)
  const done: string[] = []
  const unitComplete = (indices: number[]) =>
    indices.every((i) => values[i] && values[i] === solution[i])

  for (let r = 0; r < size; r++) {
    const idx = Array.from({ length: size }, (_, c) => r * size + c)
    if (unitComplete(idx)) done.push(`r${r}`)
  }
  for (let c = 0; c < size; c++) {
    const idx = Array.from({ length: size }, (_, r) => r * size + c)
    if (unitComplete(idx)) done.push(`c${c}`)
  }
  for (let br = 0; br < size; br += rows) {
    for (let bc = 0; bc < size; bc += cols) {
      const idx: number[] = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) idx.push((br + r) * size + (bc + c))
      }
      if (unitComplete(idx)) done.push(`b${br}-${bc}`)
    }
  }
  return done
}
