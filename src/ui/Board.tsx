import { boxShape } from '../engine/mini'
import { colOf, rowOf, sameBox } from '../game/board'
import { conflictsOf, unitContains, type GameState } from '../game/state'
import type { TileStyle } from '../game/prefs'
import { tileFill, tileVars } from './tiles'

function boxesFor(size: GameState['size']): number[][] {
  const { rows, cols } = boxShape(size)
  const boxes: number[][] = []
  for (let br = 0; br < size; br += rows) {
    for (let bc = 0; bc < size; bc += cols) {
      const cells: number[] = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) cells.push((br + r) * size + (bc + c))
      }
      boxes.push(cells)
    }
  }
  return boxes
}

export function Board(props: {
  game: GameState
  style: TileStyle
  highlightMatches: boolean
  armedDigit: number | null
  onSelect: (index: number) => void
  spotlight?: number | null
  slamIndex?: number | null
  fever?: boolean
  zoneWave?: number[] | null
  wrongIndex?: number | null
}) {
  const { game } = props
  const conflicts = conflictsOf(game)
  const selected = game.selected
  const selectedValue = selected != null ? game.values[selected] : 0
  const matchValue = props.highlightMatches ? selectedValue || props.armedDigit || 0 : 0
  const { rows: boxRows, cols: boxCols } = boxShape(game.size)
  const boxes = boxesFor(game.size)
  const boxCountX = game.size / boxCols

  return (
    <div className={`board-wrap ${props.style} ${game.paused ? 'is-paused' : ''} ${props.fever ? 'fever' : ''}`}>
      <div
        className={`board size-${game.size} ${props.style} ${props.fever ? 'fever' : ''}`}
        role="grid"
        aria-label="Sudoku board"
        style={{
          gridTemplateColumns: `repeat(${boxCountX}, 1fr)`,
          gridTemplateRows: `repeat(${game.size / boxRows}, 1fr)`,
        }}
      >
        {boxes.map((cells, boxIndex) => (
          <div
            key={boxIndex}
            className="box"
            style={{
              gridTemplateColumns: `repeat(${boxCols}, 1fr)`,
              gridTemplateRows: `repeat(${boxRows}, 1fr)`,
            }}
          >
            {cells.map((index) => {
              const value = game.values[index]
              const row = rowOf(index, game.size)
              const col = colOf(index, game.size)
              const peer =
                selected != null &&
                (row === rowOf(selected, game.size) ||
                  col === colOf(selected, game.size) ||
                  sameBox(index, selected, game.size))
              const same = Boolean(matchValue && value === matchValue)
              const glowing = game.glowUnits.some((unit) => unitContains(unit, index, game.size))
              const spotlight = props.spotlight ?? null
              const wavePos = props.zoneWave?.indexOf(index) ?? -1
              const crosshair =
                spotlight != null &&
                (row === rowOf(spotlight, game.size) ||
                  col === colOf(spotlight, game.size) ||
                  sameBox(index, spotlight, game.size))
              const classes = [
                'cell',
                peer ? 'peer' : '',
                same ? 'same' : '',
                selected === index ? 'selected' : '',
                game.givens[index] ? 'given' : 'user',
                conflicts[index] ? 'conflict' : '',
                glowing ? 'glow' : '',
                game.hintIndex === index ? 'hint-burst' : '',
                value ? 'filled' : 'empty',
                crosshair ? 'crosshair' : '',
                spotlight === index ? 'spotlight' : '',
                props.slamIndex === index ? 'slam' : '',
                props.zoneWave?.includes(index) ? 'zone-wave' : '',
                props.wrongIndex === index ? 'wrong-flash' : '',
              ]
                .filter(Boolean)
                .join(' ')
              const fill = tileFill(props.style, value)
              return (
                <button
                  key={index}
                  className={classes}
                  onClick={() => props.onSelect(index)}
                  data-spotlight={spotlight === index ? 'true' : undefined}
                  aria-label={`Row ${row + 1} column ${col + 1}${value ? `, ${value}` : ''}`}
                >
                  {spotlight === index && !value && (
                    <span className="reticle" aria-hidden="true">
                      <i /><i /><i /><i />
                    </span>
                  )}
                  {value ? (
                    <span
                      className="tile"
                      style={{
                        ...(tileVars(props.style, value) ?? (fill ? { background: fill } : {})),
                        ...(wavePos >= 0 ? { animationDelay: `${(wavePos % 9) * 32}ms` } : {}),
                      }}
                    >
                      {value}
                      {!game.givens[index] && props.style === 'color' && <i className="user-pip" />}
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
        ))}
        {game.size === 9 && (
          <div className="box-rules" aria-hidden="true">
            <i className="v v1" />
            <i className="v v2" />
            <i className="h h1" />
            <i className="h h2" />
          </div>
        )}
      </div>
    </div>
  )
}
