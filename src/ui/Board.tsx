import { memo, type ReactNode } from 'react'
import { boxShape } from '../engine/mini'
import { colOf, rowOf, sameBox } from '../game/board'
import { unitContains, type GameState } from '../game/state'
import type { TileStyle } from '../game/prefs'
import type { Rejection } from './hooks'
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

export const Board = memo(function Board(props: {
  game: GameState
  style: TileStyle
  highlightMatches: boolean
  onSelect: (index: number) => void
  spotlight?: number | null
  slamIndex?: number | null
  fever?: boolean
  zoneWave?: number[] | null
  rejection?: Rejection | null
  /** A strip inside the frame, lined up with the board's own columns. */
  topRow?: ReactNode
}) {
  const { game } = props
  const selected = game.selected
  const selectedValue = selected != null ? game.values[selected] : 0
  const matchValue = props.highlightMatches ? selectedValue : 0
  const { rows: boxRows, cols: boxCols } = boxShape(game.size)
  const boxes = boxesFor(game.size)
  const boxCountX = game.size / boxCols

  return (
    <div className={`board-wrap ${props.style} ${game.paused ? 'is-paused' : ''} ${props.fever ? 'fever' : ''}`}>
      {props.topRow}
      <div
        className={`board size-${game.size} ${props.style} ${props.fever ? 'fever' : ''}`}
        role="grid"
        aria-label="Sudoku board"
        style={{
          gridTemplateColumns: `repeat(${boxCountX}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${game.size / boxRows}, minmax(0, 1fr))`,
        }}
      >
        {boxes.map((cells, boxIndex) => (
          <div
            key={boxIndex}
            className="box"
            style={{
              gridTemplateColumns: `repeat(${boxCols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${boxRows}, minmax(0, 1fr))`,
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
              const rejected = !value && props.rejection?.index === index ? props.rejection : null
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
                glowing ? 'glow' : '',
                game.hintIndex === index ? 'hint-burst' : '',
                value ? 'filled' : 'empty',
                crosshair ? 'crosshair' : '',
                spotlight === index ? 'spotlight' : '',
                props.slamIndex === index ? 'slam' : '',
                props.zoneWave?.includes(index) ? 'zone-wave' : '',
                rejected ? 'rejected' : '',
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
                        gridTemplateColumns: `repeat(${game.size === 9 ? 3 : game.size === 6 ? 3 : 2}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${game.size === 4 ? 2 : game.size === 6 ? 2 : 3}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: game.size }, (_, n) => (
                        <span key={n}>{game.notes[index] & (1 << n) ? n + 1 : ''}</span>
                      ))}
                    </span>
                  )}
                  {rejected && (
                    <span key={rejected.id} className="rejected-digit" aria-hidden="true">
                      {rejected.digit}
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
})
