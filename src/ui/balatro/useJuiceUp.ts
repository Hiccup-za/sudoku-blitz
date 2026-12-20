import { useEffect, useRef, useState } from 'react'
import { JUICE_DURATION, juiceRotation, juiceScale } from './juice'

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useJuiceUp(trigger: number, amount = 0.4): { scale: number; rot: number } {
  const [pose, setPose] = useState({ scale: 1, rot: 0 })
  const frame = useRef(0)

  useEffect(() => {
    if (!trigger || reducedMotion()) {
      setPose({ scale: 1, rot: 0 })
      return
    }
    const sign: 1 | -1 = Math.random() < 0.5 ? -1 : 1
    const started = performance.now()
    setPose({ scale: juiceScale(0, amount), rot: 0 })

    const tick = (now: number) => {
      const t = (now - started) / 1000
      if (t >= JUICE_DURATION) {
        setPose({ scale: 1, rot: 0 })
        return
      }
      setPose({ scale: juiceScale(t, amount), rot: juiceRotation(t, amount, sign) })
      frame.current = requestAnimationFrame(tick)
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [trigger, amount])

  return pose
}
