import { dailyDifficulty } from '../engine/daily'
import { DIFFICULTY_LABEL } from '../engine/types'
import {
  dayStatus,
  daysInMonth,
  isPlayableDate,
  MONTH_NAMES,
  monthDateKeys,
  type DailyMap,
} from '../game/calendar'
import { formatTime } from '../game/state'

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export function DailyCalendar(props: {
  year: number
  month: number
  todayKey: string
  mode: 'month' | 'year'
  map: DailyMap
  streaks: { current: number; longest: number }
  monthDone: number
  yearDone: number
  onMode: (mode: 'month' | 'year') => void
  onMonth: (month: number) => void
  onPlay: (dateKey: string) => void
}) {
  const firstDow = new Date(props.year, props.month - 1, 1).getDay()
  const keys = monthDateKeys(props.year, props.month)

  return (
    <>
      <section className="panel">
        <div className="calendar-head">
          <div>
            <div className="kicker">{props.year} daily archive</div>
            <h2>
              {props.mode === 'month' ? MONTH_NAMES[props.month - 1] : 'Full year'}
            </h2>
          </div>
          <div className="segmented">
            <button className={props.mode === 'month' ? 'active' : ''} onClick={() => props.onMode('month')}>
              Month
            </button>
            <button className={props.mode === 'year' ? 'active' : ''} onClick={() => props.onMode('year')}>
              Year
            </button>
          </div>
        </div>
      </section>

      <div className="stat-row">
        <div className="stat">
          <b>{props.streaks.current}</b>
          <span>Streak</span>
        </div>
        <div className="stat">
          <b>{props.streaks.longest}</b>
          <span>Best</span>
        </div>
        <div className="stat">
          <b>{props.monthDone}</b>
          <span>This month</span>
        </div>
        <div className="stat">
          <b>{props.yearDone}</b>
          <span>This year</span>
        </div>
      </div>

      {props.mode === 'month' ? (
        <section className="panel">
          <div className="calendar-head">
            <button className="ghost-btn" onClick={() => props.onMonth(Math.max(1, props.month - 1))} disabled={props.month === 1}>
              Prev
            </button>
            <strong>
              {MONTH_NAMES[props.month - 1]} {props.year}
            </strong>
            <button
              className="ghost-btn"
              onClick={() => props.onMonth(Math.min(12, props.month + 1))}
              disabled={props.month === 12}
            >
              Next
            </button>
          </div>
          <div className="month-grid" style={{ marginTop: 10 }}>
            {DOW.map((d, i) => (
              <div key={`${d}-${i}`} className="dow">
                {d}
              </div>
            ))}
            {Array.from({ length: firstDow }, (_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {keys.map((dateKey) => {
              const status = dayStatus(dateKey, props.todayKey, props.map)
              const playable = isPlayableDate(dateKey, props.todayKey)
              const rec = props.map[dateKey]
              return (
                <button
                  key={dateKey}
                  className={`day-cell ${status}`}
                  disabled={!playable}
                  onClick={() => props.onPlay(dateKey)}
                  title={`${dateKey} · ${DIFFICULTY_LABEL[dailyDifficulty(dateKey)]}`}
                >
                  {Number(dateKey.slice(8))}
                  {status === 'completed' && rec ? <small>{formatTime(rec.elapsedMs)}</small> : null}
                  {status === 'in-progress' ? <small>open</small> : null}
                  {status === 'future' ? <small>lock</small> : null}
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <div className="year-grid">
          {Array.from({ length: 12 }, (_, i) => {
            const month = i + 1
            const monthKeys = monthDateKeys(props.year, month)
            const done = monthKeys.filter((k) => props.map[k]?.status === 'completed').length
            const pad = new Date(props.year, i, 1).getDay()
            return (
              <button
                key={month}
                className="month-card"
                onClick={() => {
                  props.onMonth(month)
                  props.onMode('month')
                }}
              >
                <h3>
                  {MONTH_NAMES[i]} · {done}/{daysInMonth(props.year, month)}
                </h3>
                <div className="mini-month">
                  {Array.from({ length: pad }, (_, p) => (
                    <div key={`p-${p}`} />
                  ))}
                  {monthKeys.map((dateKey) => (
                    <div key={dateKey} className={`mini-day ${dayStatus(dateKey, props.todayKey, props.map)}`}>
                      {Number(dateKey.slice(8))}
                    </div>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}
