import { memo, useMemo, useState, type FormEvent } from 'react'
import { Button, Checkbox, Glass, Input, SegmentedControl, Select } from 'glisse'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react'
import type { CalendarCategory, CalendarEvent, Exam } from '../types'
import { addDaysYmd, todayStr } from '../utils/storage'

export interface CalendarTaskItem {
  id: string
  title: string
  done: boolean
  due?: string
}

export interface CalendarHomeworkItem {
  id: string
  subject: string
  title: string
  due?: string
  done: boolean
}

interface CalendarTabProps {
  events: CalendarEvent[]
  tasks: CalendarTaskItem[]
  homework: CalendarHomeworkItem[]
  exams: Exam[]
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'createdAt'>) => void
  onRemoveEvent: (id: string) => void
  onToggleTask: (id: string) => void
  onToggleHomework: (id: string) => void
  onOpenExamPlan: (exam: Exam) => void
  onStartFocus: () => void
}

type CalView = 'month' | 'week'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

const CATEGORY_ITEMS: { value: CalendarCategory; label: string }[] = [
  { value: 'school', label: 'Schule' },
  { value: 'private', label: 'Privat' },
  { value: 'focus', label: 'Lernen & Fokus' },
  { value: 'finance', label: 'Finanzen' },
]

const CATEGORY_LABEL: Record<CalendarCategory, string> = {
  school: 'Schule',
  private: 'Privat',
  focus: 'Fokus',
  finance: 'Finanzen',
}

function toYmd(year: number, monthIdx: number, day: number): string {
  const dt = new Date(year, monthIdx, day)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function formatDayHeading(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  if (!y || !m || !d) return ymd
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('de-AT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function formatShortDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  if (!y || !m || !d) return ymd
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('de-AT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

const CalendarTab = memo(function CalendarTab({
  events,
  tasks,
  homework,
  exams,
  onAddEvent,
  onRemoveEvent,
  onToggleTask,
  onToggleHomework,
  onOpenExamPlan,
  onStartFocus,
}: CalendarTabProps) {
  const today = todayStr()
  const now = new Date()
  const [view, setView] = useState<CalView>('month')
  const [cursorYear, setCursorYear] = useState(now.getFullYear())
  const [cursorMonth, setCursorMonth] = useState(now.getMonth())
  const [selectedDay, setSelectedDay] = useState(today)

  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [category, setCategory] = useState<CalendarCategory>('school')
  const [notes, setNotes] = useState('')

  const monthLabel = useMemo(() => {
    const dt = new Date(cursorYear, cursorMonth, 1)
    return dt.toLocaleDateString('de-AT', { month: 'long', year: 'numeric' })
  }, [cursorYear, cursorMonth])

  // Build index of entries by YYYY-MM-DD for O(1) cell lookup
  const byDay = useMemo(() => {
    const map = new Map<
      string,
      {
        events: CalendarEvent[]
        exams: Exam[]
        homework: CalendarHomeworkItem[]
        tasks: CalendarTaskItem[]
      }
    >()
    const ensure = (d: string) => {
      let bucket = map.get(d)
      if (!bucket) {
        bucket = { events: [], exams: [], homework: [], tasks: [] }
        map.set(d, bucket)
      }
      return bucket
    }
    events.forEach((ev) => {
      if (ev.date) ensure(ev.date).events.push(ev)
    })
    exams.forEach((ex) => {
      if (ex.date) ensure(ex.date).exams.push(ex)
    })
    homework.forEach((hw) => {
      if (hw.due) ensure(hw.due).homework.push(hw)
    })
    tasks.forEach((t) => {
      if (t.due) ensure(t.due).tasks.push(t)
    })
    // Sort events by startTime
    map.forEach((bucket) => {
      bucket.events.sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'))
    })
    return map
  }, [events, exams, homework, tasks])

  const monthCells = useMemo(() => {
    const first = new Date(cursorYear, cursorMonth, 1)
    const offset = (first.getDay() + 6) % 7 // Monday = 0
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate()
    const total = Math.ceil((offset + daysInMonth) / 7) * 7
    const cells: { ymd: string; dayNum: number; inMonth: boolean }[] = []
    for (let i = 0; i < total; i++) {
      const dayDelta = i - offset + 1
      const dt = new Date(cursorYear, cursorMonth, dayDelta)
      cells.push({
        ymd: toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate()),
        dayNum: dt.getDate(),
        inMonth: dt.getMonth() === cursorMonth,
      })
    }
    return cells
  }, [cursorYear, cursorMonth])

  const weekDays = useMemo(() => {
    const list: string[] = []
    for (let i = 0; i < 7; i++) {
      list.push(addDaysYmd(selectedDay, i))
    }
    return list
  }, [selectedDay])

  const selectedBucket = byDay.get(selectedDay) ?? { events: [], exams: [], homework: [], tasks: [] }
  const selectedTotal =
    selectedBucket.events.length +
    selectedBucket.exams.length +
    selectedBucket.homework.length +
    selectedBucket.tasks.length

  const goMonth = (delta: number) => {
    const dt = new Date(cursorYear, cursorMonth + delta, 1)
    setCursorYear(dt.getFullYear())
    setCursorMonth(dt.getMonth())
  }

  const jumpToday = () => {
    const d = new Date()
    setCursorYear(d.getFullYear())
    setCursorMonth(d.getMonth())
    setSelectedDay(todayStr())
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const clean = title.trim()
    if (!clean) return
    onAddEvent({
      title: clean,
      date: selectedDay,
      ...(startTime ? { startTime } : {}),
      ...(endTime ? { endTime } : {}),
      category,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    })
    setTitle('')
    setStartTime('')
    setEndTime('')
    setNotes('')
    setFormOpen(false)
  }

  return (
    <div className="bento" data-hi="library:calendar" data-hi-label="Kalender">
      <Glass className="bento-card span-2">
        <div className="cal-header">
          <div className="cal-nav">
            <Button
              size="sm"
              icon={<ChevronLeft size={15} />}
              aria-label={view === 'month' ? 'Vorheriger Monat' : '7 Tage zurück'}
              onClick={() => (view === 'month' ? goMonth(-1) : setSelectedDay(addDaysYmd(selectedDay, -7)))}
            />
            <strong>
              {view === 'month' ? monthLabel : `${formatShortDate(weekDays[0])} – ${formatShortDate(weekDays[6])}`}
            </strong>
            <Button
              size="sm"
              icon={<ChevronRight size={15} />}
              aria-label={view === 'month' ? 'Nächster Monat' : '7 Tage vor'}
              onClick={() => (view === 'month' ? goMonth(1) : setSelectedDay(addDaysYmd(selectedDay, 7)))}
            />
          </div>

          <div className="bento-head-actions">
            <Button size="sm" onClick={jumpToday}>Heute</Button>
            <SegmentedControl
              items={[
                { value: 'month', label: 'Monat' },
                { value: 'week', label: 'Woche' },
              ]}
              value={view}
              onValueChange={(v) => setView(v as CalView)}
            />
          </div>
        </div>

        <div className="cal-legend">
          <span><i className="cal-dot event" /> Termin</span>
          <span><i className="cal-dot exam" /> Prüfung</span>
          <span><i className="cal-dot hw" /> Hausaufgabe</span>
          <span><i className="cal-dot task" /> Aufgabe</span>
        </div>

        {view === 'month' ? (
          <div className="cal-grid" role="grid" aria-label={`Kalender ${monthLabel}`}>
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="cal-weekday">{wd}</div>
            ))}
            {monthCells.map((cell) => {
              const bucket = byDay.get(cell.ymd)
              const isToday = cell.ymd === today
              const isSel = cell.ymd === selectedDay
              const hasEvent = Boolean(bucket?.events.length)
              const hasExam = Boolean(bucket?.exams.length)
              const hasHw = Boolean(bucket?.homework.length)
              const hasTask = Boolean(bucket?.tasks.length)
              const count =
                (bucket?.events.length ?? 0) +
                (bucket?.exams.length ?? 0) +
                (bucket?.homework.length ?? 0) +
                (bucket?.tasks.length ?? 0)
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  className={`cal-cell${cell.inMonth ? '' : ' is-out'}${isToday ? ' is-today' : ''}${isSel ? ' is-selected' : ''}`}
                  aria-label={`${formatDayHeading(cell.ymd)}${count ? `, ${count} Einträge` : ''}`}
                  aria-pressed={isSel}
                  onClick={() => setSelectedDay(cell.ymd)}
                >
                  <span className="cal-num">{cell.dayNum}</span>
                  {(hasEvent || hasExam || hasHw || hasTask) && (
                    <span className="cal-dots" aria-hidden="true">
                      {hasEvent && <i className="cal-dot event" />}
                      {hasExam && <i className="cal-dot exam" />}
                      {hasHw && <i className="cal-dot hw" />}
                      {hasTask && <i className="cal-dot task" />}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ) : (
          <ul className="week-list">
            {weekDays.map((ymd) => {
              const bucket = byDay.get(ymd)
              const isToday = ymd === today
              const isSel = ymd === selectedDay
              const total =
                (bucket?.events.length ?? 0) +
                (bucket?.exams.length ?? 0) +
                (bucket?.homework.length ?? 0) +
                (bucket?.tasks.length ?? 0)
              return (
                <li
                  key={ymd}
                  className={`week-row${isToday ? ' is-today' : ''}${isSel ? ' is-selected' : ''}`}
                  onClick={() => setSelectedDay(ymd)}
                >
                  <div className="week-row-head">
                    <strong>
                      {formatShortDate(ymd)}
                      {isToday && <span className="due-chip soon" style={{ marginLeft: 8 }}>Heute</span>}
                    </strong>
                    <span className="hint nomargin">{total === 0 ? 'Frei' : `${total} Einträge`}</span>
                  </div>
                  {total > 0 && (
                    <div className="week-tags">
                      {bucket?.events.map((ev) => (
                        <span key={ev.id} className="cal-pill event">
                          {ev.startTime ? `${ev.startTime} ` : ''}{ev.title}
                        </span>
                      ))}
                      {bucket?.exams.map((ex) => (
                        <span key={ex.id} className="cal-pill exam">Prüfung: {ex.title}</span>
                      ))}
                      {bucket?.homework.map((hw) => (
                        <span key={hw.id} className={`cal-pill hw${hw.done ? ' is-done' : ''}`}>
                          HA: {hw.title}
                        </span>
                      ))}
                      {bucket?.tasks.map((t) => (
                        <span key={t.id} className={`cal-pill task${t.done ? ' is-done' : ''}`}>
                          {t.title}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Glass>

      {/* Tages-Agenda & Neuer Termin */}
      <Glass className="bento-card span-2">
        <div className="bento-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarDays size={16} color="var(--accent)" />
            <span className="eyebrow">
              {selectedDay === today ? `Heute · ${formatDayHeading(selectedDay)}` : formatDayHeading(selectedDay)}
            </span>
          </div>
          <div className="bento-head-actions">
            <Button size="sm" icon={<Timer size={14} />} onClick={onStartFocus}>
              Fokus starten
            </Button>
            <Button
              size="sm"
              variant={formOpen ? 'glass' : 'filled'}
              icon={<Plus size={14} />}
              onClick={() => setFormOpen((o) => !o)}
            >
              {formOpen ? 'Schließen' : 'Neuer Termin'}
            </Button>
          </div>
        </div>

        {formOpen && (
          <form className="cal-form" onSubmit={handleSubmit}>
            <Input
              placeholder="Titel (z. B. Lerngruppe Mathe, Zahnarzt, Training)…"
              value={title}
              onValueChange={setTitle}
            />
            <div className="cal-form-row">
              <Input
                type="time"
                size="sm"
                aria-label="Startzeit"
                value={startTime}
                onValueChange={setStartTime}
              />
              <Input
                type="time"
                size="sm"
                aria-label="Endzeit"
                value={endTime}
                onValueChange={setEndTime}
              />
              <Select
                size="sm"
                aria-label="Kategorie"
                items={CATEGORY_ITEMS}
                value={category}
                onValueChange={(v) => setCategory(v as CalendarCategory)}
              />
            </div>
            <Input
              placeholder="Notiz / Ort (optional)"
              value={notes}
              onValueChange={setNotes}
            />
            <div className="bento-head-actions">
              <Button type="submit" variant="filled" size="sm" icon={<Plus size={14} />}>
                Termin am {formatShortDate(selectedDay)} speichern
              </Button>
            </div>
          </form>
        )}

        {selectedTotal === 0 ? (
          <p className="empty">Keine Termine, Prüfungen oder fälligen Aufgaben an diesem Tag.</p>
        ) : (
          <ul className="task-list">
            {selectedBucket.exams.map((ex) => (
              <li key={`ex-${ex.id}`} className="cal-agenda-row is-exam">
                <span className="cal-dot exam" aria-hidden="true" />
                <div className="pos-name">
                  <strong>{ex.title}</strong>
                  <span>Prüfung · {ex.subject}{ex.topic ? ` · ${ex.topic}` : ''}</span>
                </div>
                <Button size="sm" icon={<Sparkles size={13} />} onClick={() => onOpenExamPlan(ex)}>
                  Lernplan
                </Button>
              </li>
            ))}

            {selectedBucket.events.map((ev) => (
              <li key={`ev-${ev.id}`} className="cal-agenda-row">
                <span className="cal-dot event" aria-hidden="true" />
                <div className="pos-name">
                  <strong>{ev.title}</strong>
                  <span>
                    {ev.startTime && (
                      <span className="cal-time">
                        <Clock size={11} /> {ev.startTime}{ev.endTime ? `–${ev.endTime}` : ''} ·{' '}
                      </span>
                    )}
                    {CATEGORY_LABEL[ev.category]}
                    {ev.notes ? ` · ${ev.notes}` : ''}
                  </span>
                </div>
                <Button
                  size="sm"
                  icon={<Trash2 size={14} />}
                  aria-label={`Termin ${ev.title} löschen`}
                  onClick={() => onRemoveEvent(ev.id)}
                />
              </li>
            ))}

            {selectedBucket.homework.map((hw) => (
              <li key={`hw-${hw.id}`} className={`cal-agenda-row${hw.done ? ' is-done' : ''}`}>
                <Checkbox
                  checked={hw.done}
                  onCheckedChange={() => onToggleHomework(hw.id)}
                  aria-label={`${hw.title} erledigt`}
                />
                <div className="pos-name">
                  <strong className={hw.done ? 'strike' : ''}>{hw.title}</strong>
                  <span>Hausaufgabe · {hw.subject}</span>
                </div>
                <span className="cal-dot hw" aria-hidden="true" />
              </li>
            ))}

            {selectedBucket.tasks.map((t) => (
              <li key={`t-${t.id}`} className={`cal-agenda-row${t.done ? ' is-done' : ''}`}>
                <Checkbox
                  checked={t.done}
                  onCheckedChange={() => onToggleTask(t.id)}
                  aria-label={`${t.title} erledigt`}
                />
                <div className="pos-name">
                  <strong className={t.done ? 'strike' : ''}>{t.title}</strong>
                  <span>Aufgabe</span>
                </div>
                <span className="cal-dot task" aria-hidden="true" />
              </li>
            ))}
          </ul>
        )}
      </Glass>
    </div>
  )
})

export default CalendarTab
