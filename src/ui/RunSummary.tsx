function rankFor(score: number, maxStreak: number): string {
  if (score >= 80000 || (score >= 50000 && maxStreak >= 10)) return 'S+'
  if (score >= 40000) return 'S'
  if (score >= 22000) return 'A'
  if (score >= 10000) return 'B'
  return 'C'
}

export function RunSummary(props: {
  score: number
  newBest: boolean
  best: number
  cellsCleared: number
  maxStreak: number
  blitzHits: number
  zonesCleared: number
  timeMs: number
  casual?: boolean
  onAgain: () => void
  onHome: () => void
}) {
  const rank = rankFor(props.score, props.maxStreak)
  const kicker = props.casual ? 'CASUAL RUN' : props.timeMs <= 0 ? "TIME'S UP!" : 'RUN COMPLETE'
  return (
    <div className="summary-screen">
      <p className="summary-kicker">{kicker}</p>
      <strong className="summary-score">{props.score.toLocaleString()}</strong>
      <div className="summary-badges">
        <span className={`rank-badge rank-${rank.replace('+', 'plus')}`}>{rank}</span>
        {props.newBest ? (
          <span className="best-stamp">NEW BEST!</span>
        ) : (
          <span className="summary-best">Best {props.best.toLocaleString()}</span>
        )}
      </div>
      <dl className="summary-stats">
        <div><dt>CELLS</dt><dd>{props.cellsCleared}</dd></div>
        <div><dt>MAX STREAK</dt><dd>{props.maxStreak}</dd></div>
        <div><dt>BLITZ HITS</dt><dd>{props.blitzHits}</dd></div>
        <div><dt>ZONES</dt><dd>{props.zonesCleared}</dd></div>
      </dl>
      <div className="summary-actions">
        <button className="play-blitz" onClick={props.onAgain}>PLAY AGAIN</button>
        <button className="classic-link" onClick={props.onHome}>HOME</button>
      </div>
    </div>
  )
}
