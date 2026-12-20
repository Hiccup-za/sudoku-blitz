const LADDER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093]

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(
  context: AudioContext,
  frequency: number,
  duration: number,
  gainValue: number,
  type: OscillatorType,
  delay = 0,
) {
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = type
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(gainValue, context.currentTime + delay)
  osc.connect(gain)
  gain.connect(context.destination)
  const start = context.currentTime + delay
  osc.start(start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.stop(start + duration + 0.02)
}

function thock(context: AudioContext, fever: boolean) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.05), context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  src.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = fever ? 420 : 280
  gain.gain.setValueAtTime(fever ? 0.09 : 0.06, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.05)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(context.destination)
  src.start()
}

export function playBlitzHit(enabled: boolean, streak: number, fever: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  thock(context, fever)
  const pitch = 1 + 0.016 * Math.max(0, streak - 1)
  const freq = LADDER[Math.min(LADDER.length - 1, Math.max(0, streak - 1))] * pitch
  tone(context, freq, fever ? 0.18 : 0.12, fever ? 0.055 : 0.042, 'triangle')
  tone(context, freq * 2, 0.09, 0.018, 'sine', 0.012)
  if (fever) tone(context, 62, 0.16, 0.07, 'sine')
}

export function playBlitzWrong(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 92, 0.14, 0.055, 'sine')
  tone(context, 70, 0.16, 0.03, 'triangle', 0.02)
}

export function playZoneClear(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 523.25, 0.16, 0.038, 'triangle')
  tone(context, 659.25, 0.18, 0.034, 'triangle', 0.05)
  tone(context, 783.99, 0.26, 0.032, 'triangle', 0.1)
  tone(context, 1046.5, 0.22, 0.02, 'sine', 0.12)
}

export function playFeverSwell(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 261.63, 0.34, 0.04, 'sawtooth')
  tone(context, 329.63, 0.34, 0.032, 'triangle', 0.02)
  tone(context, 392.0, 0.36, 0.03, 'triangle', 0.04)
  tone(context, 523.25, 0.4, 0.028, 'sine', 0.06)
  tone(context, 783.99, 0.42, 0.02, 'sine', 0.1)
}

export function playBoardClear(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 523.25, 0.14, 0.034, 'triangle')
  tone(context, 659.25, 0.14, 0.032, 'triangle', 0.07)
  tone(context, 783.99, 0.16, 0.03, 'triangle', 0.14)
  tone(context, 1046.5, 0.3, 0.036, 'triangle', 0.22)
  tone(context, 1318.51, 0.28, 0.02, 'sine', 0.28)
}
