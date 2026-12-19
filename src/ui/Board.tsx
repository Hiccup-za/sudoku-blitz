import { conflictsOf, type GameState } from '../game/state'

export function Board(props: {
  game: GameState
  onSelect: (index: number) => void
  onResume: () => void
}) {
  const { game } = props
  const conflicts = conflictsOf(game)
  const selected = game.selected
  const selectedValue = selected != null ? game.values[selected] : 0
  const selRow = selected != null ? (selected / 9) | 0 : -1
  const selCol = selected != null ? selected % 9 : -1
  const selBox = selected != null ? (((selRow / 3) | 0) * 3 + ((selCol / 3) | 0)) : -1

  return (
    <div className="board-wrap">
      <div className="board" role="grid" aria-label="Sudoku board">
        {game.values.map((value, index) => {
          const row = (index / 9) | 0
          const col = index % 9
          const box = ((row / 3) | 0) * 3 + ((col / 3) | 0)
          const peer = selected != null && (row === selRow || col === selCol || box === selBox)
          const same = Boolean(selectedValue && value === selectedValue)
          const classes = [
            'cell',
            col === 2 || col === 5 ? 'box-right' : '',
            row === 2 || row === 5 ? 'box-bottom' : '',
            peer ? 'peer' : '',
            same ? 'same' : '',
            selected === index ? 'selected' : '',
            game.givens[index] ? 'given' : 'user',
            conflicts[index] ? 'conflict' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={index}
              className={classes}
              onClick={() => props.onSelect(index)}
              aria-label={`Row ${row + 1} column ${col + 1}${value ? `, ${value}` : ''}`}
            >
              {value ? (
                value
              ) : (
                <span className="notes">
                  {Array.from({ length: 9 }, (_, n) => (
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
