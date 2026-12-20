/**
 * Lokaler Zero-Token-Assistent für Navigation, UI-Highlighting, feste Dashboard-Aktionen
 * und Live-Fragen zu eigenen Daten (0 KI-Tokens!).
 *
 * Nur Fragen außerhalb des Dashboards (oder explizite KI-/Code-Aufträge) fallen auf die KI zurück.
 */

import type {
  CalendarEvent,
  Card,
  Exam,
  Grade,
  Habit,
  Homework,
  Note,
  Position,
  Priority,
  Task,
  TimetableLesson,
  Watch,
  WeekdayNum,
} from '../types'
import type { LocalTrackMeta } from './musicDb'

export type AssistantTab = 'Home' | 'Markets' | 'Tools' | 'School' | 'Music' | 'Library' | 'Search'
export type AssistantTone = 'accent' | 'up' | 'down' | 'warn'

export interface AssistantHighlightItem {
  target: string
  label?: string
  color?: AssistantTone
}

export interface AssistantHighlightPayload {
  tab?: AssistantTab
  subview?: string
  calView?: 'month' | 'week' | 'plan'
  items: AssistantHighlightItem[]
}

export interface AssistantLexiconEntry {
  term: string
  def: string
}

export interface LocalAssistantContext {
  tasks: Task[]
  notes: Note[]
  homework: Homework[]
  exams: Exam[]
  grades: Grade[]
  cards: Card[]
  habits: Habit[]
  positions: Position[]
  watch: Watch[]
  calendarEvents: CalendarEvent[]
  timetable: TimetableLesson[]
  focusTodayMinutes: number
  focusDailyGoal: number
  currentTrack: LocalTrackMeta | null
  trackPlaying: boolean
  activeSoundLabel: string | null
  portfolioValue: number
  portfolioPl: number
  portfolioPlPct: number
  portfolioDay: number
  currencySymbol: string
  subjects: string[]
  lexicon: AssistantLexiconEntry[]
  formatMoney: (n: number) => string
  overallAvg: number | null
  subjectAverages: { subject: string; avg: number; count: number }[]
  // Aktionen
  navigate: (tab: AssistantTab, subview?: string, calView?: 'month' | 'week' | 'plan') => void
  highlight: (payload: AssistantHighlightPayload) => void
  clearHighlights: () => void
  addTask: (title: string, priority: Priority, due?: string) => boolean
  addHomework: (title: string, subject: string, due?: string) => boolean
  addNote: (title: string, body: string) => void
  openQuickCapture: (kind: 'task' | 'homework' | 'event' | 'note') => void
  openSettings: () => void
  openProfiles: () => void
  openPalette: () => void
  closeAssistant: () => void
  stopVoice: () => void
  setFx: (mode: 'full' | 'calm' | 'lite') => void
  setHaptics: (enabled: boolean) => void
  startTimer: (minutes?: number) => void
  pauseTimer: () => void
  resetTimer: () => void
  lockFocus: () => void
  openWidgets: () => void
  openNotifications: () => void
  musicPlay: () => void
  musicPause: () => void
  musicStop: () => void
  musicNext: () => void
  musicPrev: () => void
  musicToggleShuffle: () => void
  playFocusSound: (id: 'rain' | 'lofi' | 'brown' | 'white' | 'off') => void
  budgetMonthIn: number
  budgetMonthOut: number
  budgetLimit: number
  waterMl: number
  waterGoalMl: number
  addBudgetEntry: (entry: {
    type: 'in' | 'out'
    amount: number
    title: string
    category: 'essen' | 'schule' | 'freizeit' | 'technik' | 'sparen' | 'sonstiges'
  }) => void
  addWater: (ml: number) => void
}

export interface LocalAssistantResult {
  handled: boolean
  reply?: string
  speak?: string
  actions?: string[]
  highlights?: AssistantHighlightPayload
  skipOpenPanel?: boolean
}

/* ---------- Text-Normalisierung ---------- */
function norm(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}\s:.,-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normTight(input: string): string {
  return norm(input).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function localYmd(d = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function addDaysYmd(offset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return localYmd(d)
}

function formatDeDate(ymd: string): string {
  const parts = ymd.split('-').map(Number)
  if (parts.length !== 3) return ymd
  return `${pad2(parts[2])}.${pad2(parts[1])}.`
}

function fmtAvg(n: number): string {
  return n.toFixed(2).replace('.', ',')
}

const WEEKDAY_NAMES: Record<WeekdayNum, string> = {
  1: 'Montag',
  2: 'Dienstag',
  3: 'Mittwoch',
  4: 'Donnerstag',
  5: 'Freitag',
}

/* ---------- Fester Highlight- & Navigations-Katalog ---------- */
interface TargetEntry {
  id: string
  tab: AssistantTab
  subview?: string
  calView?: 'month' | 'week' | 'plan'
  label: string
  desc: string
  color: AssistantTone
  aliases: string[]
}

const TARGET_CATALOG: TargetEntry[] = [
  // Home
  {
    id: 'home:command-bar',
    tab: 'Home',
    label: 'Befehlszeile',
    desc: 'Hier legst du schnell eine Aufgabe an oder tippst eine Frage ein.',
    color: 'accent',
    aliases: ['befehlszeile', 'eingabeleiste', 'command bar', 'prompt', 'sucheingabe'],
  },
  {
    id: 'home:kpi-portfolio',
    tab: 'Home',
    label: 'Portfolio-KPI',
    desc: 'Zeigt deinen aktuellen Depotwert und die Tagesveränderung.',
    color: 'up',
    aliases: ['depot kpi', 'portfolio kachel', 'portfolio zahl'],
  },
  {
    id: 'home:kpi-today',
    tab: 'Home',
    label: 'Heute-KPI',
    desc: 'Zeigt deinen heutigen Tagesstatus und offene Punkte.',
    color: 'accent',
    aliases: ['heute kachel', 'heute status', 'tagesstatus'],
  },
  {
    id: 'home:kpi-tasks',
    tab: 'Home',
    label: 'Aufgaben-KPI',
    desc: 'Wie viele Aufgaben noch offen oder überfällig sind.',
    color: 'warn',
    aliases: ['aufgaben kachel', 'aufgaben zahl'],
  },
  {
    id: 'home:kpi-school',
    tab: 'Home',
    label: 'Schule-KPI',
    desc: 'Kurzer Blick auf offene Hausaufgaben und deinen Notenschnitt.',
    color: 'accent',
    aliases: ['schule kachel', 'schule uebersicht', 'notenschnitt kachel'],
  },
  {
    id: 'home:habits',
    tab: 'Home',
    label: 'Habits & Streaks',
    desc: 'Deine täglichen Gewohnheiten und aktuellen Serien.',
    color: 'up',
    aliases: ['habit', 'habits', 'streak', 'streaks', 'gewohnheit', 'gewohnheiten'],
  },
  {
    id: 'home:progress',
    tab: 'Home',
    label: 'Fortschritt',
    desc: 'Dein Aufgaben-Fortschritt auf einen Blick.',
    color: 'accent',
    aliases: ['fortschritt', 'progress', 'erledigt balken'],
  },
  {
    id: 'home:learn',
    tab: 'Home',
    label: 'Lern-Status',
    desc: 'Dein Lernfortschritt, Notenschnitt und Direktzugang zum Quiz.',
    color: 'accent',
    aliases: ['lern status', 'lernstatus', 'lern karte home'],
  },
  {
    id: 'home:pinned-notes',
    tab: 'Home',
    label: 'Angepinnte Notizen',
    desc: 'Deine wichtigsten angepinnten Notizen auf dem Startbildschirm.',
    color: 'accent',
    aliases: ['angepinnte notizen', 'wichtige notizen', 'pin notizen'],
  },
  // Markets
  {
    id: 'markets:stats',
    tab: 'Markets',
    subview: 'portfolio',
    label: 'Portfolio-Kennzahlen',
    desc: 'Depotwert, Gewinn/Verlust und Tagesentwicklung.',
    color: 'up',
    aliases: ['portfolio', 'depot', 'aktien', 'maerkte', 'markt', 'boerse', 'depotwert', 'gewinn', 'verlust', 'kennzahlen'],
  },
  {
    id: 'markets:alloc',
    tab: 'Markets',
    subview: 'portfolio',
    label: 'Portfolio-Verteilung',
    desc: 'Wie sich dein Kapital auf deine Aktien aufteilt.',
    color: 'accent',
    aliases: ['verteilung', 'allokation', 'aufteilung', 'gewichtung', 'portfolio verteilung'],
  },
  {
    id: 'markets:portfolio-list',
    tab: 'Markets',
    subview: 'portfolio',
    label: 'Portfolio-Positionen',
    desc: 'Liste aller Aktienpositionen in deinem Depot.',
    color: 'accent',
    aliases: ['positionen', 'aktienliste', 'portfolio liste', 'meine aktien'],
  },
  {
    id: 'markets:watchlist',
    tab: 'Markets',
    subview: 'watch',
    label: 'Watchlist',
    desc: 'Aktien, die du beobachtest, inklusive Kurszielen.',
    color: 'accent',
    aliases: ['watchlist', 'beobachtungsliste', 'kursziele'],
  },
  {
    id: 'markets:analysis',
    tab: 'Markets',
    subview: 'analysis',
    label: 'Portfolio-Analyse',
    desc: 'Risiko-Checks, Konzentration und Stresstest für dein Depot.',
    color: 'warn',
    aliases: ['portfolio analyse', 'analyse', 'stresstest', 'risikocheck', 'risiko check'],
  },
  {
    id: 'markets:journal',
    tab: 'Markets',
    subview: 'journal',
    label: 'Trade-Journal',
    desc: 'Deine dokumentierten Käufe, Verkäufe und Handelsideen.',
    color: 'accent',
    aliases: ['trade journal', 'journal', 'handelstagebuch', 'trades'],
  },
  {
    id: 'markets:settings',
    tab: 'Markets',
    subview: 'settings',
    label: 'KI-API Einstellungen',
    desc: 'Hier wählst du deinen KI-Anbieter, Modell und API-Key.',
    color: 'accent',
    aliases: ['api', 'api key', 'ki einstellungen', 'anbieter', 'modell', 'llm'],
  },
  // Tools
  {
    id: 'tools:savings',
    tab: 'Tools',
    subview: 'savings',
    label: 'Sparplan-Rechner',
    desc: 'Berechnet Zinseszins und Endkapital deines Sparplans.',
    color: 'up',
    aliases: ['sparplan', 'sparplanrechner', 'sparplan rechner', 'zinseszins', 'etf rechner', 'rechner'],
  },
  {
    id: 'tools:savings-chart',
    tab: 'Tools',
    subview: 'savings',
    label: 'Sparplan-Verlauf',
    desc: 'Grafischer Verlauf von Einzahlungen und Gesamtwert.',
    color: 'up',
    aliases: ['sparplan chart', 'sparplan verlauf', 'sparplan grafik', 'zinseszins chart'],
  },
  {
    id: 'tools:risk',
    tab: 'Tools',
    subview: 'risk',
    label: 'Risiko & CRV Rechner',
    desc: 'Berechnet Positionsgröße, maximalen Verlust und CRV.',
    color: 'warn',
    aliases: ['risiko', 'risikorechner', 'risiko rechner', 'positionsgroesse', 'crv', 'stop loss'],
  },
  {
    id: 'tools:percent',
    tab: 'Tools',
    subview: 'percent',
    label: 'Prozentrechner',
    desc: 'Schnelle Prozent-, Änderungs- und Anteilsberechnung.',
    color: 'accent',
    aliases: ['prozent', 'prozentrechner', 'prozent rechner'],
  },
  {
    id: 'tools:focus',
    tab: 'Tools',
    subview: 'focus',
    label: 'Fokus-Timer',
    desc: 'Pomodoro-Timer mit Pausen, Tagesziel und Bildschirm-Wachhalte-Option.',
    color: 'accent',
    aliases: ['fokus timer', 'fokustimer', 'pomodoro', 'timer', 'konzentration', 'fokus'],
  },
  {
    id: 'tools:budget',
    tab: 'Tools',
    subview: 'budget',
    label: 'Budget-Tracker',
    desc: 'Einnahmen, Ausgaben und Monatslimit 100 % lokal im Blick.',
    color: 'up',
    aliases: ['budget', 'ausgaben', 'einnahmen', 'taschengeld', 'geld', 'finanzen', 'monatsbudget'],
  },
  {
    id: 'tools:converter',
    tab: 'Tools',
    subview: 'converter',
    label: 'Umrechner',
    desc: 'Rabatt & Trinkgeld, Einheiten und Noten-Punkte blitzschnell umrechnen.',
    color: 'accent',
    aliases: ['umrechner', 'einheiten', 'rabatt', 'trinkgeld', 'notenpunkte', 'konverter'],
  },
  // School
  {
    id: 'school:homework',
    tab: 'School',
    subview: 'homework',
    label: 'Hausaufgaben',
    desc: 'Alle offenen und erledigten Hausaufgaben nach Fach.',
    color: 'warn',
    aliases: ['hausaufgabe', 'hausaufgaben', 'ha', 'hue', 'schule', 'school'],
  },
  {
    id: 'school:exams',
    tab: 'School',
    subview: 'exams',
    label: 'Prüfungen',
    desc: 'Bevorstehende Schularbeiten, Tests und dein Lernfortschritt.',
    color: 'down',
    aliases: ['pruefung', 'pruefungen', 'schularbeit', 'schularbeiten', 'klausur', 'klausuren', 'test', 'tests'],
  },
  {
    id: 'school:learn',
    tab: 'School',
    subview: 'learn',
    label: 'Lern-Werkstatt',
    desc: 'Quiz, aktive Wiederholung und Lernmodus für deine Fächer.',
    color: 'accent',
    aliases: ['lernwerkstatt', 'lern werkstatt', 'quiz', 'lernstudio', 'lernen', 'ueben'],
  },
  {
    id: 'school:grades',
    tab: 'School',
    subview: 'grades',
    label: 'Noten',
    desc: 'Deine Notenübersicht, Fächerschnitte und Zielnoten-Rechner.',
    color: 'accent',
    aliases: ['note', 'noten', 'notenrechner', 'notenschnitt', 'zeugnis', 'durchschnitt'],
  },
  {
    id: 'school:cards',
    tab: 'School',
    subview: 'cards',
    label: 'Lernkarten',
    desc: 'Karteikarten mit Wiederholungssystem nach Fach.',
    color: 'up',
    aliases: ['lernkarte', 'lernkarten', 'karteikarten', 'flashcards', 'karten'],
  },
  {
    id: 'school:lexicon',
    tab: 'School',
    subview: 'lexicon',
    label: 'Börsen-Lexikon',
    desc: 'Wichtige Finanz- und Börsenbegriffe kurz erklärt.',
    color: 'accent',
    aliases: ['lexikon', 'boersenlexikon', 'boersen lexikon', 'begriffe', 'glossar'],
  },
  // Library
  {
    id: 'library:tasks',
    tab: 'Library',
    subview: 'tasks',
    label: 'Aufgabenliste',
    desc: 'Alle Aufgaben mit Filter, Priorität und Fälligkeitsdatum.',
    color: 'accent',
    aliases: ['aufgaben', 'aufgabenliste', 'todos', 'to do', 'todo', 'task', 'tasks', 'bibliothek'],
  },
  {
    id: 'library:calendar',
    tab: 'Library',
    subview: 'calendar',
    calView: 'month',
    label: 'Kalender',
    desc: 'Monats- und Wochenansicht mit Terminen, Prüfungen und Hausaufgaben.',
    color: 'accent',
    aliases: ['kalender', 'calendar', 'termine', 'terminkalender', 'monatsansicht', 'wochenansicht'],
  },
  {
    id: 'library:timetable',
    tab: 'Library',
    subview: 'calendar',
    calView: 'plan',
    label: 'Stundenplan',
    desc: 'Dein Live-Stundenplan von Montag bis Freitag.',
    color: 'accent',
    aliases: ['stundenplan', 'unterricht', 'faecherplan', 'schulplan', 'timetable'],
  },
  {
    id: 'library:notes',
    tab: 'Library',
    subview: 'notes',
    label: 'Notizen',
    desc: 'Deine persönlichen Notizen mit Suche und Pin-Funktion.',
    color: 'accent',
    aliases: ['notiz', 'notizen', 'notes', 'mitschriften'],
  },
  {
    id: 'library:backup',
    tab: 'Library',
    subview: 'tasks',
    label: 'Backup & Daten',
    desc: 'Exportiere oder importiere deine lokalen Profildaten als JSON.',
    color: 'warn',
    aliases: ['backup', 'export', 'import', 'daten sichern', 'datensicherung'],
  },
  // Music
  {
    id: 'music:player',
    tab: 'Music',
    label: 'Musik-Player',
    desc: 'Dein privater MP3-Player mit Ordnern und Fokus-Sounds.',
    color: 'accent',
    aliases: ['musik', 'music', 'mp3', 'player', 'musikplayer', 'mp3 player', 'lieder', 'songs', 'playlists', 'ordner'],
  },
]

function findBestTarget(text: string): TargetEntry | null {
  const q = normTight(text)
  if (!q) return null
  let best: { entry: TargetEntry; score: number } | null = null
  for (const entry of TARGET_CATALOG) {
    for (const rawAlias of entry.aliases) {
      const a = normTight(rawAlias)
      if (!a) continue
      let score = 0
      if (q === a) score = 100 + a.length
      else if (new RegExp(`(^|\\s)${escapeRegex(a)}(\\s|$)`).test(q)) score = 60 + a.length
      else if (a.length >= 5 && q.includes(a)) score = 35 + a.length
      if (score > 0 && (!best || score > best.score)) {
        best = { entry, score }
      }
    }
  }
  return best?.entry ?? null
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasExplicitAiRequest(q: string): boolean {
  return (
    q.startsWith('/ai ') ||
    /^(frag|frage) (mal )?(die )?(ki|optimus)\b/.test(q) ||
    /\b(programmier|code mir|erstelle (mir )?ein widget|baue (mir )?ein widget|schreib (mir )?einen aufsatz|uebersetz|gedicht|geschichte schreiben)\b/.test(q)
  )
}

function matchSubject(q: string, subjects: string[]): string | null {
  for (const s of subjects) {
    const ns = normTight(s)
    if (ns && new RegExp(`(^|\\s)${escapeRegex(ns)}(\\s|$)`).test(q)) return s
  }
  if (/\bmathematik\b/.test(q)) return 'Mathe'
  if (/\binfo\b/.test(q)) return 'Informatik'
  if (/\bbio\b/.test(q)) return 'Biologie'
  if (/\bgeschi\b/.test(q)) return 'Geschichte'
  return null
}

function extractAfterKeywords(raw: string, regex: RegExp): string {
  const m = raw.match(regex)
  if (!m) return ''
  return raw.slice((m.index ?? 0) + m[0].length).replace(/^[:\s-]+/, '').replace(/[.!?]+$/, '').trim()
}

function describeTimetableForDay(timetable: TimetableLesson[], day: WeekdayNum, label: string): string {
  const lessons = timetable
    .filter((l) => l.day === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  if (!lessons.length) return `Für ${label} ist im Stundenplan noch nichts eingetragen.`
  const lines = lessons.map((l) => `${l.startTime}–${l.endTime}: ${l.subject}${l.room ? ` (${l.room})` : ''}`)
  return `Stundenplan für ${label}:\n${lines.join('\n')}`
}

function parseWeekday(q: string): WeekdayNum | null {
  if (/\bmontag\b/.test(q)) return 1
  if (/\bdienstag\b/.test(q)) return 2
  if (/\bmittwoch\b/.test(q)) return 3
  if (/\bdonnerstag\b/.test(q)) return 4
  if (/\bfreitag\b/.test(q)) return 5
  return null
}

export function runLocalAssistant(rawInput: string, ctx: LocalAssistantContext): LocalAssistantResult {
  const raw = rawInput.trim()
  if (!raw) return { handled: true, skipOpenPanel: true }

  const q = normTight(raw)

  // Explizit an die KI weitergeben
  if (hasExplicitAiRequest(norm(raw))) {
    return { handled: false }
  }

  /* ---- 1. Highlights löschen / Sprache stoppen / Schließen ---- */
  if (/\b(highlight|highlights|markierung|markierungen)\s*(weg|loeschen|entfernen|aus|stopp|stoppen|beenden|zuruecksetzen)\b/.test(q) || /^(entferne|loesch|stopp)\s*(die\s*)?(highlights|markierungen)$/.test(q)) {
    ctx.clearHighlights()
    return { handled: true, reply: 'Highlights entfernt.', speak: 'Highlights entfernt.', actions: ['Highlights ausgeblendet'] }
  }
  if (/^(ruhe|still|leise|stopp vorlesen|nicht vorlesen|halt die klappe)$/.test(q)) {
    ctx.stopVoice()
    return { handled: true, reply: 'Okay, ich bin leise.', actions: ['Sprachausgabe gestoppt'] }
  }
  if (/^(schliess|schliessen|schliess dich|zu machen|zumachen|fenster schliessen|tschau|tschuess|ciao)$/.test(q)) {
    ctx.stopVoice()
    ctx.closeAssistant()
    return { handled: true, reply: 'Bis gleich!', actions: ['Assistent geschlossen'] }
  }

  /* ---- 2. Direkte lokale Aktionen ---- */
  // Fokus-Sperre (Bildschirm komplett sperren)
  if (/\b(bildschirm|handy|display|app)\s*(komplett\s*)?(sperr|sperren|blockier|lock)\b/.test(q) || /\b(fokus\s*sperre|fokussperre|sperr\s*modus|sperrmodus)\b/.test(q)) {
    ctx.lockFocus()
    return {
      handled: true,
      reply: 'Fokus-Sperre aktiviert. Zum vorzeitigen Beenden den Button 3 Sekunden halten.',
      speak: 'Fokus-Sperre aktiviert. Viel Erfolg!',
      actions: ['Fokus-Sperre aktiv'],
      skipOpenPanel: true,
    }
  }

  // Widgets & Benachrichtigungen öffnen
  if (/\b(widget|widgets)\b/.test(q) && !/\b(programmier|baue|erstell.*eigen)\b/.test(q)) {
    ctx.openWidgets()
    return { handled: true, reply: 'Widget-Einstellungen geöffnet.', speak: 'Hier kannst du deine Widgets anpassen.', actions: ['Widgets geöffnet'] }
  }
  if (/\b(benachrichtigung|benachrichtigungen|erinnerung|erinnerungen|mitteilung|mitteilungen)\b/.test(q)) {
    ctx.openNotifications()
    return { handled: true, reply: 'Benachrichtigungs-Einstellungen geöffnet.', speak: 'Hier kannst du deine Handy-Benachrichtigungen einstellen.', actions: ['Benachrichtigungen geöffnet'] }
  }

  // Fokus-Timer steuern
  const timerStartMatch = q.match(/\b(\d{1,3})\s*(min|minuten|minute)\b/)
  if (/\b(timer|pomodoro|fokus)\b/.test(q) && /\b(start|starten|starte|los|beginne|lauf)\b/.test(q)) {
    const mins = timerStartMatch ? Math.max(1, Math.min(180, Number(timerStartMatch[1]))) : undefined
    ctx.startTimer(mins)
    ctx.highlight({ tab: 'Tools', subview: 'focus', items: [{ target: 'tools:focus', label: 'Fokus-Timer', color: 'accent' }] })
    const txt = mins ? `Fokus-Timer für ${mins} Minuten gestartet.` : 'Fokus-Timer gestartet.'
    return { handled: true, reply: txt, speak: txt, actions: [txt] }
  }
  if (/\b(timer|pomodoro|fokus)\b/.test(q) && /\b(pause|pausier|pausiere|stopp|stoppe|halt|anhalten)\b/.test(q)) {
    ctx.pauseTimer()
    return { handled: true, reply: 'Fokus-Timer pausiert.', speak: 'Fokus-Timer pausiert.', actions: ['Timer pausiert'] }
  }
  if (/\b(timer|pomodoro|fokus)\b/.test(q) && /\b(reset|zuruecksetzen|neu starten|null)\b/.test(q)) {
    ctx.resetTimer()
    return { handled: true, reply: 'Fokus-Timer zurückgesetzt.', speak: 'Timer zurückgesetzt.', actions: ['Timer zurückgesetzt'] }
  }

  // Musik & Fokus-Sounds steuern
  if (/\b(naechst|next|skip|ueberspring)\w*\s*(song|lied|titel|track)\b/.test(q) || q === 'weiter' || q === 'next song' || q === 'skip') {
    ctx.musicNext()
    return { handled: true, reply: 'Nächster Titel.', speak: 'Nächster Titel.', actions: ['Nächster Song'] }
  }
  if (/\b(vorherig|letzter|letztes|zurueck)\w*\s*(song|lied|titel|track)\b/.test(q) || q === 'previous') {
    ctx.musicPrev()
    return { handled: true, reply: 'Vorheriger Titel.', speak: 'Vorheriger Titel.', actions: ['Vorheriger Song'] }
  }
  if (/\b(shuffle|zufall|zufallswiedergabe)\b/.test(q)) {
    ctx.musicToggleShuffle()
    return { handled: true, reply: 'Shuffle umgeschaltet.', speak: 'Shuffle umgeschaltet.', actions: ['Shuffle umgeschaltet'] }
  }
  if (/\b(fokus\s*sound|regen\s*sound|regen|lofi|lo fi|brown noise|white noise)\b/.test(q)) {
    if (/\b(aus|stopp|stoppen|beenden)\b/.test(q)) {
      ctx.playFocusSound('off')
      return { handled: true, reply: 'Fokus-Sound gestoppt.', speak: 'Fokus-Sound gestoppt.', actions: ['Fokus-Sound aus'] }
    }
    if (q.includes('regen')) {
      ctx.playFocusSound('rain')
      return { handled: true, reply: 'Regen-Sound gestartet.', speak: 'Regen-Sound läuft.', actions: ['Regen-Sound an'] }
    }
    if (q.includes('lofi') || q.includes('lo fi')) {
      ctx.playFocusSound('lofi')
      return { handled: true, reply: 'Lo-Fi Pad gestartet.', speak: 'Lo-Fi Sound läuft.', actions: ['Lo-Fi an'] }
    }
    if (q.includes('brown')) {
      ctx.playFocusSound('brown')
      return { handled: true, reply: 'Brown Noise gestartet.', speak: 'Brown Noise läuft.', actions: ['Brown Noise an'] }
    }
    if (q.includes('white')) {
      ctx.playFocusSound('white')
      return { handled: true, reply: 'White Noise gestartet.', speak: 'White Noise läuft.', actions: ['White Noise an'] }
    }
  }
  if (/\b(musik|song|lied|player)\b/.test(q) && /\b(pause|pausier|pausiere|stopp|stoppe|aus|anhalten)\b/.test(q)) {
    if (q.includes('stopp') || q.includes('aus')) ctx.musicStop()
    else ctx.musicPause()
    return { handled: true, reply: 'Musik pausiert.', speak: 'Musik pausiert.', actions: ['Musik pausiert'] }
  }
  if (/\b(spiel|spiele|abspielen|start|starte|weiter)\b/.test(q) && /\b(musik|song|lied|mp3|player)\b/.test(q)) {
    ctx.musicPlay()
    return { handled: true, reply: ctx.currentTrack ? `Spiele „${ctx.currentTrack.title}“.` : 'Musik gestartet.', speak: 'Musik läuft.', actions: ['Musik gestartet'] }
  }

  // Aufgabe anlegen
  if (/^(erstelle|neue|leg|lege|fuege|add|mach)\s+(eine\s+|mir\s+eine\s+)?aufgabe\b/.test(q) || /^aufgabe\s+(anlegen|erstellen|hinzufuegen)\b/.test(q)) {
    const title = extractAfterKeywords(raw, /(?:aufgabe(?:\s+(?:anlegen|erstellen|hinzufügen|hinzufuegen))?)/i)
    if (!title) {
      ctx.openQuickCapture('task')
      return { handled: true, reply: 'Ich habe dir das Formular für eine neue Aufgabe geöffnet.', speak: 'Welche Aufgabe möchtest du anlegen?', actions: ['Aufgaben-Dialog geöffnet'] }
    }
    const prio: Priority = /\b(wichtig|dringend|hoch)\b/.test(q) ? 'high' : /\b(niedrig|spaeter)\b/.test(q) ? 'low' : 'mid'
    const due = /\bmorgen\b/.test(q) ? addDaysYmd(1) : /\bheute\b/.test(q) ? localYmd() : undefined
    ctx.addTask(title, prio, due)
    ctx.highlight({ tab: 'Library', subview: 'tasks', items: [{ target: `task:${title}`, label: 'Neue Aufgabe', color: 'up' }] })
    return { handled: true, reply: `Aufgabe „${title}“ lokal angelegt.`, speak: `Aufgabe ${title} gespeichert.`, actions: [`Aufgabe: ${title}`] }
  }

  // Hausaufgabe anlegen
  if (/^(erstelle|neue|leg|lege|fuege|add)\s+(eine\s+)?hausaufgabe\b/.test(q) || /^hausaufgabe\s+(anlegen|erstellen|hinzufuegen)\b/.test(q)) {
    const body = extractAfterKeywords(raw, /(?:hausaufgabe(?:\s+(?:anlegen|erstellen|hinzufügen|hinzufuegen))?)/i)
    if (!body) {
      ctx.openQuickCapture('homework')
      return { handled: true, reply: 'Ich habe dir das Formular für eine neue Hausaufgabe geöffnet.', speak: 'Welche Hausaufgabe soll ich eintragen?', actions: ['HA-Dialog geöffnet'] }
    }
    const subj = matchSubject(normTight(body), ctx.subjects) ?? 'Sonstiges'
    const due = /\bmorgen\b/.test(q) ? addDaysYmd(1) : /\bheute\b/.test(q) ? localYmd() : undefined
    ctx.addHomework(body, subj, due)
    ctx.highlight({ tab: 'School', subview: 'homework', items: [{ target: 'school:homework', label: 'Hausaufgaben', color: 'warn' }] })
    return { handled: true, reply: `Hausaufgabe „${body}“ (${subj}) gespeichert.`, speak: `Hausaufgabe in ${subj} gespeichert.`, actions: [`HA: ${body}`] }
  }

  // Notiz anlegen
  if (/^(erstelle|neue|leg|lege|schreib|schreibe)\s+(eine\s+)?notiz\b/.test(q) || /^notiz\s+(anlegen|erstellen|speichern)\b/.test(q)) {
    const body = extractAfterKeywords(raw, /(?:notiz(?:\s+(?:anlegen|erstellen|speichern))?)/i)
    if (!body) {
      ctx.openQuickCapture('note')
      return { handled: true, reply: 'Ich habe dir das Notiz-Formular geöffnet.', speak: 'Was soll ich notieren?', actions: ['Notiz-Dialog geöffnet'] }
    }
    const shortTitle = body.length > 36 ? body.slice(0, 34).trim() + '…' : body
    ctx.addNote(shortTitle, body)
    ctx.highlight({ tab: 'Library', subview: 'notes', items: [{ target: 'library:notes', label: 'Notizen', color: 'accent' }] })
    return { handled: true, reply: `Notiz „${shortTitle}“ gespeichert.`, speak: 'Notiz gespeichert.', actions: ['Notiz erstellt'] }
  }

  // Budget-Buchung (Ausgabe / Einnahme) per Sprache
  const budgetMatch = raw.match(/\b(ausgabe|einnahme)\s+(\d+(?:[.,]\d{1,2})?)\s*(?:euro|€|dollar|\$)?\s*(.*)$/i)
  if (budgetMatch) {
    const isOut = budgetMatch[1].toLowerCase() === 'ausgabe'
    const amount = Number(budgetMatch[2].replace(',', '.'))
    if (Number.isFinite(amount) && amount > 0) {
      const titleRaw = (budgetMatch[3] ?? '').replace(/^(für|fuer)\s+/i, '').replace(/[.!?]+$/, '').trim()
      const titleLower = titleRaw.toLowerCase()
      const category =
        /\b(doener|döner|essen|pizza|burger|kaffee|baeck|bäck|lunch|mensa|supermarkt|snack)\b/.test(titleLower) ? 'essen'
        : /\b(schule|heft|buch|stift|kopie|mensa)\b/.test(titleLower) ? 'schule'
        : /\b(kino|spiel|freizeit|bus|ticket|fitness|gym)\b/.test(titleLower) ? 'freizeit'
        : /\b(handy|kabel|app|technik|laptop|kopfhoerer|kopfhörer)\b/.test(titleLower) ? 'technik'
        : /\b(spar|etf|ruecklage|rücklage)\b/.test(titleLower) ? 'sparen'
        : 'sonstiges'
      const title = titleRaw || (isOut ? 'Ausgabe' : 'Einnahme')
      ctx.addBudgetEntry({ type: isOut ? 'out' : 'in', amount: Math.round(amount * 100) / 100, title, category })
      ctx.highlight({ tab: 'Tools', subview: 'budget', items: [{ target: 'tools:budget', label: 'Budget-Tracker', color: isOut ? 'warn' : 'up' }] })
      const amtStr = `${amount.toFixed(2).replace('.', ',')} ${ctx.currencySymbol}`
      const msg = `${isOut ? 'Ausgabe' : 'Einnahme'} ${amtStr} („${title}“) eingetragen.`
      return { handled: true, reply: msg, speak: msg, actions: [msg] }
    }
  }

  // Wasser-Tracker per Sprache
  if (/\b(wasser\s+getrunken|glas\s+wasser|trinke?\s+wasser|\+?\s*250\s*ml|500\s*ml\s*wasser|\d{2,4}\s*ml\s*wasser)\b/.test(q)) {
    const mlMatch = q.match(/\b(\d{2,4})\s*ml\b/)
    const ml = mlMatch ? Math.max(50, Math.min(2000, Number(mlMatch[1]))) : 250
    ctx.addWater(ml)
    const total = ctx.waterMl + ml
    const msg = `+${ml} ml Wasser gespeichert. Heute: ${total} / ${ctx.waterGoalMl} ml.`
    return { handled: true, reply: msg, speak: msg, actions: [`+${ml} ml Wasser`] }
  }

  // System-Aktionen (Einstellungen / Profile / Suche / Befehle / Schnell anlegen)
  if (/\b(schnell anlegen|neuer eintrag|quick capture)\b/.test(q)) {
    ctx.openQuickCapture('task')
    return { handled: true, reply: 'Schnell-Anlegen geöffnet.', speak: 'Was möchtest du anlegen?', actions: ['Dialog geöffnet'] }
  }
  if (/\b(profil wechseln|profile oeffnen|mein profil|benutzer wechseln|konto wechseln)\b/.test(q)) {
    ctx.openProfiles()
    return { handled: true, reply: 'Profil-Auswahl geöffnet.', speak: 'Profil-Auswahl geöffnet.', actions: ['Profile geöffnet'] }
  }
  if (/\b(befehle|command palette|befehlspalette)\b/.test(q)) {
    ctx.openPalette()
    return { handled: true, reply: 'Befehlspalette geöffnet.', actions: ['Palette geöffnet'] }
  }
  if (/\b(einstellungen|settings|design optionen)\b/.test(q) && !/\bapi\b/.test(q)) {
    ctx.openSettings()
    return { handled: true, reply: 'Einstellungen geöffnet.', speak: 'Einstellungen geöffnet.', actions: ['Einstellungen geöffnet'] }
  }
  if (/\b(suche oeffnen|global suche|suchseite)\b/.test(q)) {
    ctx.navigate('Search')
    return { handled: true, reply: 'Suche geöffnet.', speak: 'Suche geöffnet.', actions: ['Tab: Suche'] }
  }
  if (/\b(fx|effekt|effekte|animation|animationen)\b/.test(q) && /\b(leicht|lite|ruhig|calm|voll|full)\b/.test(q)) {
    const mode = q.includes('voll') || q.includes('full') ? 'full' : q.includes('ruhig') || q.includes('calm') ? 'calm' : 'lite'
    ctx.setFx(mode)
    return { handled: true, reply: `Effekt-Modus auf „${mode === 'lite' ? 'Leicht' : mode === 'calm' ? 'Ruhig' : 'Voll'}“ gesetzt.`, actions: [`FX: ${mode}`] }
  }
  if (/\b(haptik|vibration)\b/.test(q) && /\b(an|ein|aus|aktivier|deaktivier)\b/.test(q)) {
    const on = !/\b(aus|deaktivier)/.test(q)
    ctx.setHaptics(on)
    return { handled: true, reply: `Haptisches Feedback ${on ? 'aktiviert' : 'deaktiviert'}.`, actions: [`Haptik ${on ? 'an' : 'aus'}`] }
  }

  /* ---- 3. Begrüßung & Hilfe ---- */
  if (/^(hallo|hi|hey|servus|moin|guten tag|guten morgen|guten abend|na|yo|hey optimus|hi optimus|hallo optimus|optimus)$/.test(q)) {
    const open = ctx.tasks.filter((t) => !t.done).length
    const reply = `Hey! Ich bin Optimus. Du hast aktuell ${open} offene ${open === 1 ? 'Aufgabe' : 'Aufgaben'}. Frag mich z. B. „Was steht heute an?“, „Zeig mir den Stundenplan“ oder „Fokus-Sperre starten“.`
    return { handled: true, reply, speak: `Ja? Du hast ${open} offene Aufgaben. Wobei kann ich dir helfen?` }
  }
  if (/\b(danke|dankeschoen|super|top|cool|perfekt|nice)\b/.test(q) && q.split(' ').length <= 3) {
    return { handled: true, reply: 'Gerne! Sag einfach „Hey Optimus“, wenn du etwas brauchst.', speak: 'Gerne!' }
  }
  if (/\b(was kannst du|hilfe|befehle|funktionen|wer bist du|wie heisst du)\b/.test(q) && q.split(' ').length <= 8) {
    const reply =
      'Ich bin Optimus, dein persönlicher Assistent im Dashboard:\n' +
      '• Öffnen & Markieren: „Zeig mir den Sparplan“, „Wo sind meine Noten?“, „Markiere meine wichtigsten Aufgaben“\n' +
      '• Live-Daten: „Was steht heute an?“, „Welche Stunde habe ich jetzt?“, „Wie ist mein Notenschnitt?“, „Wie steht mein Portfolio?“\n' +
      '• Steuerung: „Fokus-Sperre starten“, „Starte 25 Minuten Fokus“, „Neue Aufgabe …“, „Nächster Song“, „Regen-Sound an“\n' +
      '• Extras: „Widgets anpassen“, „Benachrichtigungen“, „Was ist ein KGV?“'
    return { handled: true, reply, speak: 'Ich bin Optimus. Ich kann Bereiche öffnen, Sachen markieren, deinen Stundenplan vorlesen, den Bildschirm im Fokus sperren, Musik steuern und allgemeine Fragen beantworten.' }
  }

  /* ---- 4. Spezifische Live-Daten-Fragen (0 Tokens) ---- */
  // Dynamische Highlights für konkrete Aufgaben / Notizen / Aktien
  const isNavOrHighlight = /\b(zeig|zeige|wo ist|wo sind|wo finde|oeffne|mach auf|geh zu|gehe zu|spring|navigier|highlight|highlighte|markier|markiere|hervorheb|such|finde)\b/.test(q)

  if (isNavOrHighlight) {
    // Wichtigste / offene Aufgaben mehrfach highlighten
    if (/\b(wichtigst|dringend|prio|offen)\w*\s*(aufgabe|aufgaben|todo|todos)\b/.test(q)) {
      const top = ctx.tasks
        .filter((t) => !t.done)
        .sort((a, b) => (a.priority === 'high' ? 0 : a.priority === 'mid' ? 1 : 2) - (b.priority === 'high' ? 0 : b.priority === 'mid' ? 1 : 2))
        .slice(0, 4)
      if (top.length) {
        const hl: AssistantHighlightPayload = {
          tab: 'Library',
          subview: 'tasks',
          items: top.map((t) => ({ target: `task:${t.title}`, label: t.priority === 'high' ? 'Wichtig' : 'Offen', color: t.priority === 'high' ? 'down' : 'accent' })),
        }
        ctx.highlight(hl)
        return {
          handled: true,
          reply: `Ich habe dir deine ${top.length} wichtigsten offenen Aufgaben markiert:\n${top.map((t) => `• ${t.title}`).join('\n')}`,
          speak: `Ich habe dir deine ${top.length} wichtigsten offenen Aufgaben markiert.`,
          highlights: hl,
          actions: [`${top.length} Aufgaben markiert`],
        }
      }
      ctx.highlight({ tab: 'Library', subview: 'tasks', items: [{ target: 'library:tasks', label: 'Aufgabenliste', color: 'up' }] })
      return { handled: true, reply: 'Du hast aktuell keine offenen Aufgaben.', speak: 'Alles erledigt, keine offenen Aufgaben.' }
    }

    // Konkrete Position / Watchlist-Aktie
    const matchedPos = ctx.positions.find((p) => new RegExp(`(^|\\s)${escapeRegex(normTight(p.symbol))}(\\s|$)`).test(q))
    if (matchedPos) {
      const pl = (matchedPos.price - matchedPos.buy) * matchedPos.shares
      const hl: AssistantHighlightPayload = {
        tab: 'Markets',
        subview: 'portfolio',
        items: [{ target: `position:${matchedPos.symbol}`, label: matchedPos.symbol, color: pl >= 0 ? 'up' : 'down' }],
      }
      ctx.highlight(hl)
      const reply = `${matchedPos.symbol}: ${matchedPos.shares} Stk. · Wert ${ctx.formatMoney(matchedPos.shares * matchedPos.price)} (${pl >= 0 ? '+' : ''}${ctx.formatMoney(pl)}).`
      return { handled: true, reply, speak: reply, highlights: hl, actions: [`Highlight: ${matchedPos.symbol}`] }
    }

    // Konkrete Aufgabe
    const matchedTask = ctx.tasks.find((t) => {
      const nt = normTight(t.title)
      return nt.length >= 4 && q.includes(nt)
    })
    if (matchedTask) {
      const hl: AssistantHighlightPayload = {
        tab: 'Library',
        subview: 'tasks',
        items: [{ target: `task:${matchedTask.title}`, label: matchedTask.title, color: 'accent' }],
      }
      ctx.highlight(hl)
      return { handled: true, reply: `Ich habe „${matchedTask.title}“ in deinen Aufgaben markiert.`, speak: `Aufgabe ${matchedTask.title} markiert.`, highlights: hl }
    }

    // Konkrete Notiz
    const matchedNote = ctx.notes.find((n) => {
      const nn = normTight(n.title)
      return nn.length >= 4 && q.includes(nn)
    })
    if (matchedNote) {
      const hl: AssistantHighlightPayload = {
        tab: 'Library',
        subview: 'notes',
        items: [{ target: `note:${matchedNote.title}`, label: matchedNote.title, color: 'accent' }],
      }
      ctx.highlight(hl)
      return { handled: true, reply: `Ich habe die Notiz „${matchedNote.title}“ markiert.`, speak: `Notiz ${matchedNote.title} markiert.`, highlights: hl }
    }
  }

  // Überblick / Tagesbriefing
  if (/\b(ueberblick|zusammenfassung|was steht heute an|was habe ich heute|was sollte ich heute|was soll ich zuerst|status)\b/.test(q) && !/\b(portfolio|depot|musik|fokus)\b/.test(q)) {
    const today = localYmd()
    const openTasks = ctx.tasks.filter((t) => !t.done)
    const overdue = openTasks.filter((t) => t.due && t.due < today).length
    const openHw = ctx.homework.filter((h) => !h.done).length
    const nextExam = ctx.exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0]
    const todayEvents = ctx.calendarEvents.filter((e) => e.date === today)
    const g = new Date().getDay()
    const hhmm = `${pad2(new Date().getHours())}:${pad2(new Date().getMinutes())}`
    const todayLessons = g >= 1 && g <= 5 ? ctx.timetable.filter((l) => l.day === g).sort((a, b) => a.startTime.localeCompare(b.startTime)) : []
    const curLesson = todayLessons.find((l) => l.startTime <= hhmm && hhmm < l.endTime)
    const nextLesson = todayLessons.find((l) => l.startTime > hhmm)

    const lines = [
      `• Aufgaben: ${openTasks.length} offen${overdue ? ` (${overdue} überfällig)` : ''}`,
      `• Hausaufgaben: ${openHw} offen`,
      `• Termine heute: ${todayEvents.length}`,
    ]
    if (ctx.overallAvg !== null) lines.push(`• Notenschnitt: Ø ${fmtAvg(ctx.overallAvg)}`)
    if (nextExam) lines.push(`• Nächste Prüfung: ${nextExam.subject} – ${nextExam.title} (${formatDeDate(nextExam.date)})`)
    if (curLesson) lines.push(`• Aktuelle Stunde: ${curLesson.subject}${curLesson.room ? ` (${curLesson.room})` : ''} bis ${curLesson.endTime}`)
    else if (nextLesson) lines.push(`• Nächste Stunde: ${nextLesson.subject} um ${nextLesson.startTime}`)
    if (ctx.positions.length) lines.push(`• Portfolio: ${ctx.formatMoney(ctx.portfolioValue)} (${ctx.portfolioPl >= 0 ? '+' : ''}${ctx.portfolioPlPct.toFixed(1)} %)`)

    ctx.navigate('Home')
    return {
      handled: true,
      reply: `Hier ist dein aktueller Überblick:\n${lines.join('\n')}`,
      speak: `Du hast ${openTasks.length} offene Aufgaben, ${openHw} offene Hausaufgaben und ${todayEvents.length} Termine heute.${nextExam ? ` Nächste Prüfung ist ${nextExam.subject}.` : ''}`,
    }
  }

  // Stundenplan-Fragen
  if (/\b(stundenplan|welche stunde|naechste stunde|aktuelle stunde|was habe ich jetzt|unterricht heute|unterricht morgen|schultag)\b/.test(q) || (parseWeekday(q) !== null && /\b(stunde|stunden|unterricht|plan|schule|faecher)\b/.test(q))) {
    const specificDay = parseWeekday(q)
    const d = new Date()
    const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
    const hl: AssistantHighlightPayload = {
      tab: 'Library',
      subview: 'calendar',
      calView: 'plan',
      items: [{ target: 'library:calendar', label: 'Stundenplan', color: 'accent' }],
    }
    ctx.highlight(hl)

    if (specificDay) {
      const reply = describeTimetableForDay(ctx.timetable, specificDay, WEEKDAY_NAMES[specificDay])
      return { handled: true, reply, speak: reply.replace(/\n/g, '. '), highlights: hl }
    }
    if (q.includes('morgen')) {
      const tm = new Date()
      tm.setDate(tm.getDate() + 1)
      const g = tm.getDay()
      if (g < 1 || g > 5) return { handled: true, reply: 'Morgen ist Wochenende — keine Stunden im Plan.', speak: 'Morgen ist Wochenende.', highlights: hl }
      const reply = describeTimetableForDay(ctx.timetable, g as WeekdayNum, `morgen (${WEEKDAY_NAMES[g as WeekdayNum]})`)
      return { handled: true, reply, speak: reply.replace(/\n/g, '. '), highlights: hl }
    }
    const g = d.getDay()
    if (g < 1 || g > 5) {
      return { handled: true, reply: 'Heute ist Wochenende — schulfrei!', speak: 'Heute ist Wochenende, schulfrei!', highlights: hl }
    }
    const lessons = ctx.timetable.filter((l) => l.day === g).sort((a, b) => a.startTime.localeCompare(b.startTime))
    if (!lessons.length) {
      return { handled: true, reply: `Für ${WEEKDAY_NAMES[g as WeekdayNum]} sind noch keine Stunden eingetragen. Ich habe dir den Stundenplan geöffnet.`, speak: 'Für heute sind noch keine Stunden eingetragen.', highlights: hl }
    }
    if (/\b(jetzt|gerade|aktuell|naechste)\b/.test(q)) {
      const cur = lessons.find((l) => l.startTime <= hhmm && hhmm < l.endTime)
      const next = lessons.find((l) => l.startTime > hhmm)
      if (cur) {
        const reply = `Jetzt hast du ${cur.subject}${cur.room ? ` in Raum ${cur.room}` : ''} (${cur.startTime}–${cur.endTime})${next ? `. Danach: ${next.subject} um ${next.startTime}` : ''}.`
        return { handled: true, reply, speak: reply, highlights: hl }
      }
      if (next) {
        const reply = `Deine nächste Stunde ist ${next.subject}${next.room ? ` in Raum ${next.room}` : ''} ab ${next.startTime} Uhr.`
        return { handled: true, reply, speak: reply, highlights: hl }
      }
      return { handled: true, reply: 'Für heute sind alle Stunden schon vorbei!', speak: 'Für heute sind alle Stunden vorbei!', highlights: hl }
    }
    const reply = describeTimetableForDay(ctx.timetable, g as WeekdayNum, `heute (${WEEKDAY_NAMES[g as WeekdayNum]})`)
    return { handled: true, reply, speak: reply.replace(/\n/g, '. '), highlights: hl }
  }

  // Aufgaben-Fragen
  if (/\b(welche aufgaben|wie viele aufgaben|offene aufgaben|ueberfaellige aufgaben|wichtigste aufgabe|was ist noch offen)\b/.test(q) && !isNavOrHighlight) {
    const today = localYmd()
    const open = ctx.tasks.filter((t) => !t.done)
    const overdue = open.filter((t) => t.due && t.due < today)
    const hl: AssistantHighlightPayload = {
      tab: 'Library',
      subview: 'tasks',
      items: [{ target: 'library:tasks', label: 'Aufgabenliste', color: 'accent' }],
    }
    ctx.highlight(hl)
    if (!open.length) return { handled: true, reply: 'Du hast keine offenen Aufgaben — stark!', speak: 'Du hast keine offenen Aufgaben.', highlights: hl }
    const list = open.slice(0, 5).map((t) => `• ${t.title}${t.due ? ` (${formatDeDate(t.due)})` : ''}`)
    const reply = `Du hast ${open.length} offene ${open.length === 1 ? 'Aufgabe' : 'Aufgaben'}${overdue.length ? ` (${overdue.length} überfällig)` : ''}:\n${list.join('\n')}`
    return { handled: true, reply, speak: `Du hast ${open.length} offene Aufgaben. Als Nächstes: ${open[0].title}.`, highlights: hl }
  }

  // Hausaufgaben-Fragen
  if (/\b(welche hausaufgaben|wie viele hausaufgaben|offene hausaufgaben|was fuer hausaufgaben|hausaufgaben heute)\b/.test(q)) {
    const open = ctx.homework.filter((h) => !h.done)
    const hl: AssistantHighlightPayload = {
      tab: 'School',
      subview: 'homework',
      items: [{ target: 'school:homework', label: 'Hausaufgaben', color: 'warn' }],
    }
    ctx.highlight(hl)
    if (!open.length) return { handled: true, reply: 'Alle Hausaufgaben sind erledigt!', speak: 'Alle Hausaufgaben erledigt.', highlights: hl }
    const list = open.slice(0, 5).map((h) => `• ${h.subject}: ${h.title}${h.due ? ` (bis ${formatDeDate(h.due)})` : ''}`)
    return { handled: true, reply: `${open.length} offene Hausaufgaben:\n${list.join('\n')}`, speak: `Du hast ${open.length} offene Hausaufgaben.`, highlights: hl }
  }

  // Prüfungen-Fragen
  if (/\b(naechste pruefung|welche pruefungen|wann ist.*(pruefung|schularbeit|test|klausur)|wie viele pruefungen)\b/.test(q)) {
    const today = localYmd()
    const up = ctx.exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))
    const hl: AssistantHighlightPayload = {
      tab: 'School',
      subview: 'exams',
      items: [{ target: 'school:exams', label: 'Prüfungen', color: 'down' }],
    }
    ctx.highlight(hl)
    if (!up.length) return { handled: true, reply: 'Es stehen aktuell keine Prüfungen an.', speak: 'Keine anstehenden Prüfungen.', highlights: hl }
    const list = up.slice(0, 4).map((e) => `• ${formatDeDate(e.date)} – ${e.subject}: ${e.title}`)
    return { handled: true, reply: `Anstehende Prüfungen:\n${list.join('\n')}`, speak: `Die nächste Prüfung ist ${up[0].subject}, ${up[0].title}, am ${formatDeDate(up[0].date)}.`, highlights: hl }
  }

  // Notenschnitt & Noten-Fragen
  if (/\b(notenschnitt|mein schnitt|meine noten|wie stehe ich in|durchschnitt|schnitt in)\b/.test(q)) {
    const subj = matchSubject(q, ctx.subjects)
    const hl: AssistantHighlightPayload = {
      tab: 'School',
      subview: 'grades',
      items: [{ target: 'school:grades', label: 'Noten', color: 'accent' }],
    }
    ctx.highlight(hl)
    if (subj) {
      const s = ctx.subjectAverages.find((x) => x.subject === subj)
      if (!s) return { handled: true, reply: `Für ${subj} sind noch keine Noten eingetragen.`, speak: `In ${subj} gibt es noch keine Noten.`, highlights: hl }
      return { handled: true, reply: `Dein Schnitt in ${subj}: Ø ${fmtAvg(s.avg)} (${s.count} ${s.count === 1 ? 'Note' : 'Noten'}).`, speak: `Dein Schnitt in ${subj} ist ${fmtAvg(s.avg)}.`, highlights: hl }
    }
    if (ctx.overallAvg === null) {
      return { handled: true, reply: 'Es sind noch keine Noten eingetragen. Ich habe dir den Notenbereich markiert.', speak: 'Noch keine Noten eingetragen.', highlights: hl }
    }
    const lines = ctx.subjectAverages.slice(0, 6).map((x) => `• ${x.subject}: Ø ${fmtAvg(x.avg)}`)
    return {
      handled: true,
      reply: `Dein Gesamtschnitt liegt bei Ø ${fmtAvg(ctx.overallAvg)}.\n${lines.join('\n')}`,
      speak: `Dein Gesamtschnitt ist ${fmtAvg(ctx.overallAvg)}.`,
      highlights: hl,
    }
  }

  // Lernkarten-Fragen
  if (/\b(wie viele lernkarten|faellige karten|karteikarten status|lernkarten status)\b/.test(q)) {
    const due = ctx.cards.filter((c) => !c.dueAt || c.dueAt <= Date.now()).length
    const hl: AssistantHighlightPayload = {
      tab: 'School',
      subview: 'cards',
      items: [{ target: 'school:cards', label: 'Lernkarten', color: 'up' }],
    }
    ctx.highlight(hl)
    return {
      handled: true,
      reply: `Du hast ${ctx.cards.length} Lernkarten insgesamt, davon sind ${due} fällig.`,
      speak: `${due} von ${ctx.cards.length} Lernkarten sind fällig.`,
      highlights: hl,
    }
  }

  // Kalender / Termine-Fragen
  if (/\b(termine heute|termine morgen|naechster termin|was ist im kalender|welche termine|wie viele termine)\b/.test(q)) {
    const today = localYmd()
    const tomorrow = addDaysYmd(1)
    const targetDay = q.includes('morgen') ? tomorrow : q.includes('heute') ? today : null
    const hl: AssistantHighlightPayload = {
      tab: 'Library',
      subview: 'calendar',
      calView: 'month',
      items: [{ target: 'library:calendar', label: 'Kalender', color: 'accent' }],
    }
    ctx.highlight(hl)
    const list = targetDay
      ? ctx.calendarEvents.filter((e) => e.date === targetDay)
      : ctx.calendarEvents.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))
    if (!list.length) {
      const label = targetDay === tomorrow ? 'morgen' : targetDay === today ? 'heute' : 'in nächster Zeit'
      return { handled: true, reply: `Du hast ${label} keine eigenen Termine im Kalender.`, speak: `Keine Termine ${label}.`, highlights: hl }
    }
    const rows = list.slice(0, 5).map((e) => `• ${formatDeDate(e.date)}${e.startTime ? ` ${e.startTime}` : ''}: ${e.title}`)
    return { handled: true, reply: `Kalender-Termine:\n${rows.join('\n')}`, speak: `Nächster Termin: ${list[0].title}.`, highlights: hl }
  }

  // Portfolio-Status-Fragen
  if (/\b(wie steht mein portfolio|wie laeuft mein depot|depotwert|portfolio wert|wie viel gewinn|wie viel verlust|meine aktien)\b/.test(q)) {
    const hl: AssistantHighlightPayload = {
      tab: 'Markets',
      subview: 'portfolio',
      items: [{ target: 'markets:stats', label: 'Portfolio-Kennzahlen', color: ctx.portfolioPl >= 0 ? 'up' : 'down' }],
    }
    ctx.highlight(hl)
    if (!ctx.positions.length) {
      return { handled: true, reply: 'Du hast noch keine Positionen im Portfolio angelegt.', speak: 'Dein Portfolio ist noch leer.', highlights: hl }
    }
    const top = [...ctx.positions].sort((a, b) => b.shares * b.price - a.shares * a.price)[0]
    const reply =
      `Depotwert: ${ctx.formatMoney(ctx.portfolioValue)}\n` +
      `• Gesamt P/L: ${ctx.portfolioPl >= 0 ? '+' : ''}${ctx.formatMoney(ctx.portfolioPl)} (${ctx.portfolioPlPct.toFixed(1)} %)\n` +
      `• Heute: ${ctx.portfolioDay >= 0 ? '+' : ''}${ctx.formatMoney(ctx.portfolioDay)}\n` +
      `• Größte Position: ${top.symbol} (${ctx.formatMoney(top.shares * top.price)})`
    return { handled: true, reply, speak: `Dein Depot steht bei ${ctx.formatMoney(ctx.portfolioValue)}. Gesamt ${ctx.portfolioPl >= 0 ? 'im Plus' : 'im Minus'} mit ${ctx.portfolioPlPct.toFixed(1)} Prozent.`, highlights: hl }
  }

  // Fokus-Statistik
  if (/\b(wie lange.*fokus|fokus minuten|heute gelernt|fokus status)\b/.test(q)) {
    const hl: AssistantHighlightPayload = {
      tab: 'Tools',
      subview: 'focus',
      items: [{ target: 'tools:focus', label: 'Fokus-Timer', color: 'accent' }],
    }
    ctx.highlight(hl)
    return {
      handled: true,
      reply: `Du hast heute ${ctx.focusTodayMinutes} von ${ctx.focusDailyGoal} Fokus-Minuten geschafft.`,
      speak: `Heute hast du ${ctx.focusTodayMinutes} Minuten fokussiert gearbeitet.`,
      highlights: hl,
    }
  }

  // Budget-Status (0 Tokens)
  if (/\b(wie viel budget|wie viel geld|meine ausgaben|monatsbudget|wie steht mein budget|budget status|ausgaben diesen monat)\b/.test(q)) {
    const hl: AssistantHighlightPayload = {
      tab: 'Tools',
      subview: 'budget',
      items: [{ target: 'tools:budget', label: 'Budget-Tracker', color: 'up' }],
    }
    ctx.highlight(hl)
    const net = ctx.budgetMonthIn - ctx.budgetMonthOut
    const limitLeft = ctx.budgetLimit > 0 ? ctx.budgetLimit - ctx.budgetMonthOut : null
    const fmtM = (n: number) => `${n.toFixed(2).replace('.', ',')} ${ctx.currencySymbol}`
    const reply =
      `Budget diesen Monat:\n` +
      `• Einnahmen: ${fmtM(ctx.budgetMonthIn)}\n` +
      `• Ausgaben: ${fmtM(ctx.budgetMonthOut)}\n` +
      (limitLeft !== null ? `• Limit übrig: ${fmtM(limitLeft)} (Limit ${fmtM(ctx.budgetLimit)})` : `• Bilanz: ${fmtM(net)}`)
    const speak = limitLeft !== null
      ? `Du hast diesen Monat ${fmtM(ctx.budgetMonthOut)} ausgegeben. Vom Limit sind noch ${fmtM(limitLeft)} übrig.`
      : `Diesen Monat hast du ${fmtM(ctx.budgetMonthOut)} ausgegeben und ${fmtM(ctx.budgetMonthIn)} eingenommen.`
    return { handled: true, reply, speak, highlights: hl }
  }

  // Wasser-Status (0 Tokens)
  if (/\b(wie viel wasser|wasser status|wasser heute|trinkziel)\b/.test(q)) {
    ctx.navigate('Home')
    const msg = `Heute hast du ${ctx.waterMl} von ${ctx.waterGoalMl} ml Wasser getrunken.`
    return { handled: true, reply: msg, speak: msg }
  }

  // Musik-Status
  if (/\b(was laeuft|welcher song|welches lied|was spielt)\b/.test(q)) {
    if (ctx.currentTrack && ctx.trackPlaying) {
      return { handled: true, reply: `Aktuell läuft „${ctx.currentTrack.title}“${ctx.currentTrack.artist ? ` von ${ctx.currentTrack.artist}` : ''}.`, speak: `Gerade läuft ${ctx.currentTrack.title}.` }
    }
    if (ctx.activeSoundLabel) {
      return { handled: true, reply: `Es läuft gerade der Fokus-Sound „${ctx.activeSoundLabel}“.`, speak: `Es läuft ${ctx.activeSoundLabel}.` }
    }
    return { handled: true, reply: 'Gerade läuft keine Musik.', speak: 'Gerade läuft keine Musik.' }
  }

  // Habits
  if (/\b(meine habits|wie sind meine streaks|gewohnheiten status)\b/.test(q)) {
    const hl: AssistantHighlightPayload = { tab: 'Home', items: [{ target: 'home:habits', label: 'Habits & Streaks', color: 'up' }] }
    ctx.highlight(hl)
    if (!ctx.habits.length) return { handled: true, reply: 'Noch keine Habits angelegt.', speak: 'Noch keine Habits angelegt.', highlights: hl }
    const rows = ctx.habits.slice(0, 5).map((h) => `• ${h.title}: ${h.streak} Tage`)
    return { handled: true, reply: `Deine aktuellen Streaks:\n${rows.join('\n')}`, speak: `Dein bestes Habit hat eine Serie von ${Math.max(...ctx.habits.map((h) => h.streak))} Tagen.`, highlights: hl }
  }

  // Eingebautes Börsen-Lexikon (0 Tokens!)
  if (/\b(was ist|was bedeutet|erklaer|erklaere)\b/.test(q)) {
    const lexHit = ctx.lexicon.find((entry) => {
      const t = normTight(entry.term)
      return t.length >= 2 && new RegExp(`(^|\\s)${escapeRegex(t)}(\\s|$)`).test(q)
    })
    if (lexHit) {
      const hl: AssistantHighlightPayload = {
        tab: 'School',
        subview: 'lexicon',
        items: [{ target: 'school:lexicon', label: 'Börsen-Lexikon', color: 'accent' }],
      }
      ctx.highlight(hl)
      return { handled: true, reply: `${lexHit.term} (aus deinem Lexikon):\n${lexHit.def}`, speak: `${lexHit.term}: ${lexHit.def}`, highlights: hl }
    }
  }

  /* ---- 5. Feste Dashboard-Navigation & Highlighting (0 Tokens!) ---- */
  const wordCount = q.split(' ').filter(Boolean).length
  const matchedTarget = findBestTarget(q)
  if (matchedTarget) {
    // Bei reinen Erklärfragen ohne Navigations-/Highlight-Wort (z. B. "Wie berechne ich einen Sparplan mit 5% Inflation?") -> KI fragen
    const isShortLookup = wordCount <= 3
    if (isNavOrHighlight || isShortLookup) {
      const hl: AssistantHighlightPayload = {
        tab: matchedTarget.tab,
        subview: matchedTarget.subview,
        calView: matchedTarget.calView,
        items: [{ target: matchedTarget.id, label: matchedTarget.label, color: matchedTarget.color }],
      }
      ctx.highlight(hl)
      const reply = `${matchedTarget.label}: ${matchedTarget.desc}`
      return {
        handled: true,
        reply,
        speak: `${matchedTarget.label}. ${matchedTarget.desc}`,
        highlights: hl,
        actions: [`Highlight: ${matchedTarget.label}`],
      }
    }
  }

  /* ---- 6. Alles andere geht an die echte KI (Tokens) ---- */
  return { handled: false }
}
