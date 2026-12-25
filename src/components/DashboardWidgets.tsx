import { memo } from 'react'
import { ArrowDown, ArrowUp, BookOpenCheck, Calendar, Check, Droplets, Flame, GraduationCap, Lock, Mic, Music2, Pause, Play, RotateCcw, SkipForward, SlidersHorizontal, Sparkles, Timer, TrendingUp, Wallet } from 'lucide-react'
import { Button, Glass, Modal, Switch } from 'glisse'
import { formatClock, timerStore, useTimerMeta, useTimerRemaining } from '../store/timerStore'
import { audioStore, useAudioState } from '../store/audioStore'
import { hapticTap } from '../utils/haptics'
import type { DashboardWidgetId, Exam, Habit, Task, TimetableLesson } from '../types'

export const DEFAULT_HOME_WIDGETS: DashboardWidgetId[] = [
  'optimus_bar',
  'focus_mini',
  'next_lesson',
  'calendar_mini',
  'market_mini',
  'budget_mini',
  'water_mini',
  'quick_tasks',
  'music_mini',
]

export const WIDGET_META: Record<DashboardWidgetId, { title: string; desc: string; wide?: boolean }> = {
  optimus_bar: { title: 'Optimus Schnellzugriff', desc: 'Mit einem Tipp sprechen oder schreiben', wide: true },
  focus_mini: { title: 'Fokus-Timer & Sperre', desc: 'Live-Countdown, Start/Pause & Bildschirmsperre' },
  next_lesson: { title: 'Nächste Stunde', desc: 'Aktuelle oder nächste Stunde aus dem Plan' },
  next_event: { title: 'Nächster Termin', desc: 'Zeigt deinen nächsten Kalender-Eintrag' },
  calendar_mini: { title: 'Kalender-Widget', desc: 'Die nächsten 3 Termine, Prüfungen & Hausaufgaben', wide: true },
  market_mini: { title: 'Marktkurs-Widget', desc: 'Depotwert, Tagesänderung & Top-Ticker auf einen Blick', wide: true },
  quick_tasks: { title: 'Top-Aufgaben', desc: 'Direkt auf dem Startbildschirm abhaken', wide: true },
  grades_avg: { title: 'Notenschnitt', desc: 'Aktueller Ø Schnitt & offene Hausaufgaben' },
  music_mini: { title: 'Musik-Widget', desc: 'Aktueller Song mit Play, Pause & Skip', wide: true },
  budget_mini: { title: 'Monatsbudget', desc: 'Verbleibendes Limit oder aktuelle Monatsbilanz' },
  water_mini: { title: 'Wasser-Tracker', desc: 'Tagesziel mit schnellem +250-ml-Tipp' },
  habits_mini: { title: 'Habits & Streaks', desc: 'Tages-Gewohnheiten direkt abhaken & Streaks sehen', wide: true },
  exams_mini: { title: 'Prüfungs-Countdown', desc: 'Nächste Prüfung mit Tage-Countdown & Fortschritt', wide: true },
}

export const ALL_WIDGET_IDS: DashboardWidgetId[] = [
  'optimus_bar',
  'focus_mini',
  'next_lesson',
  'next_event',
  'calendar_mini',
  'exams_mini',
  'habits_mini',
  'market_mini',
  'grades_avg',
  'budget_mini',
  'water_mini',
  'quick_tasks',
  'music_mini',
]

function FocusMiniWidget({
  onOpenFocus,
  onLockFocus,
}: {
  onOpenFocus: () => void
  onLockFocus: () => void
}) {
  const meta = useTimerMeta()
  const remaining = useTimerRemaining()
  return (
    <Glass className="dw-card">
      <div className="dw-head">
        <span className="dw-label"><Timer size={14} /> Fokus</span>
        <button
          type="button"
          className="dw-icon-btn"
          aria-label="Fokus-Sperre starten"
          onClick={() => {
            hapticTap()
            if (!timerStore.getState().running) timerStore.toggle()
            onLockFocus()
          }}
        >
          <Lock size={14} />
        </button>
      </div>
      <button type="button" className="dw-main-btn" onClick={onOpenFocus}>
        <strong className="dw-big">{formatClock(remaining)}</strong>
        <span className="dw-sub">{meta.running ? 'Läuft · tippen für Details' : 'Bereit zum Fokus'}</span>
      </button>
      <div className="dw-row">
        <button
          type="button"
          className="dw-chip"
          onClick={() => {
            hapticTap()
            timerStore.toggle()
          }}
        >
          {meta.running ? <Pause size={13} /> : <Play size={13} />}
          {meta.running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          className="dw-chip is-accent"
          onClick={() => {
            hapticTap()
            if (!timerStore.getState().running) timerStore.toggle()
            onLockFocus()
          }}
        >
          <Lock size={13} /> Sperren
        </button>
      </div>
      {!meta.running && (
        <div className="dw-preset-row" aria-label="Fokus-Dauer schnell wählen">
          {[15, 25, 45, 60].map((mins) => (
            <button
              key={mins}
              type="button"
              className={`dw-preset-btn${meta.focusMinutes === mins ? ' is-active' : ''}`}
              onClick={() => {
                hapticTap()
                timerStore.setPreset(mins, mins >= 45 ? 10 : 5)
              }}
            >
              {mins}m
            </button>
          ))}
        </div>
      )}
    </Glass>
  )
}

function MusicMiniWidget({ onOpenMusic }: { onOpenMusic: () => void }) {
  const audio = useAudioState()
  return (
    <Glass className="dw-card is-wide">
      <div className="dw-head">
        <span className="dw-label"><Music2 size={14} /> Musik</span>
        <button type="button" className="dw-link" onClick={onOpenMusic}>Öffnen</button>
      </div>
      <div className="dw-music-row">
        <div className="dw-music-meta" onClick={onOpenMusic}>
          <strong>{audio.currentTrack ? audio.currentTrack.title : 'Kein Titel aktiv'}</strong>
          <span>{audio.currentTrack?.artist || audio.currentTrack?.folder || 'Tippe, um MP3s auszuwählen'}</span>
        </div>
        <div className="dw-music-ctrls">
          <button
            type="button"
            className="dw-icon-btn is-accent"
            aria-label={audio.trackPlaying ? 'Pause' : 'Abspielen'}
            onClick={() => {
              hapticTap()
              audioStore.toggleTrackPlay()
            }}
          >
            {audio.trackPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            type="button"
            className="dw-icon-btn"
            aria-label="Nächster Song"
            onClick={() => {
              hapticTap()
              audioStore.nextTrack()
            }}
          >
            <SkipForward size={15} />
          </button>
        </div>
      </div>
    </Glass>
  )
}

export interface DashboardWidgetsProps {
  activeWidgets: DashboardWidgetId[]
  wakeWordOn: boolean
  liveLesson: { current: TimetableLesson | null; next: TimetableLesson | null } | null
  nextEvent: { title: string; dateLabel: string; time?: string } | null
  openTasks: Task[]
  calendarItems: { title: string; dateLabel: string; time?: string }[]
  marketSummary: {
    value: number
    day: number
    dayPct: number
    pl: number
    plPct: number
    tickers: { symbol: string; price: number; pct: number }[]
  }
  overallAvg: number | null
  openHwCount: number
  budgetLeft: number
  budgetHasLimit: boolean
  currency: 'EUR' | 'USD'
  waterMl: number
  waterGoalMl: number
  habits: Habit[]
  todayYmd: string
  nextExam: Exam | null
  onVoice: () => void
  onOpenOptimus: () => void
  onOpenFocus: () => void
  onLockFocus: () => void
  onOpenTimetable: () => void
  onOpenCalendar: () => void
  onOpenMarkets: () => void
  onOpenGrades: () => void
  onOpenExams: () => void
  onOpenMusic: () => void
  onOpenBudget: () => void
  onAddWater: (ml: number) => void
  onResetWater: () => void
  onToggleTask: (id: string) => void
  onToggleHabit: (id: string) => void
  onManage: () => void
  glassKey?: string
}

export const DashboardWidgets = memo(function DashboardWidgets({
  activeWidgets,
  wakeWordOn,
  liveLesson,
  nextEvent,
  openTasks,
  calendarItems,
  marketSummary,
  overallAvg,
  openHwCount,
  budgetLeft,
  budgetHasLimit,
  currency,
  waterMl,
  waterGoalMl,
  habits,
  todayYmd,
  nextExam,
  onVoice,
  onOpenOptimus,
  onOpenFocus,
  onLockFocus,
  onOpenTimetable,
  onOpenCalendar,
  onOpenMarkets,
  onOpenGrades,
  onOpenExams,
  onOpenMusic,
  onOpenBudget,
  onAddWater,
  onResetWater,
  onToggleTask,
  onToggleHabit,
  onManage,
  glassKey,
}: DashboardWidgetsProps) {
  void glassKey
  if (!activeWidgets.length) {
    return (
      <div className="dw-empty-bar">
        <span>Keine Widgets aktiv.</span>
        <Button size="sm" icon={<SlidersHorizontal size={14} />} onClick={onManage}>
          Widgets einblenden
        </Button>
      </div>
    )
  }

  return (
    <div className="dw-wrap">
      <div className="dw-toolbar">
        <span className="eyebrow">Widgets</span>
        <button type="button" className="dw-link" onClick={onManage}>
          <SlidersHorizontal size={13} /> Anpassen
        </button>
      </div>
      <div className="dw-grid">
        {activeWidgets.map((id) => {
          if (id === 'optimus_bar') {
            return (
              <Glass key={id} className="dw-card is-wide dw-optimus">
                <div className="dw-optimus-row">
                  <button type="button" className="dw-optimus-main" onClick={onOpenOptimus}>
                    <strong>Optimus</strong>
                    <span>{wakeWordOn ? 'Hört auf „Hey Optimus“…' : 'Tippen zum Fragen oder Befehle geben'}</span>
                  </button>
                  <button type="button" className="dw-mic-pill" onClick={onVoice} aria-label="Mit Optimus sprechen">
                    <Mic size={18} />
                  </button>
                </div>
              </Glass>
            )
          }

          if (id === 'focus_mini') {
            return <FocusMiniWidget key={id} onOpenFocus={onOpenFocus} onLockFocus={onLockFocus} />
          }

          if (id === 'next_lesson') {
            const l = liveLesson?.current ?? liveLesson?.next ?? null
            return (
              <Glass key={id} className="dw-card">
                <div className="dw-head">
                  <span className="dw-label"><GraduationCap size={14} /> Stunde</span>
                </div>
                <button type="button" className="dw-main-btn" onClick={onOpenTimetable}>
                  <strong className="dw-med">{l ? l.subject : 'Frei'}</strong>
                  <span className="dw-sub">
                    {l
                      ? `${liveLesson?.current ? 'Jetzt' : l.startTime}${l.room ? ` · ${l.room}` : ''}`
                      : 'Keine Stunde mehr heute'}
                  </span>
                </button>
              </Glass>
            )
          }

          if (id === 'next_event') {
            return (
              <Glass key={id} className="dw-card">
                <div className="dw-head">
                  <span className="dw-label"><Calendar size={14} /> Termin</span>
                </div>
                <button type="button" className="dw-main-btn" onClick={onOpenCalendar}>
                  <strong className="dw-med">{nextEvent ? nextEvent.title : 'Nichts geplant'}</strong>
                  <span className="dw-sub">
                    {nextEvent
                      ? `${nextEvent.dateLabel}${nextEvent.time ? ` · ${nextEvent.time}` : ''}`
                      : 'Kalender ist frei'}
                  </span>
                </button>
              </Glass>
            )
          }

          if (id === 'grades_avg') {
            return (
              <Glass key={id} className="dw-card">
                <div className="dw-head">
                  <span className="dw-label"><GraduationCap size={14} /> Schnitt</span>
                </div>
                <button type="button" className="dw-main-btn" onClick={onOpenGrades}>
                  <strong className="dw-big">{overallAvg !== null ? `Ø ${overallAvg.toFixed(2).replace('.', ',')}` : '–'}</strong>
                  <span className="dw-sub">{openHwCount} offene Hausaufgaben</span>
                </button>
              </Glass>
            )
          }

          if (id === 'quick_tasks') {
            const top = openTasks.slice(0, 3)
            return (
              <Glass key={id} className="dw-card is-wide">
                <div className="dw-head">
                  <span className="dw-label">Offene Aufgaben ({openTasks.length})</span>
                </div>
                {top.length === 0 ? (
                  <p className="dw-sub">Alles erledigt!</p>
                ) : (
                  <ul className="dw-task-list">
                    {top.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          className="dw-check"
                          aria-label={`${t.title} erledigen`}
                          onClick={() => {
                            hapticTap()
                            onToggleTask(t.id)
                          }}
                        />
                        <span>{t.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Glass>
            )
          }

          if (id === 'music_mini') {
            return <MusicMiniWidget key={id} onOpenMusic={onOpenMusic} />
          }

          if (id === 'budget_mini') {
            const fmtBudget = new Intl.NumberFormat('de-AT', {
              style: 'currency',
              currency,
              maximumFractionDigits: Math.abs(budgetLeft) >= 100 ? 0 : 2,
            }).format(budgetLeft)
            return (
              <Glass key={id} className="dw-card">
                <div className="dw-head">
                  <span className="dw-label"><Wallet size={14} /> Budget</span>
                </div>
                <button type="button" className="dw-main-btn" onClick={onOpenBudget}>
                  <strong className={`dw-med ${budgetLeft >= 0 ? 'up' : 'down'}`}>{fmtBudget}</strong>
                  <span className="dw-sub">{budgetHasLimit ? 'Limit übrig diesen Monat' : 'Bilanz diesen Monat'}</span>
                </button>
              </Glass>
            )
          }

          if (id === 'water_mini') {
            const pct = waterGoalMl > 0 ? Math.min(100, Math.round((waterMl / waterGoalMl) * 100)) : 0
            return (
              <Glass key={id} className="dw-card">
                <div className="dw-head">
                  <span className="dw-label"><Droplets size={14} /> Wasser</span>
                  {waterMl > 0 && (
                    <button
                      type="button"
                      className="dw-icon-btn"
                      aria-label="Wasser zurücksetzen"
                      onClick={() => {
                        hapticTap()
                        onResetWater()
                      }}
                    >
                      <RotateCcw size={12} />
                    </button>
                  )}
                </div>
                <strong className="dw-med">{waterMl} / {waterGoalMl} ml</strong>
                <div className="dw-water-bar" aria-hidden="true">
                  <div className="dw-water-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="dw-row">
                  <button
                    type="button"
                    className="dw-chip is-accent"
                    onClick={() => {
                      hapticTap()
                      onAddWater(250)
                    }}
                  >
                    +250 ml
                  </button>
                </div>
              </Glass>
            )
          }

          if (id === 'calendar_mini') {
            return (
              <Glass key={id} className="dw-card is-wide">
                <div className="dw-head">
                  <span className="dw-label"><Calendar size={14} /> Kalender</span>
                  <button type="button" className="dw-link" onClick={onOpenCalendar}>Öffnen</button>
                </div>
                <div className="dw-cal-mini">
                  {calendarItems.length === 0 ? (
                    <span className="dw-sub">Keine anstehenden Termine in den nächsten 7 Tagen.</span>
                  ) : (
                    <ul className="dw-cal-list">
                      {calendarItems.slice(0, 3).map((ev, idx) => (
                        <li key={`${ev.title}-${idx}`} className="dw-cal-row" onClick={onOpenCalendar}>
                          <strong>{ev.title}</strong>
                          <span>{ev.dateLabel}{ev.time ? ` · ${ev.time}` : ''}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Glass>
            )
          }

          if (id === 'market_mini') {
            const fmtM = (n: number) =>
              new Intl.NumberFormat('de-AT', { style: 'currency', currency, maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2 }).format(n)
            return (
              <Glass key={id} className="dw-card is-wide">
                <div className="dw-head">
                  <span className="dw-label"><TrendingUp size={14} /> Marktkurs</span>
                  <button type="button" className="dw-link" onClick={onOpenMarkets}>Märkte</button>
                </div>
                <div className="dw-market-grid" onClick={onOpenMarkets}>
                  <div className="dw-market-stat">
                    <span>Depotwert</span>
                    <strong>{fmtM(marketSummary.value)}</strong>
                  </div>
                  <div className="dw-market-stat">
                    <span>Heute</span>
                    <strong className={marketSummary.day >= 0 ? 'up' : 'down'}>
                      {marketSummary.day >= 0 ? '+' : ''}{marketSummary.dayPct.toFixed(2).replace('.', ',')} %
                    </strong>
                  </div>
                </div>
                {marketSummary.tickers.length > 0 ? (
                  <div className="dw-market-tickers">
                    {marketSummary.tickers.slice(0, 4).map((t) => (
                      <span key={t.symbol} className={`dw-ticker-chip ${t.pct >= 0 ? 'up' : 'down'}`}>
                        {t.symbol} {t.pct >= 0 ? '+' : ''}{t.pct.toFixed(1)}%
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="dw-sub">Tippe, um Positionen oder Watchlist anzulegen.</span>
                )}
              </Glass>
            )
          }

          if (id === 'habits_mini') {
            const doneCount = habits.filter((h) => h.lastDoneDate === todayYmd).length
            return (
              <Glass key={id} className="dw-card is-wide">
                <div className="dw-head">
                  <span className="dw-label"><Flame size={14} /> Habits heute</span>
                  <span className="dw-sub">{habits.length ? `${doneCount}/${habits.length} erledigt` : 'Keine angelegt'}</span>
                </div>
                {habits.length === 0 ? (
                  <span className="dw-sub">Lege unter „Habits &amp; Streaks“ dein erstes Tages-Habit an.</span>
                ) : (
                  <div className="dw-habit-list">
                    {habits.slice(0, 4).map((h) => {
                      const doneToday = h.lastDoneDate === todayYmd
                      return (
                        <button
                          key={h.id}
                          type="button"
                          className={`dw-habit-pill${doneToday ? ' is-done' : ''}`}
                          onClick={() => {
                            hapticTap()
                            onToggleHabit(h.id)
                          }}
                        >
                          <span className="dw-habit-check">{doneToday && <Check size={11} />}</span>
                          <span className="dw-habit-title">{h.title}</span>
                          {h.streak > 0 && <span className="dw-habit-streak">🔥 {h.streak}</span>}
                        </button>
                      )
                    })}
                  </div>
                )}
              </Glass>
            )
          }

          if (id === 'exams_mini') {
            const daysDiff = nextExam
              ? Math.round((new Date(`${nextExam.date}T00:00:00`).getTime() - new Date(`${todayYmd}T00:00:00`).getTime()) / 86400000)
              : null
            const countdownLabel =
              daysDiff === null
                ? ''
                : daysDiff < 0
                  ? 'Vorbei'
                  : daysDiff === 0
                    ? 'Heute'
                    : daysDiff === 1
                      ? 'Morgen'
                      : `in ${daysDiff} Tagen`
            const progress = nextExam?.progress ?? 0
            return (
              <Glass key={id} className="dw-card is-wide">
                <div className="dw-head">
                  <span className="dw-label"><BookOpenCheck size={14} /> Prüfungs-Countdown</span>
                  <button type="button" className="dw-link" onClick={onOpenExams}>Prüfungen</button>
                </div>
                {nextExam ? (
                  <button type="button" className="dw-main-btn" onClick={onOpenExams}>
                    <div className="dw-exam-top">
                      <strong className="dw-med">{nextExam.title}</strong>
                      <span className={`due-chip ${daysDiff !== null && daysDiff <= 2 ? 'late' : 'today'}`}>{countdownLabel}</span>
                    </div>
                    <span className="dw-sub">
                      {nextExam.subject}{nextExam.topic ? ` · ${nextExam.topic}` : ''} · {progress}% vorbereitet
                    </span>
                    <div className="dw-water-bar" style={{ marginTop: 6 }} aria-hidden="true">
                      <div className="dw-water-fill" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
                    </div>
                  </button>
                ) : (
                  <button type="button" className="dw-main-btn" onClick={onOpenExams}>
                    <span className="dw-sub">Keine Prüfung eingetragen — tippen zum Hinzufügen.</span>
                  </button>
                )}
              </Glass>
            )
          }

          return null
        })}
      </div>
    </div>
  )
})

export function WidgetManagerModal({
  open,
  onOpenChange,
  activeWidgets,
  onChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeWidgets: DashboardWidgetId[]
  onChange: (next: DashboardWidgetId[]) => void
}) {
  const toggle = (id: DashboardWidgetId) => {
    hapticTap()
    if (activeWidgets.includes(id)) {
      onChange(activeWidgets.filter((x) => x !== id))
    } else {
      onChange([...activeWidgets, id])
    }
  }

  const move = (id: DashboardWidgetId, dir: -1 | 1) => {
    hapticTap()
    const idx = activeWidgets.indexOf(id)
    const nextIdx = idx + dir
    if (idx < 0 || nextIdx < 0 || nextIdx >= activeWidgets.length) return
    const copy = [...activeWidgets]
    const [item] = copy.splice(idx, 1)
    copy.splice(nextIdx, 0, item)
    onChange(copy)
  }

  const ordered = [
    ...activeWidgets,
    ...ALL_WIDGET_IDS.filter((id) => !activeWidgets.includes(id)),
  ]

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Home-Widgets anpassen"
      footer={
        <>
          <Button onClick={() => onChange(DEFAULT_HOME_WIDGETS)}>Standard</Button>
          <Button variant="filled" onClick={() => onOpenChange(false)}>Fertig</Button>
        </>
      }
    >
      <div className="dw-manager-list">
        {ordered.map((id) => {
          const isOn = activeWidgets.includes(id)
          const idx = activeWidgets.indexOf(id)
          return (
            <div key={id} className="studio-item">
              <div className="studio-item-meta">
                <strong>{WIDGET_META[id].title}</strong>
                <span>{WIDGET_META[id].desc}</span>
              </div>
              <div className="dw-manager-actions">
                {isOn && (
                  <>
                    <button
                      type="button"
                      className="dw-icon-btn"
                      disabled={idx === 0}
                      aria-label="Nach oben"
                      onClick={() => move(id, -1)}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="dw-icon-btn"
                      disabled={idx === activeWidgets.length - 1}
                      aria-label="Nach unten"
                      onClick={() => move(id, 1)}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </>
                )}
                <Switch checked={isOn} aria-label={WIDGET_META[id].title} onCheckedChange={() => toggle(id)} />
              </div>
            </div>
          )
        })}
        <div className="dw-android-box">
          <strong><Sparkles size={13} style={{ verticalAlign: -2 }} /> Samsung One UI Startbildschirm-Widgets</strong>
          <span>Halte deinen Startbildschirm lange gedrückt → <strong>Widgets</strong> → <strong>Dashboard AI</strong>. Standardmäßig im schwebenden Stil ohne große Hintergrund-Card (umschaltbar unter Einstellungen):</span>
          <div className="dw-android-chips">
            <span className="dw-android-chip">Optimus</span>
            <span className="dw-android-chip">Musik-Player</span>
            <span className="dw-android-chip">Kalender</span>
            <span className="dw-android-chip">Marktkurs</span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
