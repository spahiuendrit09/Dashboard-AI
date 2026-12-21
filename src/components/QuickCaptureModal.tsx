import { memo, useState, type FormEvent } from 'react'
import { Button, Input, Modal, SegmentedControl } from 'glisse'
import { GlassDatePicker, GlassSelect, GlassTimePicker } from './GlassPickers'
import { Plus } from 'lucide-react'
import type { CalendarCategory, CalendarEvent, Priority } from '../types'
import { todayStr } from '../utils/storage'
import { hapticSuccess } from '../utils/haptics'

export type CaptureKind = 'task' | 'homework' | 'event' | 'note'

interface QuickCaptureModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialKind?: CaptureKind
  subjects: string[]
  onAddTask: (title: string, prio: Priority, due?: string) => boolean
  onAddHomework: (title: string, subject: string, due?: string) => boolean
  onAddEvent: (ev: Omit<CalendarEvent, 'id' | 'createdAt'>) => void
  onAddNote: (title: string, body: string) => void
}

const PRIO_ITEMS: { value: Priority; label: string }[] = [
  { value: 'high', label: 'Hoch' },
  { value: 'mid', label: 'Mittel' },
  { value: 'low', label: 'Niedrig' },
]

const CAT_ITEMS: { value: CalendarCategory; label: string }[] = [
  { value: 'school', label: 'Schule' },
  { value: 'private', label: 'Privat' },
  { value: 'focus', label: 'Lernen' },
  { value: 'finance', label: 'Finanzen' },
]

export const QuickCaptureModal = memo(function QuickCaptureModal({
  open,
  onOpenChange,
  initialKind = 'task',
  subjects,
  onAddTask,
  onAddHomework,
  onAddEvent,
  onAddNote,
}: QuickCaptureModalProps) {
  const [kind, setKind] = useState<CaptureKind>(initialKind)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [due, setDue] = useState(() => todayStr())
  const [time, setTime] = useState('')
  const [prio, setPrio] = useState<Priority>('mid')
  const [subject, setSubject] = useState(subjects[0] ?? 'Mathe')
  const [category, setCategory] = useState<CalendarCategory>('school')

  const subjectItems = subjects.map((s) => ({ value: s, label: s }))

  const resetAndClose = () => {
    setTitle('')
    setBody('')
    setTime('')
    onOpenChange(false)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return

    if (kind === 'task') {
      if (onAddTask(cleanTitle, prio, due || undefined)) {
        hapticSuccess()
        resetAndClose()
      }
    } else if (kind === 'homework') {
      if (onAddHomework(cleanTitle, subject, due || undefined)) {
        hapticSuccess()
        resetAndClose()
      }
    } else if (kind === 'event') {
      onAddEvent({
        title: cleanTitle,
        date: due || todayStr(),
        ...(time ? { startTime: time } : {}),
        category,
        ...(body.trim() ? { notes: body.trim() } : {}),
      })
      hapticSuccess()
      resetAndClose()
    } else {
      onAddNote(cleanTitle, body.trim())
      hapticSuccess()
      resetAndClose()
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={(o) => {
        if (o) setKind(initialKind)
        onOpenChange(o)
      }}
      title="Schnell anlegen"
      closeButton
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Abbrechen</Button>
          <Button variant="filled" icon={<Plus size={15} />} disabled={!title.trim()} onClick={handleSubmit}>
            Speichern
          </Button>
        </>
      }
    >
      <form className="editor-form" onSubmit={handleSubmit}>
        <div className="scroll-seg">
          <SegmentedControl
            items={[
              { value: 'task', label: 'Aufgabe' },
              { value: 'homework', label: 'HA' },
              { value: 'event', label: 'Termin' },
              { value: 'note', label: 'Notiz' },
            ]}
            value={kind}
            onValueChange={(v) => setKind(v as CaptureKind)}
          />
        </div>

        <Input
          autoFocus
          placeholder={
            kind === 'task'
              ? 'Was ist zu erledigen?'
              : kind === 'homework'
                ? 'Hausaufgabe / Abgabe…'
                : kind === 'event'
                  ? 'Termin-Titel…'
                  : 'Notiz-Titel…'
          }
          value={title}
          onValueChange={setTitle}
        />

        {kind === 'task' && (
          <div className="task-form-row">
            <SegmentedControl
              items={PRIO_ITEMS}
              value={prio}
              onValueChange={(v) => setPrio(v as Priority)}
            />
            <GlassDatePicker size="sm" aria-label="Fällig am" className="date-input" value={due} onValueChange={setDue} />
          </div>
        )}

        {kind === 'homework' && (
          <div className="cal-form-row">
            <GlassSelect
              size="sm"
              aria-label="Fach"
              items={subjectItems}
              value={subject}
              onValueChange={setSubject}
            />
            <GlassDatePicker size="sm" aria-label="Fällig am" value={due} onValueChange={setDue} />
          </div>
        )}

        {kind === 'event' && (
          <>
            <div className="cal-form-row">
              <GlassDatePicker size="sm" aria-label="Datum" value={due} onValueChange={setDue} />
              <GlassTimePicker size="sm" aria-label="Startzeit" value={time} onValueChange={setTime} />
              <GlassSelect
                size="sm"
                aria-label="Kategorie"
                items={CAT_ITEMS}
                value={category}
                onValueChange={(v) => setCategory(v as CalendarCategory)}
              />
            </div>
            <Input placeholder="Notiz / Ort (optional)" value={body} onValueChange={setBody} />
          </>
        )}

        {kind === 'note' && (
          <textarea
            className="field"
            rows={4}
            placeholder="Kurze Notiz…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        )}

        <button type="submit" hidden />
      </form>
    </Modal>
  )
})
