import { useEffect, useRef } from 'react'
import { flameIntensity, flameScrollSpeed, HEAT_PALETTES, heatBand, swirlAmount } from './juice'

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_spin;
uniform float u_flame;
uniform float u_scroll;
uniform vec4 u_score;
uniform vec4 u_mult;

vec3 paint(vec2 screen) {
  float pixel = max(2.0, length(u_res) / 220.0);
  vec2 uv = (floor(screen / pixel) * pixel - 0.5 * u_res) / length(u_res);
  float uv_len = length(uv);
  float speed = u_time * 0.18 + 12.2;
  float angle = atan(uv.y, uv.x) + speed - 8.0 * (u_spin * uv_len + (1.0 - u_spin));
  uv = vec2(uv_len * cos(angle), uv_len * sin(angle));
  uv *= 28.0;
  speed = u_time * 1.7;
  vec2 uv2 = vec2(uv.x + uv.y);
  for (int i = 0; i < 5; i++) {
    uv2 += sin(max(uv.x, uv.y)) + uv;
    uv += 0.5 * vec2(cos(5.1123314 + 0.353 * uv2.y + speed * 0.131121), sin(uv2.x - 0.113 * speed));
    uv -= cos(uv.x + uv.y) - sin(uv.x * 0.711 - uv.y);
  }
  float contrast = 1.15 + 0.45 * u_spin;
  float paint_res = min(2.0, max(0.0, length(uv) * 0.035 * contrast));
  float c1p = max(0.0, 1.0 - contrast * abs(1.0 - paint_res));
  float c2p = max(0.0, 1.0 - contrast * abs(paint_res));
  float c3p = 1.0 - min(1.0, c1p + c2p);
  return u_c1 * c1p + u_c2 * c2p + u_c3 * c3p;
}

vec4 flame(vec2 screen, vec4 box, vec3 body, vec3 tip, float id) {
  if (u_flame < 0.08) return vec4(0.0);
  vec2 local = (screen - box.xy) / max(box.zw, vec2(1.0));
  if (local.x < -0.28 || local.x > 1.28 || local.y < -1.35 || local.y > 1.12) return vec4(0.0);
  float pixel = 1.0 / 42.0;
  vec2 uv = floor(local / pixel) * pixel - vec2(0.5, 0.15);
  vec2 sv = uv * (7.2 + 2.4 / (2.0 + 2.0 * u_flame)) + vec2(0.0, u_time * u_scroll + id * 1.7);
  vec2 sv2 = vec2(0.0);
  for (int i = 0; i < 5; i++) {
    sv2 += sv + 0.05 * sv2.yx + 0.3 * (cos(length(sv) * 0.411) + 0.3344 * sin(length(sv)));
    sv += 0.5 * vec2(
      cos(cos(sv2.y) + u_time * 0.08) * sin(3.22 + sv2.x - u_time * 0.15),
      sin(-sv2.x * 1.21 + 0.11 * u_time) * cos(sv2.y * 0.91 - 0.13 * u_time)
    );
  }
  float smoke = length(sv) * 0.18;
  smoke += max(0.0, 1.15 - u_flame) * max(0.0, 1.6 * (local.y - 0.15));
  if (abs(local.x - 0.5) > 0.46) smoke += 8.0 * (abs(local.x - 0.5) - 0.46);
  if (smoke > 1.0) return vec4(0.0);
  vec3 col = body;
  if (local.y < 0.28) col = mix(tip, body, local.y / 0.28);
  float alpha = clamp((1.0 - smoke) * min(1.0, u_flame), 0.0, 0.92);
  return vec4(col, alpha);
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec3 col = paint(screen);
  vec4 chips = flame(screen, u_score, vec3(0.0, 0.616, 1.0), vec3(0.361, 0.824, 0.361), 1.0);
  vec4 mult = flame(screen, u_mult, vec3(0.996, 0.373, 0.333), vec3(1.0, 0.620, 0.102), 2.4);
  col = mix(col, chips.rgb, chips.a);
  col = mix(col, mult.rgb, mult.a);
  gl_FragColor = vec4(col, 1.0);
}
`

const FLAME_FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_flame;
uniform float u_scroll;
uniform vec4 u_score;
uniform vec4 u_mult;

float tongueMask(float x, float center, float sway, float halfWidth) {
  return halfWidth - abs(x - center - sway);
}

vec4 flame(vec2 screen, vec4 box, vec3 body, vec3 tip, float id) {
  if (u_flame < 0.08) return vec4(0.0);
  float pix = 3.0;
  vec2 sp = floor(screen / pix) * pix + vec2(pix * 0.5);
  vec2 local = (sp - box.xy) / max(box.zw, vec2(1.0));
  float rise = 0.62 + min(u_flame, 3.0) * 0.18;
  if (local.x < -0.16 || local.x > 1.16 || local.y < -rise || local.y > 0.86) return vec4(0.0);
  float climb = (0.86 - local.y) / (0.86 + rise);
  float t = u_time * u_scroll + id * 2.3;
  float swayA = sin(t * 1.8 + climb * 5.4) * 0.055 * climb;
  float swayB = sin(t * 2.2 + 1.6 + climb * 4.6) * 0.05 * climb;
  float swayC = sin(t * 1.4 + 3.2 + climb * 6.2) * 0.045 * climb;
  float taper = 1.0 - climb * 0.7;
  float mask = tongueMask(local.x, 0.28, swayA, 0.2 * taper);
  mask = max(mask, tongueMask(local.x, 0.5, swayB, 0.24 * taper));
  mask = max(mask, tongueMask(local.x, 0.72, swayC, 0.18 * taper));
  if (climb < 0.48) mask = max(mask, 0.48 - abs(local.x - 0.5) * 0.92);
  mask += sin(local.x * 22.0 + t * 2.2 + climb * 8.0) * 0.03;
  if (mask < 0.0) return vec4(0.0);
  float fade = smoothstep(1.0, 0.7, climb);
  float alpha = clamp(mask * 9.0, 0.0, 1.0) * fade;
  if (alpha < 0.05) return vec4(0.0);
  vec3 col = mix(body, tip, smoothstep(0.62, 0.9, climb));
  float core = 1.0 - smoothstep(0.28, 0.52, climb);
  col = mix(col, vec3(1.0, 0.957, 0.722), core * 0.7);
  col = mix(col, vec3(1.0), core * core * 0.55);
  return vec4(col, alpha);
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec4 chips = flame(screen, u_score, vec3(0.0, 0.616, 1.0), vec3(0.361, 0.824, 0.361), 1.0);
  vec4 mult = flame(screen, u_mult, vec3(0.996, 0.373, 0.333), vec3(1.0, 0.620, 0.102), 2.4);
  vec4 outc = chips.a > mult.a ? chips : mult;
  gl_FragColor = outc;
}
`

function hex(color: string): [number, number, number] {
  const n = Number.parseInt(color.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function boxUniform(canvas: HTMLCanvasElement, selector: string): [number, number, number, number] {
  const host = canvas.getBoundingClientRect()
  const node = canvas.closest('.balatro-marquee')?.querySelector(selector)
  if (!node) return [0, 0, 1, 1]
  const rect = node.getBoundingClientRect()
  const sx = canvas.width / Math.max(1, host.width)
  const sy = canvas.height / Math.max(1, host.height)
  return [(rect.left - host.left) * sx, (rect.top - host.top) * sy, rect.width * sx, rect.height * sy]
}

function drawFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  colors: [string, string, string],
  flame: number,
  score: [number, number, number, number],
  mult: [number, number, number, number],
) {
  const cell = 4
  for (let y = 0; y < height; y += cell) {
    for (let x = 0; x < width; x += cell) {
      const nx = x / width
      const ny = y / height
      const warp =
        Math.sin(nx * 9 + time * 0.7 + Math.sin(ny * 7 - time * 0.4)) +
        Math.cos(ny * 8 - time * 0.5 + Math.cos(nx * 6 + time * 0.3))
      const pick = warp > 0.45 ? colors[1] : warp < -0.35 ? colors[2] : colors[0]
      ctx.fillStyle = pick
      ctx.fillRect(x, y, cell, cell)
    }
  }
  if (flame < 0.08) return
  paintPixelFlame(ctx, score, time, flame, '#009DFF', '#5CD25C')
  paintPixelFlame(ctx, mult, time, flame, '#FE5F55', '#FF9E1A')
}

function paintPixelFlame(
  ctx: CanvasRenderingContext2D,
  box: [number, number, number, number],
  time: number,
  intensity: number,
  body: string,
  tip: string,
) {
  const [x, y, w, h] = box
  const cell = 3
  const rise = h * (0.62 + Math.min(intensity, 3) * 0.18)
  const bottom = y + h * 0.86
  const top = y - rise
  const tongues = [
    { cx: 0.28, width: 0.2, phase: 0.2 },
    { cx: 0.5, width: 0.24, phase: 1.7 },
    { cx: 0.72, width: 0.18, phase: 3.1 },
  ]
  for (let py = bottom; py > top; py -= cell) {
    const climb = (bottom - py) / Math.max(1, bottom - top)
    const fade = climb > 0.68 ? Math.max(0, (1 - climb) / 0.32) : 1
    if (fade <= 0.05) continue
    for (let px = x - w * 0.14; px < x + w * 1.14; px += cell) {
      const lx = (px + cell * 0.5 - x) / w
      let inside = climb < 0.42 && Math.abs(lx - 0.5) < 0.46
      for (const tongue of tongues) {
        const sway = Math.sin(time * (2.1 + intensity * 0.2) + tongue.phase + climb * 5.2) * 0.05 * climb
        const half = tongue.width * (1 - climb * 0.7)
        if (Math.abs(lx - tongue.cx - sway) < half) inside = true
      }
      if (!inside) continue
      let color = climb > 0.72 ? tip : body
      if (climb < 0.46) color = climb < 0.34 ? '#FFF4B8' : body
      if (climb < 0.22) color = '#FFFFFF'
      ctx.globalAlpha = 0.94 * fade
      ctx.fillStyle = color
      ctx.fillRect(px, py - cell, cell, cell)
    }
  }
  ctx.globalAlpha = 1
}

function setupGl(canvas: HTMLCanvasElement, frag: string, alpha: boolean) {
  const gl = canvas.getContext('webgl', { alpha, antialias: false, premultipliedAlpha: false })
  if (!gl) return null
  const vs = compile(gl, gl.VERTEX_SHADER, VERT)
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag)
  if (!vs || !fs) return null
  const program = gl.createProgram()
  if (!program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program))
    return null
  }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  return { gl, program, buffer }
}

export function MarqueeCanvas(props: { multiplier: number; flames: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flameRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props

  useEffect(() => {
    const canvas = propsRef.current.flames ? flameRef.current : canvasRef.current
    const flameCanvas = propsRef.current.flames ? flameRef.current : null
    if (!canvas) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const bg = propsRef.current.flames ? null : setupGl(canvas, FRAG, false)
    const flameGl = flameCanvas ? setupGl(flameCanvas, FLAME_FRAG, true) : null
    const gl = bg?.gl ?? null
    const program = bg?.program ?? null
    const buffer = bg?.buffer ?? null
    const uniforms: Record<string, WebGLUniformLocation | null> = {}
    const flameUniforms: Record<string, WebGLUniformLocation | null> = {}

    if (flameCanvas) flameCanvas.dataset.renderer = flameGl ? 'webgl' : '2d'
    else canvas.dataset.renderer = program ? 'webgl' : '2d'
    const ctx2d = program || flameCanvas ? null : canvas.getContext('2d')
    const flame2d = flameGl || !flameCanvas ? null : flameCanvas.getContext('2d')

    let raf = 0
    let last = 0
    let flame = flameIntensity(propsRef.current.multiplier)
    let flameVel = 0
    const current = hex(HEAT_PALETTES[heatBand(propsRef.current.multiplier)][0])
    const current2 = hex(HEAT_PALETTES[heatBand(propsRef.current.multiplier)][1])
    const current3 = hex(HEAT_PALETTES[heatBand(propsRef.current.multiplier)][2])
    let hidden = document.hidden

    const resize = () => {
      const host = canvas.parentElement?.getBoundingClientRect()
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(rect.width, host?.width ?? 0)
      const height = Math.max(rect.height, host?.height ?? 0)
      const dpr = propsRef.current.flames ? 1 : 0.6
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
    }
    resize()

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (hidden) return
      if (now - last < 1000 / 60) return
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      const multiplier = propsRef.current.multiplier
      const targetFlame = propsRef.current.flames ? flameIntensity(multiplier) : 0
      const spring = 18
      flameVel += (targetFlame - flame) * spring * dt
      flameVel *= Math.pow(0.08, dt)
      flame += flameVel * dt * 8
      const palette = HEAT_PALETTES[heatBand(multiplier)]
      const ease = reduce ? 1 : Math.min(1, dt / 0.6)
      const t1 = hex(palette[0])
      const t2 = hex(palette[1])
      const t3 = hex(palette[2])
      for (let i = 0; i < 3; i++) {
        current[i] = lerp(current[i], t1[i], ease)
        current2[i] = lerp(current2[i], t2[i], ease)
        current3[i] = lerp(current3[i], t3[i], ease)
      }
      const time = reduce ? 0 : now / 1000
      const score = boxUniform(canvas, '.balatro-box.chips')
      const mult = boxUniform(canvas, '.balatro-box.mult')

      if (program && gl) {
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.useProgram(program)
        const loc = gl.getAttribLocation(program, 'a_pos')
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        const set = (name: string) => {
          uniforms[name] ??= gl.getUniformLocation(program!, name)
          return uniforms[name]
        }
        gl.uniform2f(set('u_res'), canvas.width, canvas.height)
        gl.uniform1f(set('u_time'), time)
        gl.uniform3fv(set('u_c1'), current)
        gl.uniform3fv(set('u_c2'), current2)
        gl.uniform3fv(set('u_c3'), current3)
        gl.uniform1f(set('u_spin'), swirlAmount(multiplier))
        gl.uniform1f(set('u_flame'), flame)
        gl.uniform1f(set('u_scroll'), flameScrollSpeed(multiplier))
        gl.uniform4fv(set('u_score'), score)
        gl.uniform4fv(set('u_mult'), mult)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      } else if (ctx2d) {
        const toHex = (rgb: number[]) =>
          `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`
        drawFallback(ctx2d, canvas.width, canvas.height, time, [toHex(current), toHex(current2), toHex(current3)], 0, score, mult)
      }

      if (flameCanvas && propsRef.current.flames) {
        const fScore = boxUniform(flameCanvas, '.balatro-box.chips')
        const fMult = boxUniform(flameCanvas, '.balatro-box.mult')
        if (flameGl) {
          const fgl = flameGl.gl
          fgl.viewport(0, 0, flameCanvas.width, flameCanvas.height)
          fgl.clearColor(0, 0, 0, 0)
          fgl.clear(fgl.COLOR_BUFFER_BIT)
          fgl.enable(fgl.BLEND)
          fgl.blendFunc(fgl.SRC_ALPHA, fgl.ONE_MINUS_SRC_ALPHA)
          fgl.useProgram(flameGl.program)
          const loc = fgl.getAttribLocation(flameGl.program, 'a_pos')
          fgl.bindBuffer(fgl.ARRAY_BUFFER, flameGl.buffer)
          fgl.enableVertexAttribArray(loc)
          fgl.vertexAttribPointer(loc, 2, fgl.FLOAT, false, 0, 0)
          const set = (name: string) => {
            flameUniforms[name] ??= fgl.getUniformLocation(flameGl.program, name)
            return flameUniforms[name]
          }
          fgl.uniform2f(set('u_res'), flameCanvas.width, flameCanvas.height)
          fgl.uniform1f(set('u_time'), time)
          fgl.uniform1f(set('u_flame'), flame)
          fgl.uniform1f(set('u_scroll'), flameScrollSpeed(multiplier))
          fgl.uniform4fv(set('u_score'), fScore)
          fgl.uniform4fv(set('u_mult'), fMult)
          fgl.drawArrays(fgl.TRIANGLE_STRIP, 0, 4)
        } else if (flame2d) {
          flame2d.clearRect(0, 0, flameCanvas.width, flameCanvas.height)
          if (flame >= 0.08) {
            paintPixelFlame(flame2d, fScore, time, flame, '#009DFF', '#5CD25C')
            paintPixelFlame(flame2d, fMult, time, flame, '#FE5F55', '#FF9E1A')
          }
        }
      } else if (flame2d && flameCanvas) {
        flame2d.clearRect(0, 0, flameCanvas.width, flameCanvas.height)
      }
    }

    const onVis = () => {
      hidden = document.hidden
    }
    document.addEventListener('visibilitychange', onVis)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    if (canvas.parentElement) observer.observe(canvas.parentElement)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  if (props.flames) {
    return <canvas ref={flameRef} className="marquee-canvas flames" aria-hidden="true" />
  }
  return <canvas ref={canvasRef} className="marquee-canvas bg" aria-hidden="true" />
}
