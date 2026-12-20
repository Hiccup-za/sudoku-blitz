import { CrownIcon } from './icons'

export function HomeScreen(props: {
  bestScore: number
  crowns: number
  onBlitz: () => void
  onCasual: () => void
  onAdventure: () => void
  onDaily: () => void
  onClassic: () => void
}) {
  return (
    <div className="home-screen">
      <div className="home-emblem" aria-hidden="true">
        <i>7</i>
        <i>1</i>
        <i>4</i>
      </div>
      <h1>
        <span className="word-sudoku">SUDOKU</span>
        <span className="word-blitz">
          BLITZ
          <svg className="bolt" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M13.2 2 4 13.4h6.1L9.4 22 20 9.8h-6.4L13.2 2Z" />
          </svg>
        </span>
      </h1>
      <p className="home-best">
        BEST SCORE
        <strong>{props.bestScore.toLocaleString()}</strong>
      </p>
      <button className="play-blitz" onClick={props.onBlitz}>
        PLAY BLITZ
      </button>
      <button className="casual-blitz" onClick={props.onCasual}>
        CASUAL BLITZ
      </button>
      <button className="adventure-btn" onClick={props.onAdventure}>
        <svg className="adventure-mark" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M12 2.4 14.2 8H20l-4.4 3.4L17.4 18 12 14.6 6.6 18l1.8-6.6L4 8h5.8L12 2.4Z" />
          <path fill="#FFE08A" d="M11.2 13.2h1.6v7.2h-1.6z" />
        </svg>
        ADVENTURE
      </button>
      <button className="daily-blitz" onClick={props.onDaily}>
        <CrownIcon className="crown-mark" />
        DAILY BLITZ
        <span>{props.crowns}</span>
      </button>
      <button className="classic-link" onClick={props.onClassic}>
        CLASSIC MODE
      </button>
    </div>
  )
}
