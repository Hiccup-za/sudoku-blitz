import { boxShape } from '../engine/mini'
import { colOf, rowOf, sameBox } from '../game/board'
import { conflictsOf, unitContains, type GameState } from '../game/state'
import type { TileStyle } from '../game/prefs'
import { TILE_COLORS } from './tiles'

export function Board(props: {
  game: GameState
  style: TileStyle
  onSelect: (index: number) => void
  onResume: () => void
}) {
  const { game } = props
  const conflicts = conflictsOf(game)
  const selected = game.selected
  const selectedValue = selected != null ? game.values[selected] : 0
  const { rows: boxRows, cols: boxCols } = boxShape(game.size)

  return (
    <div className="board-wrap">
      <div
        className={`board size-${game.size} ${props.style}`}
        role="grid"
        aria-label="Sudoku board"
        style={{
          gridTemplateColumns: `repeat(${game.size}, 1fr)`,
          gridTemplateRows: `repeat(${game.size}, 1fr)`,
        }}
      >
        {game.values.map((value, index) => {
          const row = rowOf(index, game.size)
          const col = colOf(index, game.size)
          const peer =
            selected != null &&
            (row === rowOf(selected, game.size) ||
              col === colOf(selected, game.size) ||
              sameBox(index, selected, game.size))
          const same = Boolean(selectedValue && value === selectedValue)
          const glowing = game.glowUnits.some((unit) => unitContains(unit, index, game.size))
          const classes = [
            'cell',
            col % boxCols === boxCols - 1 && col !== game.size - 1 ? 'box-right' : '',
            row % boxRows === boxRows - 1 && row !== game.size - 1 ? 'box-bottom' : '',
            peer ? 'peer' : '',
            same ? 'same' : '',
            selected === index ? 'selected' : '',
            game.givens[index] ? 'given' : 'user',
            conflicts[index] ? 'conflict' : '',
            glowing ? 'glow' : '',
            game.hintIndex === index ? 'hint-burst' : '',
            value ? 'filled' : 'empty',
          ]
            .filter(Boolean)
            .join(' ')
          const tileColor = props.style === 'color' && value ? TILE_COLORS[value] : undefined
          return (
            <button
              key={index}
              className={classes}
              onClick={() => props.onSelect(index)}
              aria-label={`Row ${row + 1} column ${col + 1}${value ? `, ${value}` : ''}`}
            >
              {value ? (
                <span className="tile" style={tileColor ? { background: tileColor } : undefined}>
                  {value}
                </span>
              ) : (
                <span
                  className="notes"
                  style={{
                    gridTemplateColumns: `repeat(${game.size === 9 ? 3 : game.size === 6 ? 3 : 2}, 1fr)`,
                    gridTemplateRows: `repeat(${game.size === 4 ? 2 : game.size === 6 ? 2 : 3}, 1fr)`,
                  }}
                >
                  {Array.from({ length: game.size }, (_, n) => (
                    <span key={n}>{game.notes[index] & (1 << n) ? n + 1 : ''}</span>
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {game.paused && (
        <div className="pause-mask">
          <div>
            <h2>Paused</h2>
            <p className="muted">The board is hidden while the clock is stopped.</p>
            <button className="primary-btn" onClick={props.onResume}>
              Resume
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
