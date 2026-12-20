export function RunSummary(props: {
  score: number
  newBest: boolean
  cellsCleared: number
  maxStreak: number
  blitzHits: number
  zonesCleared: number
  onAgain: () => void
  onHome: () => void
}) {
  return (
    <div className="summary-screen">
      <p className="summary-kicker">Run complete</p>
      <strong className="summary-score">{props.score.toLocaleString()}</strong>
      {props.newBest && <span className="best-stamp">NEW BEST</span>}
      <dl className="summary-stats">
        <div><dt>Cells Cleared</dt><dd>{props.cellsCleared}</dd></div>
        <div><dt>Max Streak</dt><dd>{props.maxStreak}</dd></div>
        <div><dt>Blitz Hits</dt><dd>{props.blitzHits}</dd></div>
        <div><dt>Zones Cleared</dt><dd>{props.zonesCleared}</dd></div>
      </dl>
      <button className="play-blitz" onClick={props.onAgain}>PLAY AGAIN</button>
      <button className="classic-link" onClick={props.onHome}>Home</button>
    </div>
  )
}
