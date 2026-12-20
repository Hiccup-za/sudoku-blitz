import { useEffect, useRef } from 'react'
import { TILE_COLORS } from './tiles'

export interface ScorePopup {
  id: number
  x: number
  y: number
  text: string
  label: string
}

export function BlitzJuice(props: {
  burst: { x: number; y: number; digit: number; fever: boolean } | null
  popups: ScorePopup[]
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !props.burst) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * 2
    canvas.height = rect.height * 2
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    const color = TILE_COLORS[props.burst.digit] || '#f4b41a'
    const count = props.burst.fever ? 12 : 9
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count
      return { x: props.burst!.x, y: props.burst!.y, vx: Math.cos(angle) * 2.4, vy: Math.sin(angle) * 2.4, life: 1 }
    })
    let frame = 0
    let raf = 0
    const draw = () => {
      ctx.clearRect(0, 0, rect.width, rect.height)
      for (const spark of sparks) {
        spark.x += spark.vx
        spark.y += spark.vy
        spark.life -= 0.06
        if (spark.life <= 0) continue
        ctx.globalAlpha = Math.max(0, spark.life)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(spark.x, spark.y, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      frame++
      if (frame < 18) raf = requestAnimationFrame(draw)
      else ctx.clearRect(0, 0, rect.width, rect.height)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [props.burst])

  return (
    <div className="blitz-juice" aria-hidden="true">
      <canvas ref={canvasRef} />
      {props.popups.map((popup) => (
        <div key={popup.id} className="score-popup" style={{ left: popup.x, top: popup.y }}>
          {popup.label && <b>{popup.label}</b>}
          <span>{popup.text}</span>
        </div>
      ))}
    </div>
  )
}
