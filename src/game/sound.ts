let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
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
  gain.gain.value = gainValue
  osc.connect(gain)
  gain.connect(context.destination)
  const start = context.currentTime + delay
  osc.start(start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.stop(start + duration + 0.02)
}

export function playTone(enabled: boolean, kind: 'place' | 'hint' | 'complete'): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  if (kind === 'place') {
    tone(context, 420, 0.07, 0.035, 'triangle')
    tone(context, 180, 0.05, 0.02, 'sine', 0.01)
    return
  }
  if (kind === 'hint') {
    tone(context, 520, 0.16, 0.03, 'sine')
    return
  }
  tone(context, 523, 0.18, 0.03, 'sine')
  tone(context, 659, 0.2, 0.028, 'sine', 0.08)
  tone(context, 784, 0.28, 0.024, 'sine', 0.16)
}
