import { dailyDifficulty } from '../engine/daily'
import { DIFFICULTY_LABEL } from '../engine/types'
import {
  dayStatus,
  daysInMonth,
  isPlayableDate,
  MONTH_NAMES,
  monthDateKeys,
  yearlyCompletionCount,
  yearDateKeys,
  type DailyMap,
} from '../game/calendar'
import { formatTime } from '../game/state'
import { allTimeCrowns, monthTrophyProgress } from '../game/trophies'
import { CrownIcon } from './icons'

const DOW = ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'S']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function TrophyMark({ tone }: { tone: 'bronze' | 'silver' | 'gold' }) {
  return (
    <svg className={`trophy-mark ${tone}`} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7 4h10v2h2.2A2.8 2.8 0 0 1 22 8.8c0 2.4-1.8 4.4-4.1 4.8A6 6 0 0 1 13 16.8V18h3v2H8v-2h3v-1.2a6 6 0 0 1-4.9-3.2A4.8 4.8 0 0 1 2 8.8 2.8 2.8 0 0 1 4.8 6H7V4Zm0 4H4.8a.8.8 0 0 0-.8.8c0 1.3.8 2.4 2 2.8V8Zm10 3.6c1.2-.4 2-1.5 2-2.8a.8.8 0 0 0-.8-.8H17v3.6Z"
      />
    </svg>
  )
}

export function DailyCalendar(props: {
  year: number
  month: number
  todayKey: string
  selectedKey: string
  mode: 'month' | 'year'
  map: DailyMap
  onMode: (mode: 'month' | 'year') => void
  onMonth: (month: number) => void
  onSelect: (dateKey: string) => void
  onPlay: (dateKey: string, redeal: boolean) => void
  dayKind?: string
  onHome?: () => void
}) {
  const firstDow = new Date(props.year, props.month - 1, 1).getDay()
  const keys = monthDateKeys(props.year, props.month)
  const progress = monthTrophyProgress(props.map, props.year, props.month)
  const crowns = allTimeCrowns(props.map)
  const selectedStatus = dayStatus(props.selectedKey, props.todayKey, props.map)
  const selectedPlayable = isPlayableDate(props.selectedKey, props.todayKey)
  const monthOpen = keys[0].slice(0, 7) === props.todayKey.slice(0, 7)
  const selectedDay = Number(props.selectedKey.slice(8))
  const selectedMonth = Number(props.selectedKey.slice(5, 7))
  const selectedRecord = props.map[props.selectedKey]
  const selectedDiff = dailyDifficulty(props.selectedKey)
  const fill = Math.min(100, (progress.completed / progress.days) * 100)
  const yearDone = yearlyCompletionCount(props.map, props.year)
  const yearDays = yearDateKeys(props.year).length
  const yearFill = Math.min(100, (yearDone / yearDays) * 100)

  return (
    <div className={`daily-screen ${props.mode === 'year' ? 'year-mode' : 'month-mode'}`}>
      <header className="daily-top">
        {props.onHome && (
          <button className="daily-home-inline" onClick={props.onHome}>HOME</button>
        )}
        {props.mode === 'month' ? (
          <div className="month-nav">
            <button
              className="month-arrow"
              onClick={() => props.onMonth(Math.max(1, props.month - 1))}
              disabled={props.month === 1}
              aria-label="Previous month"
            >
              ‹
            </button>
            <strong>
              {MONTH_NAMES[props.month - 1]} {props.year}
            </strong>
            <button
              className="month-arrow"
              onClick={() => props.onMonth(Math.min(12, props.month + 1))}
              disabled={props.month === 12}
              aria-label="Next month"
            >
              ›
            </button>
          </div>
        ) : (
          <strong className="year-title">{props.year} Archive</strong>
        )}
        <div className="segmented">
          <button className={props.mode === 'month' ? 'active' : ''} onClick={() => props.onMode('month')}>
            Month
          </button>
          <button className={props.mode === 'year' ? 'active' : ''} onClick={() => props.onMode('year')}>
            Year
          </button>
        </div>
      </header>

      {props.mode === 'month' ? (
        <>
          <div className="month-grid">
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
              const selected = monthOpen && dateKey === props.selectedKey
              const today = dateKey === props.todayKey
              return (
                <button
                  key={dateKey}
                  className={`day-cell ${status} ${selected ? 'selected' : ''} ${today ? 'today' : ''}`}
                  disabled={!playable}
                  onClick={() => props.onSelect(dateKey)}
                  title={`${dateKey} · ${DIFFICULTY_LABEL[dailyDifficulty(dateKey)]}`}
                >
                  {status === 'completed' ? <CrownIcon className="crown-mark" /> : Number(dateKey.slice(8))}
                </button>
              )
            })}
          </div>

          <div className="daily-side">
          <div className="all-time">
            All time <CrownIcon className="crown-mark" /> : {crowns}
          </div>

          <div className="trophy-card">
            <div className="trophy-lead">
              <TrophyMark tone="gold" />
              <span>
                <CrownIcon className="crown-mark" /> {progress.completed}/{progress.days}
              </span>
            </div>
            <div className="trophy-track-wrap">
              <div className="trophy-track">
                <div className="trophy-fill" style={{ width: `${fill}%` }} />
              </div>
              <div className="trophy-marks">
                <span className={progress.bronze ? 'earned' : ''}>
                  <TrophyMark tone="bronze" />
                  10
                </span>
                <span className={progress.silver ? 'earned' : ''}>
                  <TrophyMark tone="silver" />
                  20
                </span>
                <span className={progress.gold ? 'earned' : ''}>
                  <TrophyMark tone="gold" />
                  {progress.days}
                </span>
              </div>
            </div>
          </div>

          <div className="day-card">
            <div className="day-card-crown">
              <CrownIcon className="crown-mark" />
              <small>
                {!monthOpen
                  ? 'CLOSED'
                  : selectedStatus === 'completed'
                    ? 'SOLVED'
                    : (props.dayKind ?? DIFFICULTY_LABEL[selectedDiff])}
              </small>
            </div>
            <div className="day-card-body">
              <strong>
                {monthOpen ? `${SHORT_MONTHS[selectedMonth - 1]} ${selectedDay}` : MONTH_NAMES[props.month - 1]}
              </strong>
              {monthOpen && selectedStatus === 'completed' && selectedRecord?.elapsedMs ? (
                <span className="day-time">{formatTime(selectedRecord.elapsedMs)}</span>
              ) : null}
              {monthOpen ? (
                <button
                  className="cta-btn"
                  disabled={!selectedPlayable}
                  onClick={() => props.onPlay(props.selectedKey, selectedStatus === 'completed')}
                >
                  {selectedStatus === 'completed' ? 'PLAY AGAIN' : selectedStatus === 'in-progress' ? 'CONTINUE' : 'PLAY'}
                </button>
              ) : (
                <span className="day-note">
                  {props.month > Number(props.todayKey.slice(5, 7)) ? 'Not open yet.' : 'Boards close when the month ends.'}
                </span>
              )}
            </div>
          </div>
          </div>
        </>
      ) : (
        <>
          <div className="year-summary">
            <strong>
              {yearDone} / {yearDays} crowns · {props.year}
            </strong>
            <div className="year-track">
              <span style={{ width: `${yearFill}%` }} />
            </div>
          </div>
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
                    {SHORT_MONTHS[i]} · {done}/{daysInMonth(props.year, month)}
                  </h3>
                  <div className="mini-month">
                    {Array.from({ length: pad }, (_, p) => (
                      <div key={`p-${p}`} />
                    ))}
                    {monthKeys.map((dateKey) => {
                      const status = dayStatus(dateKey, props.todayKey, props.map)
                      return (
                        <div key={dateKey} className={`mini-day ${status}`}>
                          {status === 'completed' ? <CrownIcon className="crown-mark" /> : Number(dateKey.slice(8))}
                        </div>
                      )
                    })}
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
