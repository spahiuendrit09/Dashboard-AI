import { memo, useMemo, useState } from 'react'
import { Button, Glass, Progress, Slider } from 'glisse'
import { GlassSelect } from './GlassPickers'
import { BrainCircuit, Flame, RotateCcw, Sparkles, Target, Timer, Trophy } from 'lucide-react'
import type { Card, Exam, FocusLog, SrsRating } from '../types'
import { addDaysYmd, daysUntilYmd, fmtMinutes, todayStr } from '../utils/storage'
import { hapticError, hapticSuccess } from '../utils/haptics'

interface LearnStudioProps {
  cards: Card[]
  exams: Exam[]
  focusLog: FocusLog
  focusHistory: Record<string, number>
  focusDailyGoal: number
  onChangeDailyGoal: (minutes: number) => void
  onRateCard: (cardId: string, rating: SrsRating) => void
  onStartFocus: () => void
  onOpenCards: () => void
  onAskAiQuiz: (subject: string) => void
}

interface QuizState {
  ids: string[]
  index: number
  selected: string | null
  wrongIds: string[]
  correctCount: number
  choices: string[]
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function buildChoices(card: Card, allCards: Card[]): string[] {
  const distractors = shuffle(
    Array.from(
      new Set(
        allCards
          .filter((c) => c.id !== card.id && c.back.trim() && c.back.trim() !== card.back.trim())
          .map((c) => c.back.trim()),
      ),
    ),
  ).slice(0, 3)
  return shuffle([card.back.trim(), ...distractors])
}

const LearnStudio = memo(function LearnStudio({
  cards,
  exams,
  focusLog,
  focusHistory,
  focusDailyGoal,
  onChangeDailyGoal,
  onRateCard,
  onStartFocus,
  onOpenCards,
  onAskAiQuiz,
}: LearnStudioProps) {
  const today = todayStr()
  const [subject, setSubject] = useState<string>('all')
  const [quiz, setQuiz] = useState<QuizState | null>(null)

  const todayMinutes = useMemo(() => {
    const fromLog = focusLog.date === today ? focusLog.minutes : 0
    return Math.max(fromLog, focusHistory[today] ?? 0)
  }, [focusLog, focusHistory, today])

  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(15, focusDailyGoal)) * 100))

  const weekBars = useMemo(() => {
    const list: { ymd: string; label: string; minutes: number; isToday: boolean }[] = []
    for (let offset = -6; offset <= 0; offset++) {
      const ymd = addDaysYmd(today, offset)
      const [y, m, d] = ymd.split('-').map(Number)
      const dt = new Date(y, m - 1, d)
      const label = dt.toLocaleDateString('de-AT', { weekday: 'short' }).slice(0, 2)
      const minutes = offset === 0 ? todayMinutes : (focusHistory[ymd] ?? 0)
      list.push({ ymd, label, minutes, isToday: offset === 0 })
    }
    return list
  }, [focusHistory, today, todayMinutes])

  const maxWeekMin = Math.max(focusDailyGoal, ...weekBars.map((b) => b.minutes), 15)

  const dueCount = useMemo(() => {
    const now = Date.now()
    return cards.filter((c) => !c.dueAt || c.dueAt <= now).length
  }, [cards])

  const subjects = useMemo(() => {
    const uniq = Array.from(new Set(cards.map((c) => c.subject))).sort()
    return [{ value: 'all', label: 'Alle Fächer' }, ...uniq.map((s) => ({ value: s, label: s }))]
  }, [cards])

  const poolCards = useMemo(
    () => (subject === 'all' ? cards : cards.filter((c) => c.subject === subject)),
    [cards, subject],
  )

  const canQuiz = poolCards.length >= 2 && cards.length >= 2

  const upcomingExams = useMemo(() => {
    return [...exams]
      .map((ex) => ({ ex, days: daysUntilYmd(ex.date) }))
      .filter((x) => x.days !== null && x.days >= 0)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999))
      .slice(0, 4)
  }, [exams])

  const startQuiz = (specificIds?: string[]) => {
    const source = specificIds
      ? cards.filter((c) => specificIds.includes(c.id))
      : shuffle(poolCards).slice(0, 10)
    if (!source.length) return
    const first = source[0]
    setQuiz({
      ids: source.map((c) => c.id),
      index: 0,
      selected: null,
      wrongIds: [],
      correctCount: 0,
      choices: buildChoices(first, cards),
    })
  }

  const activeCard = quiz && quiz.index < quiz.ids.length
    ? cards.find((c) => c.id === quiz.ids[quiz.index]) ?? null
    : null

  const chooseAnswer = (choice: string) => {
    if (!quiz || !activeCard || quiz.selected !== null) return
    const isCorrect = choice === activeCard.back.trim()
    if (isCorrect) hapticSuccess()
    else hapticError()
    onRateCard(activeCard.id, isCorrect ? 'good' : 'again')
    setQuiz({
      ...quiz,
      selected: choice,
      correctCount: quiz.correctCount + (isCorrect ? 1 : 0),
      wrongIds: isCorrect ? quiz.wrongIds : [...quiz.wrongIds, activeCard.id],
    })
  }

  const nextQuestion = () => {
    if (!quiz) return
    const nextIdx = quiz.index + 1
    if (nextIdx >= quiz.ids.length) {
      setQuiz({ ...quiz, index: nextIdx, selected: null, choices: [] })
      return
    }
    const nextCard = cards.find((c) => c.id === quiz.ids[nextIdx])
    setQuiz({
      ...quiz,
      index: nextIdx,
      selected: null,
      choices: nextCard ? buildChoices(nextCard, cards) : [],
    })
  }

  const recommendedMin = (ex: Exam, days: number) => {
    const remainingWork = Math.max(10, 100 - (ex.progress ?? 0))
    const totalNeeded = remainingWork * 1.8 // ~3h full prep for an untouched exam
    if (days <= 0) return Math.min(180, Math.round(totalNeeded))
    return Math.min(120, Math.max(15, Math.round(totalNeeded / days)))
  }

  return (
    <div className="bento" data-hi="school:learn" data-hi-label="Lern-Werkstatt">
      {/* Tagesziel & Kennzahlen */}
      <Glass className="bento-card span-2">
        <div className="bento-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={16} color="var(--accent)" />
            <span className="eyebrow">Lern-Status & Tagesziel</span>
          </div>
          <Button size="sm" variant="filled" icon={<Timer size={14} />} onClick={onStartFocus}>
            Fokus-Timer
          </Button>
        </div>

        <div className="stat-row">
          <div className="stat-tile is-flat">
            <span className="stat-label">Heute</span>
            <strong className="stat-value">{todayMinutes} / {focusDailyGoal}</strong>
            <span className="stat-sub">Min. Fokus ({goalPct}%)</span>
          </div>
          <div className="stat-tile is-flat">
            <span className="stat-label">Fällige Karten</span>
            <strong className="stat-value">{dueCount}</strong>
            <span className="stat-sub">von {cards.length} gesamt</span>
          </div>
          <div className="stat-tile is-flat">
            <span className="stat-label">Quiz bereit</span>
            <strong className="stat-value">{poolCards.length}</strong>
            <span className="stat-sub">{subject === 'all' ? 'Alle Fächer' : subject}</span>
          </div>
        </div>

        <Progress value={todayMinutes} max={Math.max(15, focusDailyGoal)} aria-label="Tagesziel Fortschritt" />

        <div className="focus-slider">
          <span style={{ textAlign: 'left', minWidth: 74 }}>Tagesziel</span>
          <Slider
            aria-label="Tägliches Fokusziel in Minuten"
            min={15}
            max={240}
            step={15}
            value={focusDailyGoal}
            onValueChange={onChangeDailyGoal}
          />
          <span>{focusDailyGoal} m</span>
        </div>
      </Glass>

      {/* 7-Tage Fokus-Verlauf */}
      <Glass className="bento-card">
        <div className="bento-head">
          <span className="eyebrow">Letzte 7 Tage</span>
          <span className="hint nomargin">
            {fmtMinutes(weekBars.reduce((sum, b) => sum + b.minutes, 0))} gesamt
          </span>
        </div>
        <div className="focus-bars" role="img" aria-label="Fokusminuten der letzten 7 Tage">
          {weekBars.map((bar) => {
            const pct = Math.max(bar.minutes > 0 ? 10 : 4, Math.round((bar.minutes / maxWeekMin) * 100))
            return (
              <div key={bar.ymd} className={`focus-bar-col${bar.isToday ? ' is-today' : ''}`}>
                <span className="focus-bar-val">{bar.minutes > 0 ? bar.minutes : ''}</span>
                <div className="focus-bar-track">
                  <i style={{ height: `${pct}%` }} />
                </div>
                <span className="focus-bar-lbl">{bar.label}</span>
              </div>
            )
          })}
        </div>
      </Glass>

      {/* Prüfungs-Empfehlung */}
      <Glass className="bento-card">
        <div className="bento-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flame size={15} color="var(--mid)" />
            <span className="eyebrow">Lern-Empfehlung</span>
          </div>
        </div>
        {upcomingExams.length === 0 ? (
          <p className="empty">Trage unter „Prüfungen“ eine Schularbeit ein, um tägliche Lern-Empfehlungen zu erhalten.</p>
        ) : (
          <ul className="task-list">
            {upcomingExams.map(({ ex, days }) => {
              const d = days ?? 0
              const mins = recommendedMin(ex, d)
              return (
                <li key={ex.id} className="task-row" style={{ flexWrap: 'wrap' }}>
                  <div className="pos-name">
                    <strong>{ex.title}</strong>
                    <span>
                      {ex.subject} · {d === 0 ? 'Heute' : d === 1 ? 'Morgen' : `in ${d} T.`} · ~{mins} Min./Tag
                    </span>
                  </div>
                  <Button size="sm" onClick={onStartFocus}>Fokus</Button>
                </li>
              )
            })}
          </ul>
        )}
      </Glass>

      {/* Multiple-Choice Quiz */}
      <Glass className="bento-card span-2">
        <div className="bento-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BrainCircuit size={16} color="var(--accent)" />
            <span className="eyebrow">Quiz-Modus (aus deinen Lernkarten)</span>
          </div>
          <div className="bento-head-actions">
            <GlassSelect
              size="sm"
              aria-label="Quiz-Fach"
              items={subjects}
              value={subject}
              onValueChange={(v) => {
                setSubject(v)
                setQuiz(null)
              }}
            />
            {quiz && <Button size="sm" onClick={() => setQuiz(null)}>Beenden</Button>}
          </div>
        </div>

        {!quiz ? (
          <div className="learn-empty">
            {canQuiz ? (
              <>
                <p className="hint nomargin" style={{ textAlign: 'center' }}>
                  Teste dein Wissen mit Multiple-Choice-Fragen aus deinen {poolCards.length} Lernkarten. Jede Antwort aktualisiert automatisch deinen Lernfortschritt.
                </p>
                <div className="bento-head-actions" style={{ justifyContent: 'center' }}>
                  <Button variant="filled" icon={<BrainCircuit size={15} />} onClick={() => startQuiz()}>
                    Quiz starten ({Math.min(10, poolCards.length)} Fragen)
                  </Button>
                  <Button icon={<Sparkles size={14} />} onClick={() => onAskAiQuiz(subject === 'all' ? 'Wirtschaft' : subject)}>
                    KI-Karten erstellen
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="empty" style={{ textAlign: 'center' }}>
                  Für das Quiz brauchst du mindestens 2 Lernkarten. Erstelle Karten unter „Karten“ oder lass dir welche von der KI generieren.
                </p>
                <div className="bento-head-actions" style={{ justifyContent: 'center' }}>
                  <Button variant="filled" onClick={onOpenCards}>Zu den Karten</Button>
                  <Button icon={<Sparkles size={14} />} onClick={() => onAskAiQuiz(subject === 'all' ? 'Mathe' : subject)}>
                    KI-Karten erstellen
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : activeCard ? (
          <div className="study">
            <div className="bento-head">
              <span className="subject-chip">{activeCard.subject}</span>
              <span className="hint nomargin">
                Frage {quiz.index + 1} / {quiz.ids.length} · {quiz.correctCount} richtig
              </span>
            </div>
            <Progress value={quiz.index + (quiz.selected ? 1 : 0)} max={quiz.ids.length} aria-label="Quiz-Fortschritt" />
            <Glass className="study-card">
              <p className="study-front">{activeCard.front}</p>
            </Glass>
            <div className="quiz-options">
              {quiz.choices.map((choice) => {
                const isSelected = quiz.selected === choice
                const isCorrect = choice === activeCard.back.trim()
                const cls = quiz.selected
                  ? isCorrect
                    ? ' is-ok'
                    : isSelected
                      ? ' is-err'
                      : ' is-dim'
                  : ''
                return (
                  <button
                    key={choice}
                    type="button"
                    className={`quiz-opt${cls}`}
                    disabled={quiz.selected !== null}
                    onClick={() => chooseAnswer(choice)}
                  >
                    {choice}
                  </button>
                )
              })}
            </div>
            {quiz.selected !== null && (
              <div className="bento-head-actions" style={{ justifyContent: 'center' }}>
                <Button variant="filled" onClick={nextQuestion}>
                  {quiz.index + 1 >= quiz.ids.length ? 'Auswertung anzeigen' : 'Nächste Frage'}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="learn-empty">
            <Trophy size={32} color="var(--mid)" />
            <strong style={{ fontSize: '1.35rem' }}>
              {quiz.correctCount} von {quiz.ids.length} richtig!
            </strong>
            <span className="hint nomargin">
              {quiz.wrongIds.length === 0
                ? 'Perfekte Runde — alle Karten wurden hochgestuft.'
                : `${quiz.wrongIds.length} Karte(n) wurden zum Wiederholen markiert.`}
            </span>
            <div className="bento-head-actions" style={{ justifyContent: 'center' }}>
              {quiz.wrongIds.length > 0 && (
                <Button variant="filled" icon={<RotateCcw size={14} />} onClick={() => startQuiz(quiz.wrongIds)}>
                  Fehler wiederholen ({quiz.wrongIds.length})
                </Button>
              )}
              <Button onClick={() => startQuiz()}>Neues Quiz</Button>
            </div>
          </div>
        )}
      </Glass>
    </div>
  )
})

export default LearnStudio
