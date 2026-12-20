import { useEffect, useRef, useState } from 'react'
import { digitQuiver, idleFloat } from './juice'

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function DynaText(props: { text: string; value: number; pulse: number }) {
  const chars = [...props.text]
  const [now, setNow] = useState(() => performance.now())
  const [waveAt, setWaveAt] = useState(0)
  const lastPulse = useRef(props.pulse)

  useEffect(() => {
    if (reducedMotion()) return
    let raf = 0
    const tick = (time: number) => {
      setNow(time)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (props.pulse === lastPulse.current) return
    lastPulse.current = props.pulse
    setWaveAt(performance.now())
  }, [props.pulse])

  const t = now / 1000
  const quiver = digitQuiver(props.value)
  const reduce = reducedMotion()

  const sizeClass = chars.length >= 8 ? 'tight' : chars.length >= 6 ? 'compact' : ''

  return (
    <span className={`dyna-text ${sizeClass}`.trim()} aria-label={props.text}>
      {chars.map((char, index) => {
        const age = waveAt ? (now - waveAt) / 1000 - index * 0.025 : 99
        const wave = !reduce && age >= 0 && age < 0.22 ? Math.sin((age / 0.22) * Math.PI) * 0.28 : 0
        const shake = !reduce && age >= 0 && age < 0.28 ? Math.sin(age * 70 + index) * quiver * 0.35 : 0
        const bob = reduce ? 0 : idleFloat(t, index)
        return (
          <span
            key={`${index}-${char}`}
            className="dyna-char"
            style={{
              transform: `translate(${shake}px, ${bob}px) scale(${1 + wave})`,
            }}
          >
            {char}
          </span>
        )
      })}
    </span>
  )
}
