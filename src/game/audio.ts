let ctx: AudioContext | null = null

/** One shared context. iOS starts it suspended, so every sound tries to resume it. */
export function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function tone(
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
