import { multiplierForStreak } from '../engine/blitz'
import { BoltIcon } from './icons'
import { tileVars } from './tiles'

const BOXES = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]
const LAST_STEP = 8

/**
 * The streak as a tenth Sudoku row, docked to the top of the board. Each correct digit
 * fills the next cell. Cells 1 to 8 are the multiplier steps, and cell 9 is Overdrive.
 */
export function ComboRow(props: { streak: number; multiplier: number; fever: boolean; lostStreak: number }) {
  const current = Math.min(props.streak, LAST_STEP)
  return (
    <div
      className={`combo-row ${props.fever ? 'full' : ''}`}
      role="img"
      aria-label={`Combo ×${props.multiplier}${props.fever ? ', Overdrive' : ''}`}
    >
      {BOXES.map((steps) => (
        <div className="combo-box" key={steps[0]}>
          {steps.map((step) => {
            const bolt = step > LAST_STEP
            const lit = bolt ? props.fever : props.streak >= step
            const lost = !lit && props.lostStreak >= (bolt ? LAST_STEP : step)
            const state = lit ? 'lit' : lost ? 'lost' : ''
            return (
              <span
                key={step}
                className={`combo-cell ${state} ${step === current ? 'current' : ''}`}
                style={lit ? tileVars('color', step) : undefined}
              >
                {bolt ? <BoltIcon /> : `×${multiplierForStreak(step)}`}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
