let ctx: AudioContext | null = null

export function playTone(enabled: boolean, kind: 'place' | 'hint' | 'complete'): void {
  if (!enabled || typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = kind === 'complete' ? 660 : kind === 'hint' ? 520 : 380
  gain.gain.value = 0.04
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
  osc.stop(ctx.currentTime + 0.2)
}
