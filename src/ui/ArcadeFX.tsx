import { useEffect, useRef } from 'react'

export interface ArcadeBurst {
  id: number
  x: number
  y: number
  color: string
  fever: boolean
}

export interface ArcadeCallout {
  id: number
  x: number
  y: number
  stamp: string
  score?: string
  tone: 'gold' | 'cyan' | 'magenta' | 'red'
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  size: number
  color: string
  kind: 'diamond' | 'shard' | 'ember'
  rot: number
  vr: number
}

interface Ring {
  x: number
  y: number
  r: number
  life: number
  color: string
}

interface Ember {
  x: number
  y: number
  vy: number
  size: number
  life: number
  hue: number
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function ArcadeFX(props: {
  bursts: ArcadeBurst[]
  callouts: ArcadeCallout[]
  fever: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sparks = useRef<Spark[]>([])
  const rings = useRef<Ring[]>([])
  const embers = useRef<Ember[]>([])
  const seen = useRef(new Set<number>())
  const feverRef = useRef(props.fever)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    if (reducedMotion()) return
    for (const burst of props.bursts) {
      if (seen.current.has(burst.id)) continue
      seen.current.add(burst.id)
      const count = burst.fever ? 26 : 18
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3
        const speed = 2.2 + Math.random() * 3.4
        sparks.current.push({
          x: burst.x,
          y: burst.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          life: 1,
          size: 2.4 + Math.random() * 3.2,
          color: burst.color,
          kind: i % 3 === 0 ? 'diamond' : i % 3 === 1 ? 'shard' : 'ember',
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
        })
      }
      rings.current.push({ x: burst.x, y: burst.y, r: 6, life: 1, color: burst.color })
    }
    wake.current()
  }, [props.bursts])

  useEffect(() => {
    feverRef.current = props.fever && !reducedMotion()
    wake.current()
  }, [props.fever])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr)
        canvas.height = Math.floor(rect.height * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, rect.width, rect.height)

      if (feverRef.current) {
        if (embers.current.length < 28 && Math.random() < 0.45) {
          embers.current.push({
            x: Math.random() * rect.width,
            y: rect.height + 8,
            vy: 0.6 + Math.random() * 1.1,
            size: 1.4 + Math.random() * 2.2,
            life: 1,
            hue: Math.random() > 0.5 ? 42 : 320,
          })
        }
        for (const ember of embers.current) {
          ember.y -= ember.vy
          ember.x += Math.sin(ember.y * 0.04) * 0.35
          ember.life -= 0.006
          ctx.globalAlpha = Math.max(0, ember.life) * 0.85
          ctx.fillStyle = `hsl(${ember.hue} 100% 62%)`
          ctx.beginPath()
          ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2)
          ctx.fill()
        }
        embers.current = embers.current.filter((ember) => ember.life > 0 && ember.y > -10)
      } else {
        embers.current = []
      }

      for (const ring of rings.current) {
        ring.r += 3.4
        ring.life -= 0.045
        ctx.globalAlpha = Math.max(0, ring.life)
        ctx.strokeStyle = ring.color
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2)
        ctx.stroke()
      }
      rings.current = rings.current.filter((ring) => ring.life > 0)

      for (const spark of sparks.current) {
        spark.x += spark.vx
        spark.y += spark.vy
        spark.vy += 0.08
        spark.life -= 0.028
        spark.rot += spark.vr
        if (spark.life <= 0) continue
        ctx.save()
        ctx.globalAlpha = Math.max(0, spark.life)
        ctx.translate(spark.x, spark.y)
        ctx.rotate(spark.rot)
        ctx.fillStyle = spark.color
        if (spark.kind === 'diamond') {
          ctx.beginPath()
          ctx.moveTo(0, -spark.size)
          ctx.lineTo(spark.size * 0.7, 0)
          ctx.lineTo(0, spark.size)
          ctx.lineTo(-spark.size * 0.7, 0)
          ctx.closePath()
          ctx.fill()
        } else if (spark.kind === 'shard') {
          ctx.fillRect(-spark.size * 0.35, -spark.size, spark.size * 0.7, spark.size * 1.8)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, spark.size * 0.55, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      sparks.current = sparks.current.filter((spark) => spark.life > 0)
      ctx.globalAlpha = 1
      const busy = feverRef.current || rings.current.length > 0 || sparks.current.length > 0
      if (busy) raf = requestAnimationFrame(draw)
      else {
        raf = 0
        ctx.clearRect(0, 0, rect.width, rect.height)
      }
    }
    // Sleeps when nothing is on screen, so an idle board does not drain the battery.
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }
    wake.current()
    return () => {
      wake.current = () => {}
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="arcade-fx" aria-hidden="true">
      <canvas ref={canvasRef} />
      {props.callouts.map((callout) => (
        <div
          key={callout.id}
          className={`arcade-callout ${callout.tone}`}
          style={{ left: callout.x, top: callout.y }}
        >
          {callout.stamp && <b>{callout.stamp}</b>}
          {callout.score && <span>{callout.score}</span>}
        </div>
      ))}
    </div>
  )
}
