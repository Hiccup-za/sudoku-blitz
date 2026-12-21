import { audio, tone } from './audio'

export function playTone(enabled: boolean, kind: 'place' | 'wrong' | 'hint' | 'complete'): void {
  if (!enabled) return
  const context = audio()
  if (!context) return
  if (kind === 'place') {
    tone(context, 420, 0.07, 0.035, 'triangle')
    tone(context, 180, 0.05, 0.02, 'sine', 0.01)
    return
  }
  if (kind === 'wrong') {
    tone(context, 150, 0.12, 0.05, 'triangle')
    tone(context, 104, 0.16, 0.05, 'triangle', 0.08)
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
