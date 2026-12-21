import { BoltIcon, CrownIcon } from './icons'

export function HomeScreen(props: {
  bestScore: number
  crowns: number
  onBlitz: () => void
  onCasual: () => void
  onDaily: () => void
  onClassic: () => void
}) {
  return (
    <div className="home-screen">
      <div className="home-brand">
      <div className="home-emblem" aria-hidden="true">
        <i>7</i>
        <i>1</i>
        <i>4</i>
      </div>
      <h1>
        <span className="word-sudoku">SUDOKU</span>
        <span className="word-blitz">
          BLITZ
          <span className="bolt"><BoltIcon /></span>
        </span>
      </h1>
      <p className="home-best">
        BEST SCORE
        <strong>{props.bestScore.toLocaleString()}</strong>
      </p>
      </div>
      <div className="home-modes">
      <button className="play-blitz" onClick={props.onBlitz}>
        PLAY BLITZ
        <small>90 seconds. Keep the streak alive.</small>
      </button>
      <button className="casual-blitz" onClick={props.onCasual}>
        CASUAL BLITZ
        <small>Blitz scoring, no clock.</small>
      </button>
      <button className="daily-blitz" onClick={props.onDaily}>
        <span className="daily-title">
          <CrownIcon className="crown-mark" />
          DAILY BLITZ
          <span>{props.crowns}</span>
        </span>
        <small>One board a day. Win crowns.</small>
      </button>
      <button className="classic-link" onClick={props.onClassic}>
        CLASSIC MODE
        <small>Full Sudoku, timed or untimed.</small>
      </button>
      </div>
    </div>
  )
}
