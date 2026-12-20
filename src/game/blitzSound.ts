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

export function playBlitzHit(enabled: boolean, streak: number, fever: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  const freq = LADDER[Math.min(LADDER.length - 1, Math.max(0, streak - 1))]
  tone(context, freq, fever ? 0.16 : 0.11, fever ? 0.05 : 0.038, 'triangle')
  tone(context, freq * 2, 0.08, 0.016, 'sine', 0.01)
}

export function playBlitzWrong(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 110, 0.12, 0.04, 'sine')
}

export function playZoneClear(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 523.25, 0.16, 0.035, 'triangle')
  tone(context, 659.25, 0.18, 0.03, 'triangle', 0.06)
  tone(context, 783.99, 0.24, 0.028, 'triangle', 0.12)
}

export function playFeverSwell(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 659.25, 0.28, 0.03, 'sine')
  tone(context, 987.77, 0.32, 0.022, 'sine', 0.05)
  tone(context, 1318.51, 0.36, 0.018, 'triangle', 0.1)
}

export function playBoardClear(enabled: boolean): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  tone(context, 523.25, 0.14, 0.03, 'triangle')
  tone(context, 659.25, 0.14, 0.03, 'triangle', 0.08)
  tone(context, 783.99, 0.16, 0.03, 'triangle', 0.16)
  tone(context, 1046.5, 0.28, 0.034, 'triangle', 0.24)
}
