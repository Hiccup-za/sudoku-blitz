import { useMemo, useState } from 'react'
import { dailyBlitzSeed, type BlitzScoreState } from './engine/blitz'
import {
  isPlayableDate,
  loadDailyMap,
  localDateKey,
  upsertDailyRecord,
  type DailyMap,
} from './game/calendar'
import { loadBlitzBest, loadSoundOn, recordBlitzBest, recordCasualBest, saveSoundOn } from './game/blitzStore'
import { browserStore } from './game/storage'
import { allTimeCrowns } from './game/trophies'
import { ClassicMode } from './ClassicMode'
import { DailyCalendar } from './ui/DailyCalendar'
import { BlitzPlay } from './ui/BlitzPlay'
import { HomeScreen } from './ui/HomeScreen'
import { RunSummary } from './ui/RunSummary'
import { AdventureMode } from './ui/AdventureMode'

type View = 'home' | 'blitz' | 'daily' | 'classic' | 'summary' | 'adventure'

export default function App() {
  const store = useMemo(() => browserStore(), [])
  const todayKey = localDateKey()
  const todayYear = Number(todayKey.slice(0, 4))
  const todayMonth = Number(todayKey.slice(5, 7))
  const [view, setView] = useState<View>('home')
  const [sound, setSound] = useState(() => loadSoundOn(store))
  const [best, setBest] = useState(() => loadBlitzBest(store))
  const [dailyMap, setDailyMap] = useState<DailyMap>(() => loadDailyMap(store))
  const [calendarMonth, setCalendarMonth] = useState(todayMonth)
  const [calendarMode, setCalendarMode] = useState<'month' | 'year'>('month')
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const [runSeed, setRunSeed] = useState(() => Date.now() >>> 0)
  const [dailyKey, setDailyKey] = useState(todayKey)
  const [blitzMode, setBlitzMode] = useState<'sprint' | 'daily' | 'casual'>('sprint')
  const [summary, setSummary] = useState<(BlitzScoreState & { newBest: boolean }) | null>(null)

  function startSprint() {
    setBlitzMode('sprint')
    setRunSeed((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)
    setView('blitz')
  }

  function startCasual() {
    setBlitzMode('casual')
    setRunSeed((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)
    setView('blitz')
  }

  function startDaily(dateKey: string) {
    if (!isPlayableDate(dateKey, todayKey)) return
    setDailyKey(dateKey)
    setBlitzMode('daily')
    setRunSeed(dailyBlitzSeed(dateKey))
    setView('blitz')
  }

  function finishRun(state: BlitzScoreState) {
    const result =
      blitzMode === 'casual'
        ? recordCasualBest(store, state.score, state.maxStreak)
        : recordBlitzBest(store, state.score, state.maxStreak)
    if (blitzMode !== 'casual') setBest(result.best)
    setSummary({ ...state, newBest: result.newBest })
    setView('summary')
  }

  return (
    <div className="app-shell">
      <div className={`phone-frame ${view === 'daily' ? 'view-daily' : 'view-play'}`}>
        {view === 'home' && (
          <HomeScreen
            bestScore={best.score}
            crowns={allTimeCrowns(dailyMap)}
            onBlitz={startSprint}
            onCasual={startCasual}
            onAdventure={() => setView('adventure')}
            onDaily={() => setView('daily')}
            onClassic={() => setView('classic')}
          />
        )}

        {view === 'blitz' && (
          <BlitzPlay
            mode={blitzMode}
            dateKey={blitzMode === 'daily' ? dailyKey : undefined}
            seed={runSeed}
            sound={sound}
            onSound={(on) => {
              setSound(on)
              saveSoundOn(store, on)
            }}
            onHome={() => setView('home')}
            onFinish={finishRun}
            onDailyClear={() => {
              const map = upsertDailyRecord(store, {
                dateKey: dailyKey,
                difficulty: 'easy',
                status: 'completed',
                elapsedMs: 0,
                completedAt: Date.now(),
              })
              setDailyMap({ ...map })
            }}
          />
        )}

        {view === 'daily' && (
          <DailyCalendar
            onHome={() => setView('home')}
            year={todayYear}
            month={calendarMonth}
            todayKey={todayKey}
            selectedKey={selectedDay}
            mode={calendarMode}
            map={dailyMap}
            onMode={setCalendarMode}
            onMonth={(month) => {
              setCalendarMonth(month)
              const day = Math.min(Number(selectedDay.slice(8)), new Date(todayYear, month, 0).getDate())
              const next = `${todayYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              setSelectedDay(next > todayKey ? todayKey : next)
            }}
            onSelect={setSelectedDay}
            dayKind="Blitz"
            onPlay={(dateKey) => startDaily(dateKey)}
          />
        )}

        {view === 'classic' && <ClassicMode onHome={() => setView('home')} onDaily={() => setView('daily')} />}

        {view === 'adventure' && (
          <AdventureMode
            store={store}
            sound={sound}
            onSound={(on) => {
              setSound(on)
              saveSoundOn(store, on)
            }}
            onHome={() => setView('home')}
          />
        )}

        {view === 'summary' && summary && (
          <RunSummary
            score={summary.score}
            newBest={summary.newBest}
            cellsCleared={summary.cellsCleared}
            maxStreak={summary.maxStreak}
            blitzHits={summary.blitzHits}
            zonesCleared={summary.zonesCleared}
            timeMs={summary.timeMs}
            casual={blitzMode === 'casual'}
            onAgain={() => (blitzMode === 'daily' ? startDaily(dailyKey) : blitzMode === 'casual' ? startCasual() : startSprint())}
            onHome={() => setView('home')}
          />
        )}
      </div>
    </div>
  )
}
