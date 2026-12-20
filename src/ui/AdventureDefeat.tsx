export function AdventureDefeat(props: {
  title: string
  gold: number
  stagesCleared: number
  onRetry: () => void
  onWorlds: () => void
}) {
  return (
    <div className="adventure-defeat">
      <p className="summary-kicker">{props.title}</p>
      <dl className="summary-stats">
        <div><dt>GOLD</dt><dd>{props.gold}</dd></div>
        <div><dt>STAGES</dt><dd>{props.stagesCleared}</dd></div>
      </dl>
      <button className="cta-btn" onClick={props.onRetry}>RETRY</button>
      <button className="ghost-btn" onClick={props.onWorlds}>WORLD SELECT</button>
    </div>
  )
}
