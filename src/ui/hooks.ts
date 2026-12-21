import { useCallback, useEffect, useRef, useState } from 'react'

/** Holds a value for a moment, then clears it. A new value restarts the timer. */
export function useFlash<T>(ms: number): [T | null, (value: T) => void, () => void] {
  const [value, setValue] = useState<T | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const flash = useCallback(
    (next: T) => {
      window.clearTimeout(timer.current)
      setValue(() => next)
      timer.current = window.setTimeout(() => setValue(null), ms)
    },
    [ms],
  )
  const clear = useCallback(() => {
    window.clearTimeout(timer.current)
    setValue(null)
  }, [])
  return [value, flash, clear]
}

export interface Rejection {
  id: number
  index: number
  digit: number
}

/** The digit that was just refused, shown briefly in its cell and on its key. */
export function useRejection(): [Rejection | null, (index: number, digit: number) => void] {
  const [rejection, flash] = useFlash<Rejection>(750)
  const nextId = useRef(1)
  const reject = useCallback(
    (index: number, digit: number) => flash({ id: nextId.current++, index, digit }),
    [flash],
  )
  return [rejection, reject]
}

export function useKeydown(handler: (event: KeyboardEvent) => void): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      latest.current(event)
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])
}

/** Runs when the player switches tab or app, so a timed game can pause itself. */
export function usePageHidden(onHidden: () => void): void {
  const latest = useRef(onHidden)
  useEffect(() => {
    latest.current = onHidden
  })
  useEffect(() => {
    const listen = () => {
      if (document.hidden) latest.current()
    }
    document.addEventListener('visibilitychange', listen)
    return () => document.removeEventListener('visibilitychange', listen)
  }, [])
}
