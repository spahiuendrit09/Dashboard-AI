import { memo, useMemo, useState, type FormEvent } from 'react'
import { Button, Checkbox, Glass, Input, SegmentedControl } from 'glisse'
import { GlassSelect, GlassTimePicker } from './GlassPickers'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Plus,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react'
import type { CalendarCategory, CalendarEvent, Exam, TimetableLesson, WeekdayNum } from '../types'
import { addDaysYmd, todayStr } from '../utils/storage'
import { hapticTap } from '../utils/haptics'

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
  timetable: TimetableLesson[]
  initialView?: CalView
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'createdAt'>) => void
  onRemoveEvent: (id: string) => void
  onAddLesson: (lesson: Omit<TimetableLesson, 'id'>) => void
  onRemoveLesson: (id: string) => void
  onToggleTask: (id: string) => void
  onToggleHomework: (id: string) => void
  onOpenExamPlan: (exam: Exam) => void
  onStartFocus: () => void
}

export type CalView = 'month' | 'week' | 'plan'

const SCHOOL_DAYS: { value: WeekdayNum; short: string; label: string }[] = [
  { value: 1, short: 'Mo', label: 'Montag' },
  { value: 2, short: 'Di', label: 'Dienstag' },
  { value: 3, short: 'Mi', label: 'Mittwoch' },
  { value: 4, short: 'Do', label: 'Donnerstag' },
  { value: 5, short: 'Fr', label: 'Freitag' },
]

const LESSON_COLORS = ['#8b7bff', '#38bdf8', '#4ade80', '#fbbf24', '#fb7185', '#f472b6']

function currentWeekdayNum(): WeekdayNum {
  const g = new Date().getDay()
  return g >= 1 && g <= 5 ? (g as WeekdayNum) : 1
}

function nowHhMm(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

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
  timetable,
  initialView = 'month',
  onAddEvent,
  onRemoveEvent,
  onAddLesson,
  onRemoveLesson,
  onToggleTask,
  onToggleHomework,
  onOpenExamPlan,
  onStartFocus,
}: CalendarTabProps) {
  const today = todayStr()
  const now = new Date()
  const [view, setView] = useState<CalView>(initialView)
  const [cursorYear, setCursorYear] = useState(now.getFullYear())
  const [cursorMonth, setCursorMonth] = useState(now.getMonth())
  const [selectedDay, setSelectedDay] = useState(today)

  // Timetable state
  const [planDay, setPlanDay] = useState<WeekdayNum>(() => currentWeekdayNum())
  const [lessonFormOpen, setLessonFormOpen] = useState(false)
  const [lessonSubject, setLessonSubject] = useState('')
  const [lessonStart, setLessonStart] = useState('08:00')
  const [lessonEnd, setLessonEnd] = useState('08:50')
  const [lessonRoom, setLessonRoom] = useState('')
  const [lessonTeacher, setLessonTeacher] = useState('')
  const [lessonColor, setLessonColor] = useState(LESSON_COLORS[0])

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

  const dayLessons = useMemo(
    () =>
      timetable
        .filter((l) => l.day === planDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetable, planDay],
  )
  const todayWeekday = currentWeekdayNum()
  const isTodayWeekend = new Date().getDay() === 0 || new Date().getDay() === 6
  const hhmm = nowHhMm()

  const handleAddLesson = (e: FormEvent) => {
    e.preventDefault()
    const cleanSubj = lessonSubject.trim()
    if (!cleanSubj || !lessonStart || !lessonEnd) return
    onAddLesson({
      day: planDay,
      subject: cleanSubj,
      startTime: lessonStart,
      endTime: lessonEnd,
      ...(lessonRoom.trim() ? { room: lessonRoom.trim() } : {}),
      ...(lessonTeacher.trim() ? { teacher: lessonTeacher.trim() } : {}),
      color: lessonColor,
    })
    hapticTap()
    // Automatisch nächste 50-Minuten-Stunde vorschlagen
    const [eh, em] = lessonEnd.split(':').map(Number)
    if (Number.isFinite(eh) && Number.isFinite(em)) {
      const nextStartMin = eh * 60 + em + 5
      const nextEndMin = nextStartMin + 50
      const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      setLessonStart(fmt(nextStartMin))
      setLessonEnd(fmt(nextEndMin))
    }
    setLessonSubject('')
    setLessonRoom('')
    setLessonTeacher('')
    setLessonFormOpen(false)
  }

  return (
    <div className="bento" data-hi="library:calendar" data-hi-label="Kalender">
      <Glass className="bento-card span-2">
        <div className="cal-header">
          {view !== 'plan' ? (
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
          ) : (
            <div className="cal-nav">
              <GraduationCap size={18} color="var(--accent)" />
              <strong>Stundenplan · {SCHOOL_DAYS.find((d) => d.value === planDay)?.label}</strong>
            </div>
          )}

          <div className="bento-head-actions">
            {view !== 'plan' && <Button size="sm" onClick={jumpToday}>Heute</Button>}
            <div className="scroll-seg">
              <SegmentedControl
                items={[
                  { value: 'month', label: 'Monat' },
                  { value: 'week', label: 'Woche' },
                  { value: 'plan', label: 'Plan' },
                ]}
                value={view}
                onValueChange={(v) => {
                  hapticTap()
                  setView(v as CalView)
                }}
              />
            </div>
          </div>
        </div>

        {view !== 'plan' && (
          <div className="cal-legend">
            <span><i className="cal-dot event" /> Termin</span>
            <span><i className="cal-dot exam" /> Prüfung</span>
            <span><i className="cal-dot hw" /> Hausaufgabe</span>
            <span><i className="cal-dot task" /> Aufgabe</span>
          </div>
        )}

        {view === 'plan' ? (
          <div className="timetable-wrap">
            <div className="timetable-days" role="tablist" aria-label="Wochentag">
              {SCHOOL_DAYS.map((d) => {
                const count = timetable.filter((l) => l.day === d.value).length
                const isTodayCol = !isTodayWeekend && d.value === todayWeekday
                return (
                  <button
                    key={d.value}
                    type="button"
                    role="tab"
                    aria-selected={planDay === d.value}
                    className={`timetable-day${planDay === d.value ? ' is-active' : ''}${isTodayCol ? ' is-today' : ''}`}
                    onClick={() => {
                      hapticTap()
                      setPlanDay(d.value)
                    }}
                  >
                    <strong>{d.short}</strong>
                    <span>{count}</span>
                  </button>
                )
              })}
            </div>

            <div className="bento-head">
              <span className="hint nomargin">
                {dayLessons.length === 0 ? 'Freier Tag / noch nichts eingetragen' : `${dayLessons.length} Stunden`}
              </span>
              <Button
                size="sm"
                variant={lessonFormOpen ? 'glass' : 'filled'}
                icon={<Plus size={14} />}
                onClick={() => setLessonFormOpen((o) => !o)}
              >
                {lessonFormOpen ? 'Schließen' : 'Stunde'}
              </Button>
            </div>

            {lessonFormOpen && (
              <form className="cal-form" onSubmit={handleAddLesson}>
                <Input
                  placeholder="Fach (z. B. Mathe, AM, FSST, POS)…"
                  value={lessonSubject}
                  onValueChange={setLessonSubject}
                />
                <div className="cal-form-row">
                  <GlassTimePicker size="sm" aria-label="Beginn" value={lessonStart} onValueChange={setLessonStart} />
                  <GlassTimePicker size="sm" aria-label="Ende" value={lessonEnd} onValueChange={setLessonEnd} />
                  <Input size="sm" placeholder="Raum (z. B. R204)" value={lessonRoom} onValueChange={setLessonRoom} />
                </div>
                <Input placeholder="Lehrer / Notiz (optional)" value={lessonTeacher} onValueChange={setLessonTeacher} />
                <div className="accent-row">
                  {LESSON_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className="swatch"
                      aria-label={`Farbe ${hex}`}
                      style={{
                        background: hex,
                        outline: lessonColor === hex ? '2px solid #fff' : 'none',
                        outlineOffset: 2,
                      }}
                      onClick={() => setLessonColor(hex)}
                    />
                  ))}
                </div>
                <Button type="submit" variant="filled" size="sm" icon={<Plus size={14} />}>
                  Stunde speichern
                </Button>
              </form>
            )}

            {dayLessons.length > 0 && (
              <ul className="task-list">
                {dayLessons.map((lesson) => {
                  const isNow =
                    !isTodayWeekend &&
                    planDay === todayWeekday &&
                    lesson.startTime <= hhmm &&
                    hhmm < lesson.endTime
                  const isPast =
                    !isTodayWeekend &&
                    planDay === todayWeekday &&
                    hhmm >= lesson.endTime
                  return (
                    <li
                      key={lesson.id}
                      className={`lesson-row${isNow ? ' is-now' : ''}${isPast ? ' is-past' : ''}`}
                      style={{ borderLeftColor: lesson.color || 'var(--accent)' }}
                    >
                      <div className="lesson-time">
                        <strong>{lesson.startTime}</strong>
                        <span>{lesson.endTime}</span>
                      </div>
                      <div className="pos-name">
                        <strong>
                          {lesson.subject}
                          {isNow && <span className="due-chip today" style={{ marginLeft: 8 }}>Jetzt</span>}
                        </strong>
                        <span>
                          {[lesson.room ? `Raum ${lesson.room}` : '', lesson.teacher || ''].filter(Boolean).join(' · ') || '—'}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        icon={<Trash2 size={14} />}
                        aria-label={`${lesson.subject} löschen`}
                        onClick={() => onRemoveLesson(lesson.id)}
                      />
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : view === 'month' ? (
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
      {view !== 'plan' && <Glass className="bento-card span-2">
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
              <GlassTimePicker
                size="sm"
                aria-label="Startzeit"
                value={startTime}
                onValueChange={setStartTime}
              />
              <GlassTimePicker
                size="sm"
                aria-label="Endzeit"
                value={endTime}
                onValueChange={setEndTime}
              />
              <GlassSelect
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
      </Glass>}
    </div>
  )
})

export default CalendarTab
