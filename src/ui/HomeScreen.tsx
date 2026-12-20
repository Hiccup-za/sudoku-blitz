import { CrownIcon } from './icons'

export function HomeScreen(props: {
  bestScore: number
  crowns: number
  onBlitz: () => void
  onDaily: () => void
  onClassic: () => void
}) {
  return (
    <div className="home-screen">
      <div className="home-mark" aria-hidden="true">
        <i /><i /><i /><i /><i /><i /><i /><i /><i />
      </div>
      <h1>SUDOKU BLITZ</h1>
      <p className="home-best">Best {props.bestScore.toLocaleString()}</p>
      <button className="play-blitz" onClick={props.onBlitz}>
        PLAY BLITZ
      </button>
      <button className="daily-blitz" onClick={props.onDaily}>
        <CrownIcon className="crown-mark" />
        DAILY BLITZ
        <span>{props.crowns}</span>
      </button>
      <button className="classic-link" onClick={props.onClassic}>
        Classic Mode
      </button>
    </div>
  )
}
