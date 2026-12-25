import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import './App.css'
import {
  Button,
  Checkbox,
  Dialog,
  Glass,
  Input,
  Menu,
  Modal,
  Progress,
  SegmentedControl,
  Sheet,
  Slider,
  Switch,
  TabBar,
} from 'glisse'
import type { MenuEntry } from 'glisse'
import { HouseIcon } from './icons/House'
import { SearchIcon } from './icons/SearchIcon'
import { LayersIcon } from './icons/Layers'
import SplitText from './components/SplitText'
import Silk from './components/Silk'
import { LiquidGlassDefs } from './components/LiquidGlassDefs'
import { DEFAULT_LIQUID_GLASS, TunerBackdropCanvas, type LiquidGlassSettings } from './components/LiquidGlassBackground'
import { FocusTimerPanel } from './components/FocusTimerPanel'
import { TimerStatusPill } from './components/TimerStatusPill'
import { MiniPlayer } from './components/MiniPlayer'
import { PinLockScreen } from './components/PinLockScreen'
import { ProfileModal } from './components/ProfileModal'
import { QuickCaptureModal, type CaptureKind } from './components/QuickCaptureModal'
import { FocusLockScreen } from './components/FocusLockScreen'
import { DashboardWidgets, DEFAULT_HOME_WIDGETS, WidgetManagerModal } from './components/DashboardWidgets'
import type { CalView } from './components/CalendarTab'
import { timerStore } from './store/timerStore'
import { audioStore, FOCUS_SOUNDS, useAudioState } from './store/audioStore'
import { profileStorageKey, useProfileState } from './store/profileStore'
import { setActiveMusicProfile } from './utils/musicDb'
import {
  clearWallpaperBlob,
  compressWallpaperFile,
  loadWallpaperBlob,
  saveWallpaperBlob,
  setActiveWallpaperProfile,
} from './utils/wallpaperDb'
import { GlassDatePicker, GlassSelect } from './components/GlassPickers'
import { hapticError, hapticSuccess, hapticTap, setHapticsEnabled } from './utils/haptics'
import { runLocalAssistant } from './utils/localAssistant'
import {
  consumePendingWakeCommand,
  isSpeechRecognitionSupported,
  playWakeChime,
  speakText,
  startBackgroundWakeService,
  startVoiceListening,
  startWakeWordListener,
  stopBackgroundWakeService,
  stopSpeaking,
  subscribeNativeWakeEvents,
} from './utils/voice'
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  notifyFocusDone,
  requestNotificationPermission,
  sendInstantNotification,
  syncScheduledNotifications,
} from './utils/notifications'
import {
  consumePendingWidgetAction,
  stopAndroidMediaSession,
  subscribeAndroidMediaActions,
  syncAndroidHomeWidgets,
  syncAndroidMediaSession,
} from './utils/widgetBridge'
import { addDaysYmd, daysUntilYmd, parseYmdUtc, useDebouncedStored } from './utils/storage'
import type {
  BudgetEntry,
  CalendarEvent,
  DashboardWidgetId,
  Exam,
  FocusGoal,
  FocusLog,
  Habit,
  NotificationSettings,
  PlaylistItem,
  SrsRating,
  TimetableLesson,
  WaterLog,
} from './types'

const MusicTab = lazy(() => import('./components/MusicTab'))
const CalendarTab = lazy(() => import('./components/CalendarTab'))
const LearnStudio = lazy(() => import('./components/LearnStudio'))
const BudgetTab = lazy(() => import('./components/BudgetTab'))
const ConverterTab = lazy(() => import('./components/ConverterTab'))

/* Glisse folgt sonst der Systemeinstellung. Die App ist dark-only. */
if (typeof document !== 'undefined') document.documentElement.dataset.theme = 'dark'

/* ---------- Typen ---------- */
type FxMode = 'full' | 'calm' | 'lite'
type EditorKind = 'task' | 'note' | 'position'
type TabValue = 'Home' | 'Markets' | 'Tools' | 'School' | 'Music' | 'Library' | 'Search'
type SchoolView = 'homework' | 'exams' | 'learn' | 'grades' | 'cards' | 'lexicon'
type JournalSide = 'buy' | 'sell' | 'idea'
type LibView = 'tasks' | 'calendar' | 'notes'
type MarketView = 'portfolio' | 'analysis' | 'watch' | 'journal' | 'settings'
type MarketSort = 'value' | 'pl' | 'symbol'
type ToolView = 'savings' | 'risk' | 'percent' | 'focus' | 'budget' | 'converter'
type Filter = 'all' | 'open' | 'done'
type Priority = 'high' | 'mid' | 'low'
type Currency = 'EUR' | 'USD'
type Provider = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter' | 'custom'
type AiView = 'chat' | 'studio' | 'project' | 'api'
type HiTone = 'accent' | 'up' | 'down' | 'warn'
type Mood =
  | 'idle' | 'happy' | 'sad' | 'surprised' | 'wink' | 'sleepy'
  | 'love' | 'thinking' | 'coding' | 'talking' | 'listening' | 'dizzy'

interface Task { id: string; title: string; done: boolean; priority: Priority; createdAt: number; due?: string }
interface Homework { id: string; subject: string; title: string; due?: string; done: boolean; createdAt: number }
interface Grade { id: string; subject: string; label: string; value: number; weight: number; date: number }
interface Card { id: string; subject: string; front: string; back: string; box: number; seen: number; ease?: number; interval?: number; dueAt?: number; lastRating?: SrsRating }
interface JournalEntry { id: string; symbol: string; side: JournalSide; price?: number; reason: string; date: number }
interface Note { id: string; title: string; body: string; pinned: boolean; createdAt: number }
interface Position { id: string; symbol: string; shares: number; buy: number; price: number; prev: number }
interface Watch { id: string; symbol: string; price: number; prev: number; target?: number }
interface AgentWidget {
  id: string
  title: string
  description?: string
  html: string
  css: string
  js: string
  span?: 1 | 2
  height?: number
  createdAt: number
}
interface ThemeTokens {
  accent?: string
  bg?: string
  glass?: string
  glassStrong?: string
}
interface Settings {
  currency: Currency
  apiKey: string
  lastRefresh: number
  provider?: Provider
  keys?: Partial<Record<Provider, string>>
  models?: Partial<Record<Provider, string>>
  customUrl?: string
  customUrls?: Partial<Record<Provider, string>>
  aiToolsEnabled?: boolean
  fx?: FxMode
  glassTheme?: GlassTheme
  androidWidgetStyle?: 'floating' | 'card'
  wallpaperDim?: number
  wallpaperBlur?: number
  glass?: GlassTuning
  haptics?: boolean
  voiceReply?: boolean
  wakeWord?: boolean
  wakeWordBackground?: boolean
  notifications?: NotificationSettings
  homeWidgets?: DashboardWidgetId[]
}
type GlassTheme = 'oled' | 'crystal'
type AndroidWidgetStyle = 'floating' | 'card'
interface GlassTuning extends LiquidGlassSettings {
  /** Legacy alias kept optional for older saved settings */
  bend?: number
}
interface HighlightTarget {
  target: string
  label?: string
  color?: HiTone
}
interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
  source?: 'local' | 'ai'
  actions?: string[]
  highlights?: { tab?: TabValue; subview?: string; calView?: CalView; items: HighlightTarget[] }
  error?: boolean
}
interface FileBackup { path: string; previous: string | null }

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'high', label: 'Hoch' },
  { value: 'mid', label: 'Mittel' },
  { value: 'low', label: 'Niedrig' },
]
const PRIO_ORDER: Record<Priority, number> = { high: 0, mid: 1, low: 2 }
const DEFAULT_GLASS: GlassTuning = { ...DEFAULT_LIQUID_GLASS }
const GLASS_THEME_OPTIONS: { value: GlassTheme; label: string }[] = [
  { value: 'oled', label: 'Schwarz OLED' },
  { value: 'crystal', label: 'Kristall' },
]
const ANDROID_WIDGET_STYLE_OPTIONS: { value: AndroidWidgetStyle; label: string }[] = [
  { value: 'floating', label: 'Schwebend (ohne Card)' },
  { value: 'card', label: 'Glas-Karte' },
]
const FX_OPTIONS: { value: FxMode; label: string }[] = [
  { value: 'full', label: 'Voll' },
  { value: 'calm', label: 'Ruhig' },
  { value: 'lite', label: 'Leicht' },
]
/** Standardmäßig "Ruhig" auf allen Geräten, damit echtes Liquid Glass (Unschärfe & Lichtbrechung) auch auf dem Handy aktiv ist. */
const defaultFx = (): FxMode => 'calm'
const COLORS = ['#8b7bff', '#38bdf8', '#4ade80', '#fbbf24', '#fb7185', '#f472b6', '#2dd4bf']
const ACCENT_PRESETS = ['#8b7bff', '#38bdf8', '#4ade80', '#f472b6', '#fbbf24', '#fb7185']
const HI_COLORS: Record<HiTone, string> = {
  accent: '#8b7bff',
  up: '#4ade80',
  down: '#fb7185',
  warn: '#fbbf24',
}

const PROVIDERS: Record<
  Provider,
  { label: string; url: string; model: string; presets: string[]; keyUrl: string }
> = {
  gemini: {
    label: 'Gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash',
    presets: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'],
    keyUrl: 'aistudio.google.com/apikey',
  },
  openai: {
    label: 'OpenAI',
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    presets: ['gpt-4o-mini', 'gpt-4o', 'o4-mini'],
    keyUrl: 'platform.openai.com/api-keys',
  },
  anthropic: {
    label: 'Claude',
    url: 'https://api.anthropic.com/v1/messages',
    model: 'claude-3-5-haiku-20241022',
    presets: ['claude-3-5-haiku-20241022', 'claude-sonnet-4-20250514'],
    keyUrl: 'console.anthropic.com/settings/keys',
  },
  groq: {
    label: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
    presets: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen-qwq-32b'],
    keyUrl: 'console.groq.com/keys',
  },
  openrouter: {
    label: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    presets: ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.0-flash-exp:free', 'openai/gpt-4o-mini'],
    keyUrl: 'openrouter.ai/keys',
  },
  custom: {
    label: 'Lokal / Custom',
    url: 'http://localhost:11434/v1/chat/completions',
    model: 'qwen2.5-coder:7b',
    presets: ['qwen2.5-coder:7b', 'llama3.2', 'deepseek-r1:8b'],
    keyUrl: 'Eigener OpenAI-Endpoint (Ollama, LM Studio, vLLM, Proxy)',
  },
}

const PROVIDER_LIST = Object.keys(PROVIDERS) as Provider[]
const ENV: any = (import.meta as any).env ?? {}
const ENV_KEYS: Record<Provider, string> = {
  gemini: ENV.VITE_GEMINI_API_KEY ?? '',
  openai: ENV.VITE_OPENAI_API_KEY ?? '',
  anthropic: ENV.VITE_ANTHROPIC_API_KEY ?? '',
  groq: ENV.VITE_GROQ_API_KEY ?? '',
  openrouter: ENV.VITE_OPENROUTER_API_KEY ?? '',
  custom: ENV.VITE_CUSTOM_API_KEY ?? '',
}

const MOOD_TEXT: Record<Mood, string> = {
  idle: 'Bereit für Aufgaben, Analyse & Code.',
  happy: 'Erledigt!',
  sad: 'Oh nein …',
  surprised: 'Huch!',
  wink: ';)',
  sleepy: 'zzz …',
  love: 'Du bist super!',
  thinking: 'Ich plane den nächsten Schritt …',
  coding: 'Ich programmiere gerade …',
  talking: '…',
  listening: 'Ich höre zu.',
  dizzy: 'Mir ist schwindelig …',
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : String(Date.now() + Math.random())

const SEED_TASKS: Task[] = [
  { id: 's1', title: 'Erste Aktie im Portfolio anlegen', done: false, priority: 'high', createdAt: Date.now() },
  { id: 's2', title: 'Sparplan durchrechnen', done: false, priority: 'mid', createdAt: Date.now() },
]
const SEED_NOTES: Note[] = [
  {
    id: 'n1',
    title: 'Willkommen im KI-Workspace',
    body: 'Frag die KI rechts oben nach Auswertungen (sie markiert dir direkt die passenden Bereiche), lass dir Widgets programmieren oder passe im API-Tab deinen Anbieter an.',
    pinned: true,
    createdAt: Date.now(),
  },
]
const DEFAULT_SETTINGS: Settings = {
  currency: 'EUR',
  apiKey: '',
  lastRefresh: 0,
  customUrl: PROVIDERS.custom.url,
  aiToolsEnabled: true,
}

/* ---------- Helfer ---------- */
function useStored<T>(key: string, initial: T) {
  const scopedKey = profileStorageKey(key)
  const [value, setValue] = useDebouncedStored<T>(scopedKey, initial, 350)
  return [value, setValue] as const
}

const spotlight = (e: MouseEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

const greeting = () => {
  const h = new Date().getHours()
  if (h < 11) return 'Guten Morgen'
  if (h < 18) return 'Guten Tag'
  return 'Guten Abend'
}

const num = (s: string) => {
  const n = parseFloat(String(s).replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}
const pctFmt = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2).replace('.', ',')} %`
const tone = (n: number) => (n > 0 ? 'up' : n < 0 ? 'down' : '')
const fmtTimer = (sec: number) => {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

const SUBJECTS = ['Mathe', 'Deutsch', 'Englisch', 'Geschichte', 'Wirtschaft', 'Informatik', 'Physik', 'Chemie', 'Biologie', 'Sonstiges']
const SUBJECT_ITEMS = SUBJECTS.map((x) => ({ value: x, label: x }))
const GRADE_ITEMS = [
  { value: '1', label: '1 · Sehr gut' },
  { value: '2', label: '2 · Gut' },
  { value: '3', label: '3 · Befriedigend' },
  { value: '4', label: '4 · Genügend' },
  { value: '5', label: '5 · Nicht genügend' },
]
const WEIGHT_ITEMS = [
  { value: '1', label: '1× Mitarbeit / Test' },
  { value: '2', label: '2× Schularbeit' },
  { value: '3', label: '3× Prüfung' },
]
const JOURNAL_SIDES: { value: JournalSide; label: string }[] = [
  { value: 'buy', label: 'Kauf' },
  { value: 'sell', label: 'Verkauf' },
  { value: 'idea', label: 'Idee' },
]

const LEXICON: { term: string; def: string }[] = [
  { term: 'Aktie', def: 'Ein Anteil an einem Unternehmen. Du bist Miteigentümer, kannst Dividenden bekommen und dein Einsatz kann auch teilweise oder ganz verloren gehen.' },
  { term: 'ETF', def: 'Ein börsengehandelter Fonds, der meist einen Index nachbildet (z. B. MSCI World). Mit einem Kauf streust du auf hunderte bis tausende Aktien.' },
  { term: 'Index', def: 'Ein Korb ausgewählter Aktien, der den Markt misst, z. B. S&P 500, DAX oder ATX.' },
  { term: 'Dividende', def: 'Der Teil des Gewinns, den ein Unternehmen an seine Aktionäre ausschüttet. Sie ist nicht garantiert.' },
  { term: 'Rendite', def: 'Der Gewinn oder Verlust einer Anlage im Verhältnis zum Einsatz, meist in Prozent pro Jahr.' },
  { term: 'Kurs-Gewinn-Verhältnis (KGV)', def: 'Aktienkurs geteilt durch den Gewinn je Aktie. Es zeigt, wie viele Jahresgewinne du für die Aktie zahlst. Nur im Vergleich mit ähnlichen Firmen aussagekräftig.' },
  { term: 'Marktkapitalisierung', def: 'Aktienkurs mal Anzahl aller Aktien: der Börsenwert des ganzen Unternehmens.' },
  { term: 'Volatilität', def: 'Wie stark ein Kurs schwankt. Hohe Volatilität bedeutet große Ausschläge nach oben und unten, also mehr Risiko.' },
  { term: 'Diversifikation', def: 'Streuung des Geldes auf mehrere Aktien, Branchen und Länder, damit ein einzelner Verlust nicht alles trifft.' },
  { term: 'Klumpenrisiko', def: 'Zu viel Geld in einer einzigen Aktie oder Branche. Fällt sie stark, trifft es das ganze Depot.' },
  { term: 'Stop-Loss', def: 'Eine Order, die automatisch verkauft, wenn der Kurs eine gesetzte Grenze erreicht. Sie begrenzt Verluste, garantiert aber nicht den genauen Preis.' },
  { term: 'Limit-Order', def: 'Eine Order mit Preisgrenze: Du kaufst höchstens oder verkaufst mindestens zu deinem Preis. Sie wird nur ausgeführt, wenn der Markt ihn erreicht.' },
  { term: 'Spread', def: 'Der Unterschied zwischen Kaufkurs (Ask) und Verkaufskurs (Bid). Er ist ein versteckter Kostenpunkt beim Handel.' },
  { term: 'Bullenmarkt / Bärenmarkt', def: 'Bullenmarkt: Kurse steigen über längere Zeit. Bärenmarkt: Kurse fallen deutlich, meist ab etwa 20 % vom Hoch.' },
  { term: 'Zinseszins', def: 'Zinsen, die selbst wieder Zinsen bringen. Je länger du investiert bleibst, desto stärker wirkt der Effekt.' },
  { term: 'Sparplan', def: 'Regelmäßige, gleich hohe Einzahlungen (z. B. monatlich). Der Cost-Average-Effekt: Bei niedrigen Kursen kaufst du mehr Anteile, bei hohen weniger.' },
  { term: 'Inflation', def: 'Der allgemeine Anstieg der Preise. Dein Geld verliert dadurch Kaufkraft, wenn es nicht mindestens so stark wächst.' },
  { term: 'Rebalancing', def: 'Das Depot in regelmäßigen Abständen auf die geplanten Anteile zurückführen, z. B. 70 % Aktien und 30 % Anleihen.' },
  { term: 'Leerverkauf (Short)', def: 'Wetten auf fallende Kurse. Der Verlust ist theoretisch unbegrenzt, deshalb sehr riskant.' },
  { term: 'Hebel', def: 'Mit geliehenem Geld oder Derivaten größere Summen bewegen. Gewinne und Verluste werden verstärkt, du kannst mehr als deinen Einsatz verlieren.' },
  { term: 'Liquidität', def: 'Wie schnell sich etwas ohne großen Preisverlust verkaufen lässt. Große Aktien sind liquide, Nebenwerte oft nicht.' },
  { term: 'Beta', def: 'Misst, wie stark eine Aktie im Vergleich zum Gesamtmarkt schwankt. Beta 1 bedeutet gleich stark, über 1 stärker.' },
  { term: 'Bilanz', def: 'Eine Aufstellung von Vermögen (Aktiva) und Schulden samt Eigenkapital (Passiva) eines Unternehmens zu einem Stichtag.' },
  { term: 'Kapitalertragsteuer (KESt)', def: 'In Österreich werden Gewinne aus Wertpapieren mit 27,5 % besteuert, meist automatisch von der Bank abgeführt. Prüfe den aktuellen Stand bei der Finanzverwaltung.' },
]

function analyzePortfolio(positions: Position[]) {
  const value = positions.reduce((sum, p) => sum + p.shares * p.price, 0)
  const rows = positions
    .map((p) => ({
      id: p.id,
      symbol: p.symbol,
      value: p.shares * p.price,
      weight: value > 0 ? ((p.shares * p.price) / value) * 100 : 0,
      pl: p.shares * (p.price - p.buy),
      plPct: p.buy > 0 ? ((p.price - p.buy) / p.buy) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value)
  const hhi = rows.reduce((sum, r) => sum + (r.weight / 100) ** 2, 0)
  const byPl = [...rows].sort((a, b) => b.plPct - a.plPct)
  const top = rows[0]
  return {
    value,
    rows,
    effN: hhi > 0 ? 1 / hhi : 0,
    top,
    best: byPl[0],
    worst: byPl[byPl.length - 1],
    level: !top ? 'none' : top.weight >= 40 ? 'high' : top.weight >= 25 ? 'mid' : 'low',
  }
}
type Analysis = ReturnType<typeof analyzePortfolio>

function riskChecks(a: Analysis): { ok: boolean; text: string }[] {
  if (!a.rows.length) return []
  return [
    {
      ok: a.rows.length >= 5,
      text: a.rows.length >= 5 ? `${a.rows.length} Positionen: ordentliche Streuung nach Anzahl` : `Nur ${a.rows.length} Position(en): ein einzelner Absturz trifft stark`,
    },
    {
      ok: a.top.weight < 30,
      text: `Größte Position ${a.top.symbol} macht ${a.top.weight.toFixed(0)} % aus${a.top.weight >= 30 ? ' (Klumpenrisiko)' : ''}`,
    },
    {
      ok: a.effN >= 4,
      text: `Wirkt wie ca. ${a.effN.toFixed(1)} gleich große Positionen${a.effN < 4 ? ': eher konzentriert' : ''}`,
    },
    {
      ok: a.worst.plPct > -20,
      text: `Schwächste Position ${a.worst.symbol}: ${pctFmt(a.worst.plPct)}${a.worst.plPct <= -20 ? '. Prüfe, ob deine Begründung noch stimmt' : ''}`,
    },
  ]
}

function subjectStats(grades: Grade[]) {
  const map = new Map<string, { sum: number; w: number; count: number }>()
  grades.forEach((g) => {
    const m = map.get(g.subject) ?? { sum: 0, w: 0, count: 0 }
    m.sum += g.value * g.weight
    m.w += g.weight
    m.count += 1
    map.set(g.subject, m)
  })
  return [...map.entries()].map(([subject, m]) => ({ subject, avg: m.sum / m.w, count: m.count })).sort((a, b) => a.avg - b.avg)
}
const fmtAvg = (n: number) => n.toFixed(2).replace('.', ',')

function calcSavings(start: number, monthly: number, ratePct: number, years: number) {
  const n = Math.round(Math.max(0, years) * 12)
  const rm = Math.pow(1 + ratePct / 100, 1 / 12) - 1
  const g = Math.pow(1 + rm, n)
  const fv = rm === 0 ? start + monthly * n : start * g + (monthly * (g - 1)) / rm
  const paid = start + monthly * n
  return { fv, paid, gain: fv - paid }
}

function calcSavingsSeries(start: number, monthly: number, ratePct: number, years: number) {
  const totalYears = Math.min(50, Math.max(1, Math.round(years)))
  const out: { year: number; paid: number; total: number }[] = []
  for (let y = 1; y <= totalYears; y++) {
    const r = calcSavings(start, monthly, ratePct, y)
    out.push({ year: y, paid: r.paid, total: r.fv })
  }
  return out
}

async function fetchQuote(symbol: string, key: string) {
  const r = await fetch(
    `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(key)}`,
  )
  if (!r.ok) throw new Error('Anfrage fehlgeschlagen')
  const d = await r.json()
  if (!d || !d.c) throw new Error('Keine Daten')
  return { price: Number(d.c), prev: Number(d.pc) || Number(d.c) }
}

function normalizeChatUrl(raw: string, provider: Provider) {
  const u = raw.trim().replace(/\/+$/, '')
  if (!u) return PROVIDERS[provider].url
  if (provider === 'anthropic') {
    return u.endsWith('/messages') ? u : `${u}/v1/messages`
  }
  if (u.endsWith('/chat/completions') || u.endsWith('/completions') || u.endsWith('/messages')) return u
  if (u.endsWith('/v1') || u.endsWith('/openai')) return `${u}/chat/completions`
  return `${u}/v1/chat/completions`
}

function safeJsonParse(raw: any) {
  if (raw && typeof raw === 'object') return raw
  try {
    return JSON.parse(String(raw || '{}'))
  } catch {
    return {}
  }
}

function buildWidgetDoc(w: AgentWidget, tokens: ThemeTokens) {
  const accent = tokens.accent || '#8b7bff'
  const safeJs = (w.js || '').replace(/<\/script>/gi, '<\\/script>')
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8" />
<style>
  :root {
    --accent: ${accent};
    --accent-soft: color-mix(in srgb, ${accent} 22%, transparent);
    --text: #f5f4ff;
    --text-muted: rgba(235, 232, 255, 0.68);
    --glass-border: rgba(255, 255, 255, 0.14);
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    color: var(--text);
    background: transparent;
    font-family: Inter, system-ui, -apple-system, 'Segoe UI', sans-serif;
    font-size: 14px;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  body { padding: 12px; }
  button, input, select {
    font: inherit;
    color: var(--text);
    border-radius: 10px;
    border: 1px solid var(--glass-border);
    background: rgba(255, 255, 255, 0.08);
    padding: 7px 11px;
    outline: none;
  }
  button { cursor: pointer; background: var(--accent-soft); font-weight: 600; }
  button:hover { filter: brightness(1.15); }
  ${w.css || ''}
</style>
</head>
<body>
${w.html || ''}
<script>
try {
${safeJs}
} catch (err) {
  const pre = document.createElement('pre');
  pre.style.cssText = 'color:#fb7185;font-size:12px;margin:8px 0 0;white-space:pre-wrap;';
  pre.textContent = 'Widget-Fehler: ' + (err && err.message ? err.message : String(err));
  document.body.appendChild(pre);
}
</script>
</body>
</html>`
}

/* ---------- File System Access Helfer ---------- */
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.vite', 'coverage'])

async function indexDirectory(dir: any, prefix = '', out: string[] = []): Promise<string[]> {
  if (out.length >= 200) return out
  for await (const [name, handle] of dir.entries()) {
    if (out.length >= 200) break
    const rel = prefix ? `${prefix}/${name}` : name
    if (handle.kind === 'directory') {
      if (!IGNORED_DIRS.has(name)) await indexDirectory(handle, rel, out)
    } else {
      out.push(rel)
    }
  }
  return out.sort()
}

async function resolveFileHandle(root: any, relPath: string, create = false) {
  const parts = relPath.replace(/^\/+/, '').split('/').filter(Boolean)
  if (!parts.length) throw new Error('Ungültiger Dateipfad')
  let dir = root
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create })
  }
  return dir.getFileHandle(parts[parts.length - 1], { create })
}

/* ---------- KI-Tools ---------- */
const AI_TOOLS = [
  {
    name: 'highlight_ui',
    description:
      'Hebt ein oder mehrere UI-Elemente auf dem Bildschirm mit einem leuchtenden Spotlight-Rahmen und Label hervor. Ideal wenn der Nutzer fragt, wo etwas ist oder du Zahlen/Aufgaben/Aktien erklärst.',
    input_schema: {
      type: 'object',
      properties: {
        tab: { type: 'string', enum: ['Home', 'Markets', 'Tools', 'School', 'Library', 'Search'] },
        subview: {
          type: 'string',
          enum: ['portfolio', 'analysis', 'watch', 'journal', 'settings', 'savings', 'risk', 'percent', 'focus', 'tasks', 'calendar', 'notes', 'homework', 'exams', 'learn', 'grades', 'cards', 'lexicon'],
        },
        targets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              target: {
                type: 'string',
                description:
                  'Ziel-ID (z. B. home:kpi-portfolio, home:progress, home:next-tasks, home:portfolio-card, home:pinned-notes, home:command-bar, markets:alloc, markets:portfolio-list, markets:watchlist, tools:savings, tools:risk, tools:focus, library:tasks, library:notes, task:<titel>, note:<titel>, position:<symbol>, watch:<symbol>, widget:<titel>)',
              },
              label: { type: 'string', description: 'Kurzes Erklär-Label über dem Highlight' },
              color: { type: 'string', enum: ['accent', 'up', 'down', 'warn'] },
            },
            required: ['target'],
          },
        },
        scroll: { type: 'boolean' },
        dim_background: { type: 'boolean' },
      },
      required: ['targets'],
    },
  },
  {
    name: 'clear_highlights',
    description: 'Entfernt alle aktiven UI-Highlights vom Bildschirm.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'add_task',
    description: 'Legt eine neue Aufgabe an.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'mid', 'low'] },
      },
      required: ['title'],
    },
  },
  {
    name: 'update_task',
    description: 'Ändert Titel oder Priorität einer bestehenden Aufgabe.',
    input_schema: {
      type: 'object',
      properties: {
        match_title: { type: 'string' },
        new_title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'mid', 'low'] },
      },
      required: ['match_title'],
    },
  },
  {
    name: 'complete_task',
    description: 'Hakt eine offene Aufgabe ab. Gesucht wird über einen Teil des Titels.',
    input_schema: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'delete_task',
    description: 'Löscht eine Aufgabe anhand eines Titel-Teils.',
    input_schema: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'add_note',
    description: 'Speichert eine neue Notiz.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        body: { type: 'string' },
        pinned: { type: 'boolean' },
      },
      required: ['title', 'body'],
    },
  },
  {
    name: 'update_note',
    description: 'Aktualisiert eine bestehende Notiz (Titel-Suche).',
    input_schema: {
      type: 'object',
      properties: {
        match_title: { type: 'string' },
        new_title: { type: 'string' },
        new_body: { type: 'string' },
        pinned: { type: 'boolean' },
      },
      required: ['match_title'],
    },
  },
  {
    name: 'delete_note',
    description: 'Löscht eine Notiz anhand eines Titel-Teils.',
    input_schema: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'add_position',
    description: 'Fügt eine Aktienposition ins Portfolio ein.',
    input_schema: {
      type: 'object',
      properties: {
        symbol: { type: 'string' },
        shares: { type: 'number' },
        buy_price: { type: 'number' },
        current_price: { type: 'number' },
      },
      required: ['symbol', 'shares', 'buy_price'],
    },
  },
  {
    name: 'delete_position',
    description: 'Entfernt eine Position aus dem Portfolio.',
    input_schema: {
      type: 'object',
      properties: { symbol: { type: 'string' } },
      required: ['symbol'],
    },
  },
  {
    name: 'add_to_watchlist',
    description: 'Setzt ein Symbol (optional mit Kurs und Zielkurs) auf die Watchlist.',
    input_schema: {
      type: 'object',
      properties: {
        symbol: { type: 'string' },
        price: { type: 'number' },
        target: { type: 'number' },
      },
      required: ['symbol'],
    },
  },
  {
    name: 'delete_from_watchlist',
    description: 'Entfernt ein Symbol von der Watchlist.',
    input_schema: {
      type: 'object',
      properties: { symbol: { type: 'string' } },
      required: ['symbol'],
    },
  },
  {
    name: 'savings_plan',
    description: 'Berechnet einen Sparplan und füllt optional den Sparplan-Rechner in Tools.',
    input_schema: {
      type: 'object',
      properties: {
        start: { type: 'number' },
        monthly: { type: 'number' },
        rate_percent: { type: 'number' },
        years: { type: 'number' },
        apply_to_ui: { type: 'boolean' },
      },
      required: ['monthly', 'rate_percent', 'years'],
    },
  },
  {
    name: 'position_size',
    description: 'Berechnet die Stückzahl aus Kapital, Risiko in Prozent, Einstieg und Stop-Loss.',
    input_schema: {
      type: 'object',
      properties: {
        capital: { type: 'number' },
        risk_percent: { type: 'number' },
        entry: { type: 'number' },
        stop: { type: 'number' },
        take_profit: { type: 'number' },
        apply_to_ui: { type: 'boolean' },
      },
      required: ['capital', 'risk_percent', 'entry', 'stop'],
    },
  },
  {
    name: 'control_timer',
    description: 'Steuert den eingebauten Pomodoro-Fokus-Timer (start, pause, reset, minutes).',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['start', 'pause', 'reset'] },
        minutes: { type: 'number' },
      },
      required: ['action'],
    },
  },
  {
    name: 'open_tab',
    description: 'Wechselt zu einem Bereich oder Unterbereich der App.',
    input_schema: {
      type: 'object',
      properties: {
        tab: { type: 'string', enum: ['Home', 'Markets', 'Tools', 'School', 'Library', 'Search'] },
        subview: {
          type: 'string',
          enum: ['portfolio', 'analysis', 'watch', 'journal', 'settings', 'savings', 'risk', 'percent', 'focus', 'tasks', 'calendar', 'notes', 'homework', 'exams', 'learn', 'grades', 'cards', 'lexicon'],
        },
      },
      required: ['tab'],
    },
  },
  {
    name: 'set_currency',
    description: 'Ändert die Anzeige-Währung (EUR oder USD).',
    input_schema: {
      type: 'object',
      properties: { currency: { type: 'string', enum: ['EUR', 'USD'] } },
      required: ['currency'],
    },
  },
  {
    name: 'create_widget',
    description:
      'Programmiert ein neues interaktives Live-Widget (HTML, CSS, JS) direkt für das Home-Dashboard.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        html: { type: 'string' },
        css: { type: 'string' },
        js: { type: 'string' },
        span: { type: 'number', enum: [1, 2] },
        height: { type: 'number' },
      },
      required: ['title', 'html'],
    },
  },
  {
    name: 'update_widget',
    description: 'Ändert Code oder Maße eines bestehenden Dashboard-Widgets (per ID oder Titel).',
    input_schema: {
      type: 'object',
      properties: {
        id_or_title: { type: 'string' },
        title: { type: 'string' },
        html: { type: 'string' },
        css: { type: 'string' },
        js: { type: 'string' },
        span: { type: 'number', enum: [1, 2] },
        height: { type: 'number' },
      },
      required: ['id_or_title'],
    },
  },
  {
    name: 'delete_widget',
    description: 'Entfernt ein programmiertes Dashboard-Widget (per ID oder Titel).',
    input_schema: {
      type: 'object',
      properties: { id_or_title: { type: 'string' } },
      required: ['id_or_title'],
    },
  },
  {
    name: 'set_custom_css',
    description:
      'Injiziert benutzerdefiniertes CSS live in die gesamte Website, um Layout, Farben oder Effekte umzubauen.',
    input_schema: {
      type: 'object',
      properties: {
        css: { type: 'string' },
        mode: { type: 'string', enum: ['replace', 'append'] },
      },
      required: ['css'],
    },
  },
  {
    name: 'set_theme',
    description: 'Ändert globale Theme-Farben der Website live (Hex- oder CSS-Werte).',
    input_schema: {
      type: 'object',
      properties: {
        accent: { type: 'string' },
        bg: { type: 'string' },
        glass: { type: 'string' },
        glassStrong: { type: 'string' },
      },
    },
  },
  {
    name: 'list_project_files',
    description: 'Listet die Dateien im verbundenen lokalen Projektordner auf.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'read_project_file',
    description: 'Liest den Quellcode einer Datei aus dem verbundenen lokalen Projektordner.',
    input_schema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
  },
  {
    name: 'edit_project_file',
    description:
      'Bearbeitet eine Datei im verbundenen lokalen Projektordner. Entweder gezielt via search+replace oder komplett via content.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string' },
        search: { type: 'string' },
        replace: { type: 'string' },
        content: { type: 'string' },
      },
      required: ['path'],
    },
  },
  {
    name: 'analyze_portfolio',
    description: 'Berechnet echte Kennzahlen des Portfolios: Gewichte, größte Position, Konzentration, beste/schwächste Position. Immer nutzen, bevor du das Portfolio bewertest.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'add_journal_entry',
    description: 'Schreibt einen Eintrag ins Trade-Journal (Kauf, Verkauf oder Idee) mit Begründung.',
    input_schema: {
      type: 'object',
      properties: {
        symbol: { type: 'string' },
        side: { type: 'string', enum: ['buy', 'sell', 'idea'] },
        reason: { type: 'string' },
        price: { type: 'number' },
      },
      required: ['symbol', 'side', 'reason'],
    },
  },
  {
    name: 'add_homework',
    description: 'Legt eine Hausaufgabe an.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subject: { type: 'string' },
        due: { type: 'string', description: 'Fälligkeitsdatum als YYYY-MM-DD' },
      },
      required: ['title', 'subject'],
    },
  },
  {
    name: 'complete_homework',
    description: 'Hakt eine offene Hausaufgabe ab. Gesucht wird über einen Teil des Titels.',
    input_schema: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'] },
  },
  {
    name: 'add_grade',
    description: 'Trägt eine Note ein (österreichisches System: 1 = sehr gut bis 5 = nicht genügend).',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        label: { type: 'string' },
        value: { type: 'number' },
        weight: { type: 'number', description: '1 = Test/Mitarbeit, 2 = Schularbeit, 3 = Prüfung' },
      },
      required: ['subject', 'value'],
    },
  },
  {
    name: 'add_flashcards',
    description: 'Erstellt mehrere Lernkarten (Vorderseite/Rückseite) zu einem Fach oder Thema.',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        cards: {
          type: 'array',
          items: {
            type: 'object',
            properties: { front: { type: 'string' }, back: { type: 'string' } },
            required: ['front', 'back'],
          },
        },
      },
      required: ['subject', 'cards'],
    },
  },
]

const OPENAI_TOOLS = AI_TOOLS.map((t) => ({
  type: 'function',
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}))

interface UnifiedMessage {
  content: string
  tool_calls: { id: string; type: 'function'; function: { name: string; arguments: string } }[]
}

async function callLLM(
  provider: Provider,
  url: string,
  key: string,
  model: string,
  messages: any[],
  useTools = true,
): Promise<UnifiedMessage> {
  const endpoint = normalizeChatUrl(url, provider)

  /* ----- Anthropic Claude native Messages API ----- */
  if (provider === 'anthropic') {
    const sysMsg = messages.find((m) => m.role === 'system')?.content || ''
    const anthMessages: any[] = []

    for (const m of messages) {
      if (m.role === 'system') continue
      if (m.role === 'user') {
        anthMessages.push({ role: 'user', content: String(m.content || '') })
      } else if (m.role === 'assistant') {
        const blocks: any[] = []
        if (m.content) blocks.push({ type: 'text', text: String(m.content) })
        if (Array.isArray(m.tool_calls)) {
          for (const c of m.tool_calls) {
            blocks.push({
              type: 'tool_use',
              id: c.id,
              name: c.function?.name,
              input: safeJsonParse(c.function?.arguments),
            })
          }
        }
        anthMessages.push({ role: 'assistant', content: blocks.length ? blocks : [{ type: 'text', text: '' }] })
      } else if (m.role === 'tool') {
        const block = { type: 'tool_result', tool_use_id: m.tool_call_id, content: String(m.content || '') }
        const prev = anthMessages[anthMessages.length - 1]
        if (prev && prev.role === 'user' && Array.isArray(prev.content)) {
          prev.content.push(block)
        } else {
          anthMessages.push({ role: 'user', content: [block] })
        }
      }
    }

    const r = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        system: sysMsg,
        messages: anthMessages,
        max_tokens: 2048,
        ...(useTools ? { tools: AI_TOOLS } : {}),
      }),
    })

    if (!r.ok) {
      const err = await r.json().catch(() => null)
      throw new Error(err?.error?.message ?? `Anthropic Fehler ${r.status}`)
    }
    const data = await r.json()
    const blocks = Array.isArray(data.content) ? data.content : []
    const text = blocks.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n').trim()
    const tool_calls = blocks
      .filter((b: any) => b.type === 'tool_use')
      .map((b: any) => ({
        id: b.id,
        type: 'function' as const,
        function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) },
      }))
    return { content: text, tool_calls }
  }

  /* ----- OpenAI-kompatible Endpunkte (Gemini, OpenAI, Groq, OpenRouter, Custom) ----- */
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (key) headers.Authorization = `Bearer ${key}`
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
    headers['X-Title'] = 'Optimus Assistant'
  }

  const sendReq = async (withTools: boolean) => {
    const body: any = { model, messages, max_tokens: 2048 }
    if (withTools) {
      body.tools = OPENAI_TOOLS
      body.tool_choice = 'auto'
    }
    const r = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!r.ok) {
      const err = await r.json().catch(() => null)
      const msg = Array.isArray(err) ? err[0]?.error?.message : err?.error?.message || err?.message
      const error = new Error(msg ?? `HTTP ${r.status}`) as Error & { status?: number }
      error.status = r.status
      throw error
    }
    return r.json()
  }

  let data: any
  try {
    data = await sendReq(useTools)
  } catch (e: any) {
    const msg = String(e?.message || '').toLowerCase()
    const toolError =
      useTools &&
      (e?.status === 400 || e?.status === 422 || e?.status === 404) &&
      /(tool|function|choice|support|schema)/.test(msg)
    if (toolError) {
      data = await sendReq(false)
    } else {
      throw e
    }
  }

  const msg = data?.choices?.[0]?.message
  if (!msg) throw new Error('Leere Antwort vom Anbieter')

  const tool_calls = (msg.tool_calls ?? []).map((c: any, idx: number) => ({
    id: c.id || `call_${Date.now()}_${idx}`,
    type: 'function' as const,
    function: {
      name: c.function?.name || '',
      arguments: typeof c.function?.arguments === 'string' ? c.function.arguments : JSON.stringify(c.function?.arguments ?? {}),
    },
  }))

  return { content: String(msg.content ?? '').trim(), tool_calls }
}

const SUGGESTIONS: Record<TabValue, string[]> = {
  Home: [
    'Was steht heute an?',
    'Zeig mir den Stundenplan',
    'Wo sind meine Noten?',
    'Erkläre mir in 5 Minuten, wie Aktien funktionieren',
  ],
  Music: [
    'Gib mir Lerntipps mit Fokus-Musik',
    'Starte einen 25-Minuten Fokus-Timer',
    'Erkläre mir die Pomodoro-Technik',
  ],
  Markets: [
    'Analysiere mein Portfolio: Verteilung, Konzentration, Risiken',
    'Was passiert mit meinem Portfolio, wenn der Markt um 20 % fällt?',
    'Erkläre mir das KGV und worauf ich bei einer Aktie achten sollte',
    'Leg AAPL und MSFT auf die Watchlist',
  ],
  Tools: [
    'Sparplan: 300 € über 25 Jahre bei 6 % (im Rechner eintragen & erklären)',
    'Berechne Positionsgröße bei 10.000 €, 1 % Risiko, Einstieg 100, Stop 95',
    'Starte einen 25-Minuten Fokus-Timer',
  ],
  School: [
    'Erstelle 10 Lernkarten zum Thema Inflation',
    'Hilf mir bei meiner Hausaufgabe. Gib mir erst Tipps, nicht gleich die Lösung',
    'Welche Note brauche ich in der nächsten Schularbeit für einen Schnitt von 2,0?',
    'Mach mir einen Lernplan für die nächste Woche',
  ],
  Library: [
    'Welche Aufgaben sind am wichtigsten? Markiere sie mir',
    'Fasse meine Notizen zusammen',
    'Schreib eine angepinnte Fokus-Notiz',
  ],
  Search: ['Was habe ich noch offen?', 'Welche Widgets sind aktiv?'],
}

/* ---------- Kleine Icons ---------- */
const svgProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}
const PlusIcon = () => <svg {...svgProps}><path d="M12 5v14M5 12h14" /></svg>
const TrashIcon = () => <svg {...svgProps}><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg>
const EditIcon = () => <svg {...svgProps}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
const PinIcon = ({ filled }: { filled?: boolean }) => (
  <svg {...svgProps} fill={filled ? 'currentColor' : 'none'}><path d="M12 17v5M9 3h6l-1 6 3 4H7l3-4z" /></svg>
)
const DownloadIcon = () => <svg {...svgProps}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
const UploadIcon = () => <svg {...svgProps}><path d="M12 15V3M7 8l5-5 5 5M5 21h14" /></svg>
const RefreshIcon = () => <svg {...svgProps}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
const SendIcon = () => <svg {...svgProps}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
const CloseIcon = () => <svg {...svgProps}><path d="M6 6l12 12M18 6L6 18" /></svg>
const MicIcon = () => (
  <svg {...svgProps}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
  </svg>
)
const VolumeOnIcon = () => (
  <svg {...svgProps}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
)
const VolumeOffIcon = () => (
  <svg {...svgProps}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="m22 9-6 6M16 9l6 6" />
  </svg>
)
const NewChatIcon = () => <svg {...svgProps}><path d="M12 5v14M5 12h14" /></svg>
const CodeIcon = () => <svg {...svgProps}><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12" /></svg>
const ExpandIcon = () => <svg {...svgProps}><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
const FolderIcon = () => <svg {...svgProps}><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
const KeyIcon = () => <svg {...svgProps}><circle cx="7.5" cy="15.5" r="4.5" /><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" /></svg>
const EyeIcon = () => <svg {...svgProps}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>
const GearIcon = () => <svg {...svgProps}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
const CommandIcon = () => <svg {...svgProps}><path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" /></svg>
const PlayIcon = () => <svg {...svgProps}><polygon points="6 4 20 12 6 20 6 4" /></svg>
const PauseIcon = () => <svg {...svgProps}><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
const SparkIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 2.5l1.9 5.6 5.6 1.9-5.6 1.9L11 17.5 9.1 11.9 3.5 10l5.6-1.9z" />
    <path d="M18.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" />
  </svg>
)

const TabIcon = ({ children }: { children: ReactNode }) => (
  <span className="tab-icon-box">{children}</span>
)

const TabGlyph = ({ color, children }: { color: string; children: ReactNode }) => (
  <TabIcon>
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color }}
      aria-hidden="true"
    >
      {children}
    </svg>
  </TabIcon>
)

/* ---------- Highlight Spotlight Overlay ---------- */
interface HighlightRect {
  left: number
  top: number
  width: number
  height: number
  label?: string
  color: string
}

function findHighlightElement(target: string): HTMLElement | null {
  const exact = document.querySelector(`[data-hi="${CSS.escape(target)}"]`) as HTMLElement | null
  if (exact) return exact
  const needle = target.toLowerCase().trim()
  if (!needle) return null
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-hi]'))
  return (
    all.find((el) => {
      const id = (el.dataset.hi || '').toLowerCase()
      const lbl = (el.dataset.hiLabel || '').toLowerCase()
      return id.includes(needle) || lbl.includes(needle)
    }) || null
  )
}

function HighlightOverlay({
  items,
  dim,
  onClear,
}: {
  items: HighlightTarget[]
  dim: boolean
  onClear: () => void
}) {
  const [rects, setRects] = useState<HighlightRect[]>([])

  const measure = useCallback(() => {
    const next: HighlightRect[] = []
    for (const item of items) {
      const el = findHighlightElement(item.target)
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      next.push({
        left: r.left - 4,
        top: r.top - 4,
        width: r.width + 8,
        height: r.height + 8,
        label: item.label,
        color: HI_COLORS[item.color || 'accent'] || HI_COLORS.accent,
      })
    }
    setRects(next)
  }, [items])

  useEffect(() => {
    if (!items.length) {
      setRects([])
      return
    }
    const t1 = window.setTimeout(measure, 70)
    const t2 = window.setTimeout(measure, 360)
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [items, measure])

  const clearRef = useRef(onClear)
  clearRef.current = onClear

  /* Jeder Klick ausserhalb von KI-Panel und Dismiss-Button beendet den Fokus sofort. */
  useEffect(() => {
    if (!items.length) return
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      if (t?.closest?.('.hi-dismiss, .ai-panel, .ai-orb')) return
      clearRef.current()
    }
    window.addEventListener('pointerdown', down, true)
    return () => window.removeEventListener('pointerdown', down, true)
  }, [items])

  /* Findet sich kein Element (anderer Tab, weggescrollt), räumt der Fokus sich selbst auf. */
  useEffect(() => {
    if (!items.length || rects.length > 0) return
    const t = window.setTimeout(() => clearRef.current(), 1600)
    return () => window.clearTimeout(t)
  }, [items, rects.length])

  if (!items.length) return null

  return (
    <>
      <div className="hi-layer" aria-hidden="true">
        {dim && <div className="hi-dim" />}
        {rects.map((r, i) => (
          <div
            key={i}
            className="hi-box"
            style={{
              left: r.left,
              top: r.top,
              width: r.width,
              height: r.height,
              '--hi-color': r.color,
            } as CSSProperties}
          >
            {r.label && <span className="hi-badge">✦ {r.label}</span>}
          </div>
        ))}
      </div>
      <button type="button" className="hi-dismiss" onClick={onClear}>
        <span>✦ KI-Fokus aktiv ({rects.length})</span>
        <CloseIcon />
      </button>
    </>
  )
}

/* ---------- Chat-Nachrichten mit Code-Blöcken ---------- */
function MessageContent({ content, onCopy }: { content: string; onCopy: (code: string) => void }) {
  const parts = useMemo(() => {
    const out: { type: 'text' | 'code'; lang?: string; value: string }[] = []
    const re = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(content)) !== null) {
      if (m.index > last) out.push({ type: 'text', value: content.slice(last, m.index).trim() })
      out.push({ type: 'code', lang: m[1] || 'code', value: m[2].replace(/\n$/, '') })
      last = re.lastIndex
    }
    if (last < content.length) {
      const rest = content.slice(last).trim()
      if (rest) out.push({ type: 'text', value: rest })
    }
    return out.length ? out : [{ type: 'text' as const, value: content }]
  }, [content])

  return (
    <div className="msg-bubble">
      {parts.map((p, i) =>
        p.type === 'code' ? (
          <div key={i} className="code-block">
            <div className="code-block-head">
              <span>{p.lang}</span>
              <button type="button" className="code-copy" onClick={() => onCopy(p.value)}>
                Kopieren
              </button>
            </div>
            <pre><code>{p.value}</code></pre>
          </div>
        ) : (
          <p key={i}>{p.value}</p>
        ),
      )}
    </div>
  )
}

/* ---------- Buddy: der Körper der KI ---------- */
function Buddy({ mood, size = 56 }: { mood: Mood; size?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [blink, setBlink] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 220)
      el.style.setProperty('--lx', String((dx / d) * k))
      el.style.setProperty('--ly', String((dy / d) * k))
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useEffect(() => {
    let t = 0
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 140)
        loop()
      }, 2200 + Math.random() * 3200)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [])

  return (
    <span
      ref={ref}
      className={`buddy${blink ? ' blink' : ''}`}
      data-mood={mood}
      style={{ fontSize: size }}
      aria-hidden="true"
    >
      <span className="buddy-glow" />
      <span className="buddy-body">
        <span className="buddy-look">
          <span className="buddy-face">
            <i className="eye l" />
            <i className="eye r" />
            <i className="mouth" />
          </span>
        </span>
        <i className="cheek l" />
        <i className="cheek r" />
      </span>
      <span className="buddy-fx"><i /><i /><i /></span>
    </span>
  )
}

/* ---------- UI-Bausteine ---------- */
const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type DueTone = 'late' | 'today' | 'soon' | 'later'
function dueInfo(task: { due?: string; done: boolean }): { label: string; tone: DueTone } | null {
  if (!task.due) return null
  const dueUtc = parseYmdUtc(task.due)
  const todayUtc = parseYmdUtc(todayStr())
  if (dueUtc === null || todayUtc === null) return null
  const short = new Date(dueUtc).toLocaleDateString('de-AT', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  if (task.done) return { label: short, tone: 'later' }
  const diff = Math.round((dueUtc - todayUtc) / 86400000)
  if (diff < 0) return { label: diff === -1 ? 'Gestern fällig' : `${-diff} Tage überfällig`, tone: 'late' }
  if (diff === 0) return { label: 'Heute', tone: 'today' }
  if (diff === 1) return { label: 'Morgen', tone: 'soon' }
  if (diff < 7) return { label: `in ${diff} Tagen`, tone: 'soon' }
  return { label: short, tone: 'later' }
}

/** Glisse-Checkbox mit der alten Schnittstelle. */
function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <Checkbox checked={checked} onCheckedChange={() => onChange()} aria-label={label} />
}

/** Glisse-Switch für Ein/Aus-Einstellungen. */
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
}

/** Glisse-SegmentedControl für 2–4 Optionen; kompakte wrapping Pill-Tabs für 5+ Optionen
 *  (verhindert abgeschnittene Tabs & verrutschte Auswahl-Thumbs auf schmalen Handy-Displays). */
function Segmented<T extends string>({
  value,
  options,
  onChange,
  size,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  size?: 'sm' | 'md' | 'lg'
}) {
  if (options.length >= 5) {
    return (
      <div className="pill-tabs" role="tablist">
        {options.map((opt) => {
          const active = opt.value === value
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={`pill-tab-btn${active ? ' is-active' : ''}`}
              onClick={() => {
                hapticTap()
                onChange(opt.value)
              }}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    )
  }
  return <SegmentedControl size={size} items={options} value={value} onValueChange={(v) => onChange(v as T)} />
}

/** Isolierter Synchronisierer für native Android-Startbildschirm-Widgets & Samsung Media-Player (keine App-Re-Renders bei Musik-Ticks). */
function AndroidWidgetSync({
  optimusSub,
  calHeader,
  calLines,
  marketValue,
  marketChange,
  marketUp,
  marketTickers,
  glassTheme,
  widgetFloating,
}: {
  optimusSub: string
  calHeader: string
  calLines: string[]
  marketValue: string
  marketChange: string
  marketUp: boolean
  marketTickers: string
  glassTheme: GlassTheme
  widgetFloating: boolean
}) {
  const audio = useAudioState()
  const snapshotRef = useRef({
    optimusSub,
    calHeader,
    calLines,
    marketValue,
    marketChange,
    marketUp,
    marketTickers,
    glassTheme,
    widgetFloating,
  })
  snapshotRef.current = {
    optimusSub,
    calHeader,
    calLines,
    marketValue,
    marketChange,
    marketUp,
    marketTickers,
    glassTheme,
    widgetFloating,
  }

  const pushNow = useCallback((state: ReturnType<typeof audioStore.getState>) => {
    const snap = snapshotRef.current
    const prog = audioStore.getProgress()
    const durMs = Math.max(0, Math.round((prog.duration || state.currentTrack?.duration || 0) * 1000))
    const posMs = Math.max(0, Math.min(durMs || Number.MAX_SAFE_INTEGER, Math.round((prog.currentTime || 0) * 1000)))
    const pct = durMs > 0 ? Math.min(100, Math.max(0, Math.round((posMs / durMs) * 100))) : 0

    void syncAndroidHomeWidgets({
      optimusSub: snap.optimusSub,
      musicTitle: state.currentTrack?.title || 'Kein Titel aktiv',
      musicArtist: state.currentTrack?.artist || state.currentTrack?.folder || 'Tippen zum Öffnen',
      musicPlaying: state.trackPlaying,
      musicShuffle: state.shuffle,
      musicRepeat: state.repeat,
      musicProgress: pct,
      musicPosMs: posMs,
      musicDurMs: durMs,
      calHeader: snap.calHeader,
      calLine1: snap.calLines[0] || 'Keine Termine geplant',
      calLine2: snap.calLines[1] || '',
      calLine3: snap.calLines[2] || '',
      marketValue: snap.marketValue,
      marketChange: snap.marketChange,
      marketUp: snap.marketUp,
      marketTickers: snap.marketTickers,
      glassTheme: snap.glassTheme,
      widgetFloating: snap.widgetFloating,
    })

    if (state.currentTrack) {
      void syncAndroidMediaSession({
        title: state.currentTrack.title,
        artist: state.currentTrack.artist || 'Lokale Musik',
        album: state.currentTrack.folder || 'Meine Musik',
        playing: state.trackPlaying,
        shuffle: state.shuffle,
        repeat: state.repeat,
        positionMs: posMs,
        durationMs: durMs,
      })
    } else {
      void stopAndroidMediaSession()
    }
  }, [])

  // Schnelle Reaktion bei Musik-Wechsel, Play/Pause, Shuffle & Repeat
  useEffect(() => {
    const id = window.setTimeout(() => pushNow(audioStore.getState()), 120)
    return () => window.clearTimeout(id)
  }, [
    pushNow,
    audio.currentTrack?.id,
    audio.currentTrack?.title,
    audio.currentTrack?.artist,
    audio.currentTrack?.folder,
    audio.trackPlaying,
    audio.shuffle,
    audio.repeat,
  ])

  // Debounced Sync für Kalender-, Markt- & Optimus-Änderungen
  useEffect(() => {
    const id = window.setTimeout(() => pushNow(audioStore.getState()), 1100)
    return () => window.clearTimeout(id)
  }, [pushNow, optimusSub, calHeader, calLines, marketValue, marketChange, marketUp, marketTickers, glassTheme, widgetFloating])

  // Leichtgewichtiger 5s-Sync nur während der Wiedergabe (Fortschrittsbalken im Widget & Samsung Player)
  useEffect(() => {
    if (!audio.trackPlaying || !audio.currentTrack) return
    const timer = window.setInterval(() => {
      pushNow(audioStore.getState())
    }, 5000)
    return () => window.clearInterval(timer)
  }, [pushNow, audio.trackPlaying, audio.currentTrack])

  // Sofort-Sync nach nativer Seek-Steuerung im Samsung Media-Player
  useEffect(() => {
    const onSeekSync = () => pushNow(audioStore.getState())
    window.addEventListener('optimus-media-sync', onSeekSync)
    return () => window.removeEventListener('optimus-media-sync', onSeekSync)
  }, [pushNow])

  return null
}

/** Karte aus echtem Glisse-Glas. `plain` für Inhalte, die nicht durchscheinen sollen (iframes). */
function Section({
  title,
  aside,
  children,
  className = '',
  hi,
  hiLabel,
  plain,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
  hi?: string
  hiLabel?: string
  plain?: boolean
}) {
  const inner = (
    <>
      <header className="bento-head">
        <span className="eyebrow">{title}</span>
        {aside}
      </header>
      {children}
    </>
  )
  if (plain) {
    return (
      <section className={`bento-card is-plain ${className}`} data-hi={hi} data-hi-label={hiLabel || title}>
        {inner}
      </section>
    )
  }
  return (
    <Glass className={`bento-card ${className}`} data-hi={hi} data-hi-label={hiLabel || title}>
      {inner}
    </Glass>
  )
}

function Stat({
  label,
  value,
  sub,
  tn,
  onClick,
  hi,
  flat,
}: {
  label: string
  value: string
  sub?: string
  tn?: string
  onClick?: () => void
  hi?: string
  /** In einer Glas-Karte: ohne eigenes Glas, damit nichts doppelt gefiltert wird. */
  flat?: boolean
}) {
  const body = (
    <>
      <span className="stat-label">{label}</span>
      <strong className={`stat-value ${tn ?? ''}`}>{value}</strong>
      {sub && <span className={`stat-sub ${tn ?? ''}`}>{sub}</span>}
    </>
  )
  if (flat) {
    return (
      <div className="stat-tile is-flat" data-hi={hi} data-hi-label={label}>
        {body}
      </div>
    )
  }
  if (onClick) {
    return (
      <Glass
        interactive
        role="button"
        tabIndex={0}
        className="stat-tile is-clickable"
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick()
          }
        }}
        data-hi={hi}
        data-hi-label={label}
      >
        {body}
      </Glass>
    )
  }
  return (
    <Glass className="stat-tile" data-hi={hi} data-hi-label={label}>
      {body}
    </Glass>
  )
}

function TaskRow({
  task,
  onToggle,
  onRemove,
  onEdit,
  compact,
}: {
  task: Task
  onToggle: () => void
  onRemove?: () => void
  onEdit?: () => void
  compact?: boolean
}) {
  const due = dueInfo(task)
  const menu: MenuEntry[] = []
  if (onEdit) menu.push({ label: 'Bearbeiten', icon: <EditIcon />, onSelect: onEdit })
  if (onEdit && onRemove) menu.push('separator')
  if (onRemove) menu.push({ label: 'Löschen', icon: <TrashIcon />, destructive: true, onSelect: onRemove })
  return (
    <li className={`task-row${task.done ? ' is-done' : ''}`} data-hi={`task:${task.title}`} data-hi-label={task.title}>
      <Check checked={task.done} onChange={onToggle} label={`${task.title} erledigt`} />
      <span className="task-title">{task.title}</span>
      {due && <span className={`due-chip ${due.tone}`}>{due.label}</span>}
      <span className={`prio prio-${task.priority}`} title={`Priorität ${task.priority}`} />
      {!compact && menu.length > 0 && <Menu aria-label={`Aktionen für ${task.title}`} items={menu} />}
    </li>
  )
}

/** Zahlenfeld mit Slider: tippen oder ziehen, beides bleibt synchron. */
function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  min: number
  max: number
  step: number
  suffix?: string
}) {
  const n = Math.min(max, Math.max(min, num(value)))
  return (
    <div className="labeled slider-field">
      <span>{label}</span>
      <Input inputMode="decimal" value={value} onValueChange={onChange} trailing={suffix} />
      <Slider
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={n}
        onValueChange={(v) => onChange(String(Math.round(v * 100) / 100))}
      />
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="labeled">
      <span>{label}</span>
      {children}
    </label>
  )
}

function SavingsChart({ series, money }: { series: { year: number; paid: number; total: number }[]; money: (n: number) => string }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  if (!series.length) return null
  const maxVal = Math.max(1, series[series.length - 1].total)
  const w = 600
  const h = 150
  const barW = Math.max(4, Math.min(26, (w - 16) / series.length - 3))
  const step = (w - 16) / series.length
  const active = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1]

  return (
    <div className="chart-card" data-hi="tools:savings-chart" data-hi-label="Sparplan-Verlauf">
      <div className="chart-head">
        <div className="chart-legend">
          <span><i style={{ background: 'rgba(139, 123, 255, 0.5)' }} />Eingezahlt</span>
          <span><i style={{ background: '#4ade80' }} />Zinsertrag</span>
        </div>
        <span className="hint nomargin">
          Jahr {active.year}: <strong>{money(active.total)}</strong> (Einzahlung {money(active.paid)})
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="savings-svg" role="img" aria-label="Sparplan Wachstum">
        {series.map((pt, i) => {
          const x = 8 + i * step + (step - barW) / 2
          const totalH = (pt.total / maxVal) * (h - 14)
          const paidH = (pt.paid / maxVal) * (h - 14)
          const gainH = Math.max(0, totalH - paidH)
          const isHover = hoverIdx === i
          return (
            <g
              key={pt.year}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer', opacity: hoverIdx === null || isHover ? 1 : 0.55 }}
            >
              <rect x={x} y={h - totalH} width={barW} height={gainH} rx={3} fill="#4ade80" />
              <rect x={x} y={h - paidH} width={barW} height={paidH} rx={3} fill="rgba(139, 123, 255, 0.72)" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ---------- WorkspaceApp (pro Profil neu gemountet → 0 State-Leak) ---------- */
function WorkspaceApp({
  onOpenProfiles,
  onNotifyBridge,
}: {
  onOpenProfiles: () => void
  onNotifyBridge: (fn: (msg: string) => void) => void
}) {
  const { profiles: allProfiles, activeId: activeProfileId } = useProfileState()
  const activeProfile = allProfiles.find((p) => p.id === activeProfileId) ?? allProfiles[0]
  const [activeTab, setActiveTab] = useState<TabValue>('Home')
  const [libView, setLibView] = useState<LibView>('tasks')
  const [marketView, setMarketView] = useState<MarketView>('portfolio')
  const [marketSort, setMarketSort] = useState<MarketSort>('value')
  const [toolView, setToolView] = useState<ToolView>('savings')
  const [filter, setFilter] = useState<Filter>('all')

  const [tasks, setTasks] = useStored<Task[]>('ws-tasks', SEED_TASKS)
  const [notes, setNotes] = useStored<Note[]>('ws-notes', SEED_NOTES)
  const [positions, setPositions] = useStored<Position[]>('ws-positions', [])
  const [watch, setWatch] = useStored<Watch[]>('ws-watch', [])
  const [settings, setSettings] = useStored<Settings>('ws-settings', DEFAULT_SETTINGS)
  const [widgets, setWidgets] = useStored<AgentWidget[]>('ws-widgets', [])
  const [customCss, setCustomCss] = useStored<string>('ws-agent-css', '')
  const [themeTokens, setThemeTokens] = useStored<ThemeTokens>('ws-agent-theme', {})
  const [focusSessions, setFocusSessions] = useStored<number>('ws-focus-sessions', 0)

  const [homework, setHomework] = useStored<Homework[]>('ws-homework', [])
  const [exams, setExams] = useStored<Exam[]>('ws-exams', [])
  const [habits, setHabits] = useStored<Habit[]>('ws-habits', [])
  const [playlists, setPlaylists] = useStored<PlaylistItem[]>('ws-playlists', [])
  const [focusGoals, setFocusGoals] = useStored<FocusGoal[]>('ws-focus-goals', [])
  const [focusLog, setFocusLog] = useStored<FocusLog>('ws-focus-log', { date: todayStr(), minutes: 0 })
  const [focusHistory, setFocusHistory] = useStored<Record<string, number>>('ws-focus-history', {})
  const [focusDailyGoal, setFocusDailyGoal] = useStored<number>('ws-focus-goal-min', 60)
  const [calendarEvents, setCalendarEvents] = useStored<CalendarEvent[]>('ws-calendar', [])
  const [timetable, setTimetable] = useStored<TimetableLesson[]>('ws-timetable', [])
  const [budgetEntries, setBudgetEntries] = useStored<BudgetEntry[]>('ws-budget', [])
  const [budgetLimit, setBudgetLimit] = useStored<number>('ws-budget-limit', 0)
  const [waterLog, setWaterLog] = useStored<WaterLog>('ws-water', { date: todayStr(), ml: 0, goalMl: 2000 })
  const [calInitialView, setCalInitialView] = useState<CalView>('month')
  const [calViewSeq, setCalViewSeq] = useState(0)
  const [quickCapture, setQuickCapture] = useState<{ open: boolean; kind: CaptureKind }>({ open: false, kind: 'task' })
  const [focusLocked, setFocusLocked] = useState(false)
  const [widgetManagerOpen, setWidgetManagerOpen] = useState(false)
  const [focusSound, setFocusSound] = useStored<boolean>('ws-focus-sound', true)
  const [grades, setGrades] = useStored<Grade[]>('ws-grades', [])
  const [cards, setCards] = useStored<Card[]>('ws-cards', [])
  const [journal, setJournal] = useStored<JournalEntry[]>('ws-journal', [])
  const [schoolView, setSchoolView] = useState<SchoolView>('homework')
  const [hwFilter, setHwFilter] = useState<'all' | 'open' | 'soon' | 'done'>('all')
  const [briefingOpen, setBriefingOpen] = useState(false)
  const [hwForm, setHwForm] = useState({ title: '', subject: 'Mathe', due: '' })
  const [examForm, setExamForm] = useState({ subject: 'Mathe', title: '', date: '', topic: '' })
  const [habitTitle, setHabitTitle] = useState('')
  const [gradeForm, setGradeForm] = useState({ subject: 'Mathe', label: '', value: '2', weight: '2' })
  const [goal, setGoal] = useState({ subject: 'Mathe', target: '2', weight: '2' })
  const [cardForm, setCardForm] = useState({ subject: 'Wirtschaft', front: '', back: '' })
  const [cardFilter, setCardFilter] = useState('all')
  const [study, setStudy] = useState<{ ids: string[]; i: number; show: boolean; right: number } | null>(null)
  const [lexQ, setLexQ] = useState('')
  const [journalForm, setJournalForm] = useState({ symbol: '', side: 'buy' as JournalSide, price: '', reason: '' })
  const [stress, setStress] = useState('20')
  const [quickTitle, setQuickTitle] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [taskPrio, setTaskPrio] = useState<Priority>('mid')
  const [taskSearch, setTaskSearch] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [noteSearch, setNoteSearch] = useState('')
  const [taskDue, setTaskDue] = useState('')
  const [editor, setEditor] = useState<{ kind: EditorKind; id: string } | null>(null)
  const [draft, setDraft] = useState({ title: '', body: '', prio: 'mid' as Priority, due: '', shares: '', buy: '' })
  const [confirm, setConfirm] = useState<{ title: string; description: string; label: string; action: () => void } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQ, setPaletteQ] = useState('')
  const [paletteIdx, setPaletteIdx] = useState(0)
  const [query, setQuery] = useState('')
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }),
  )

  const [posForm, setPosForm] = useState({ symbol: '', shares: '', buy: '' })
  const [watchForm, setWatchForm] = useState({ symbol: '', price: '', target: '' })
  const [loading, setLoading] = useState(false)

  const [sav, setSav] = useState({ start: '1000', monthly: '200', rate: '7', years: '20' })
  const [risk, setRisk] = useState({ capital: '10000', risk: '1', entry: '100', stop: '95', tp: '115' })
  const [pc, setPc] = useState({ a: '100', b: '125', part: '15', whole: '200', pctOf: '19', baseOf: '250' })

  /* Fokus-Timer läuft isoliert in timerStore (kein 1s App-Re-Render) */

  /* KI-Assistent & Studio & API */
  const [aiOpen, setAiOpen] = useState(false)
  const [aiExpanded, setAiExpanded] = useState(false)
  const [aiView, setAiView] = useState<AiView>('chat')
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [aiInput, setAiInput] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [agentStep, setAgentStep] = useState('')
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceInterim, setVoiceInterim] = useState('')
  const voiceStopRef = useRef<(() => void) | null>(null)
  const [keyDraft, setKeyDraft] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [apiTestStatus, setApiTestStatus] = useState<{ state: 'idle' | 'testing' | 'ok' | 'err'; text: string }>({
    state: 'idle',
    text: '',
  })
  const [widgetCodeOpen, setWidgetCodeOpen] = useState<Record<string, boolean>>({})
  const apiHistory = useRef<any[]>([])
  const chatEnd = useRef<HTMLDivElement>(null)
  const stateRef = useRef<any>({})

  /* UI-Highlighting */
  const [activeHighlights, setActiveHighlights] = useState<HighlightTarget[]>([])
  const [highlightDim, setHighlightDim] = useState(false)
  const highlightTimer = useRef<number | undefined>(undefined)

  /* Lokale Projektdateien */
  const [projectDir, setProjectDir] = useState<any>(null)
  const [projectFiles, setProjectFiles] = useState<string[]>([])
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [selectedFileContent, setSelectedFileContent] = useState<string>('')
  const [fileBackups, setFileBackups] = useState<FileBackup[]>([])
  const projectDirRef = useRef<any>(null)
  projectDirRef.current = projectDir

  const [toast, setToast] = useState<{ id: number; text: string; undo?: () => void } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const fileRef = useRef<HTMLInputElement>(null)

  /* ---------- Live Uhr ---------- */
  useEffect(() => {
    const iv = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }))
    }, 15000)
    return () => window.clearInterval(iv)
  }, [])

  /* ---------- Stimmung der KI ---------- */
  const [mood, setMood] = useState<Mood>('idle')
  const moodRef = useRef<Mood>('idle')
  const moodTimer = useRef<number | undefined>(undefined)
  const pokes = useRef({ n: 0, t: 0 })
  moodRef.current = mood

  const react = useCallback((m: Mood, ms = 1800) => {
    window.clearTimeout(moodTimer.current)
    setMood(m)
    moodTimer.current = window.setTimeout(() => setMood('idle'), ms)
  }, [])

  const notify = useCallback(
    (text: string, undo?: () => void) => {
      window.clearTimeout(toastTimer.current)
      setToast({ id: Date.now(), text, undo })
      toastTimer.current = window.setTimeout(() => setToast(null), undo ? 5600 : 2600)
      const t = text.toLowerCase()
      if (/gelöscht|entfernt/.test(t)) react('sad', 1700)
      else if (/fehler|nicht|konnte|erst|ausfüllen/.test(t)) react('surprised', 1400)
      else react('happy', 1900)
    },
    [react],
  )

  /* ---------- Fokus-Timer Abschluss-Handler (isoliert über timerStore) ---------- */
  useEffect(() => {
    timerStore.setSoundEnabled(focusSound)
  }, [focusSound])

  useEffect(() => {
    setHapticsEnabled(settings.haptics !== false)
  }, [settings.haptics])

  useEffect(() => {
    onNotifyBridge(notify)
  }, [notify, onNotifyBridge])

  const notifSettings: NotificationSettings = useMemo(
    () => ({ ...DEFAULT_NOTIFICATION_SETTINGS, ...(settings.notifications ?? {}) }),
    [settings.notifications],
  )
  const activeHomeWidgets: DashboardWidgetId[] = settings.homeWidgets ?? DEFAULT_HOME_WIDGETS

  // Deep-Link- & Hintergrund-Media-Aktionen von nativen Android-Widgets & Samsung Media-Player verarbeiten
  useEffect(() => {
    const handleAction = (action: string, value?: number) => {
      if (!action) return
      if (action === 'open_optimus') {
        setAiOpen(true)
        setAiView('chat')
      } else if (action === 'open_music') {
        setActiveTab('Music')
      } else if (action === 'open_calendar') {
        setLibView('calendar')
        setActiveTab('Library')
      } else if (action === 'open_markets') {
        setMarketView('portfolio')
        setActiveTab('Markets')
      } else if (action === 'music_toggle') {
        audioStore.toggleTrackPlay()
      } else if (action === 'music_play') {
        audioStore.resumeTrack()
      } else if (action === 'music_pause') {
        audioStore.pauseTrack()
      } else if (action === 'music_next') {
        audioStore.nextTrack()
      } else if (action === 'music_prev') {
        audioStore.prevTrack()
      } else if (action === 'music_shuffle') {
        audioStore.toggleShuffle()
      } else if (action === 'music_repeat') {
        audioStore.cycleRepeat()
      } else if (action === 'music_seek' && typeof value === 'number' && Number.isFinite(value)) {
        audioStore.seekTo(Math.max(0, value / 1000))
        window.dispatchEvent(new CustomEvent('optimus-media-sync'))
      }
    }
    const listener = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail
      handleAction(detail)
    }
    window.addEventListener('optimus-widget-action', listener)
    const unsubscribeMedia = subscribeAndroidMediaActions((ev) => handleAction(ev.action, ev.value))
    void consumePendingWidgetAction().then((a) => handleAction(a))
    return () => {
      window.removeEventListener('optimus-widget-action', listener)
      unsubscribeMedia()
    }
  }, [])

  // Native Android Kalender-/Prüfungs-/HA-Benachrichtigungen debounced synchron halten (kein Bridge-Lag beim schnellen Tippen)
  useEffect(() => {
    const id = window.setTimeout(() => {
      void syncScheduledNotifications({
        events: calendarEvents,
        exams,
        homework,
        tasks,
        settings: notifSettings,
      })
    }, 1500)
    return () => window.clearTimeout(id)
  }, [calendarEvents, exams, homework, tasks, notifSettings])

  useEffect(() => {
    timerStore.setCompleteHandler((mins, phase) => {
      if (phase === 'focus') {
        const d = todayStr()
        setFocusSessions((c) => c + 1)
        setFocusLog((prev) => (prev.date === d ? { date: d, minutes: prev.minutes + mins } : { date: d, minutes: mins }))
        setFocusHistory((prev) => ({ ...prev, [d]: (prev[d] ?? 0) + mins }))
        notify(`Fokus-Einheit abgeschlossen (${mins} Min.)! Zeit für eine Pause.`)
      } else {
        notify('Pause beendet — bereit für die nächste Runde?')
      }
      void notifyFocusDone(mins, phase, notifSettings.enabled && notifSettings.focus)
    })
    return () => timerStore.setCompleteHandler(null)
  }, [notify, setFocusHistory, setFocusLog, setFocusSessions, notifSettings.enabled, notifSettings.focus])

  /* ---------- Highlight-Trigger ---------- */
  const triggerHighlights = useCallback(
    (
      targets: HighlightTarget[],
      opts?: { tab?: TabValue; subview?: string; calView?: CalView; scroll?: boolean; dim?: boolean; durationMs?: number },
    ) => {
      window.clearTimeout(highlightTimer.current)
      if (opts?.tab) {
        setActiveTab(opts.tab)
        if (opts.subview) {
          if (['portfolio', 'analysis', 'watch', 'journal', 'settings'].includes(opts.subview)) setMarketView(opts.subview as MarketView)
          if (['homework', 'exams', 'learn', 'grades', 'cards', 'lexicon'].includes(opts.subview)) setSchoolView(opts.subview as SchoolView)
          if (['savings', 'risk', 'percent', 'focus', 'budget', 'converter'].includes(opts.subview)) setToolView(opts.subview as ToolView)
          if (['tasks', 'calendar', 'notes'].includes(opts.subview)) setLibView(opts.subview as LibView)
        }
        if (opts.calView) {
          setCalInitialView(opts.calView)
          setCalViewSeq((n) => n + 1)
        }
      }
      setHighlightDim(Boolean(opts?.dim))
      setActiveHighlights(targets)

      if (opts?.scroll !== false && targets[0]) {
        window.setTimeout(() => {
          const el = findHighlightElement(targets[0].target)
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 110)
      }

      /* Nie dauerhaft: höchstens 12 Sekunden, Standard 7 */
      const dur = opts?.durationMs === undefined ? 7000 : opts.durationMs <= 0 ? 12000 : Math.min(opts.durationMs, 12000)
      if (dur > 0) {
        highlightTimer.current = window.setTimeout(() => {
          setActiveHighlights([])
          setHighlightDim(false)
        }, dur)
      }
    },
    [],
  )

  useEffect(() => {
    let last = Date.now()
    const wake = () => {
      last = Date.now()
      if (moodRef.current === 'sleepy') react('surprised', 1300)
    }
    const iv = window.setInterval(() => {
      if (Date.now() - last > 45000 && moodRef.current === 'idle') {
        window.clearTimeout(moodTimer.current)
        setMood('sleepy')
      }
    }, 5000)
    const events = ['pointerdown', 'pointermove', 'keydown'] as const
    events.forEach((e) => window.addEventListener(e, wake))
    return () => {
      window.clearInterval(iv)
      events.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [react])

  const poke = () => {
    const now = Date.now()
    const p = pokes.current
    p.n = now - p.t < 1200 ? p.n + 1 : 1
    p.t = now
    if (p.n >= 5) {
      p.n = 0
      react('dizzy', 2400)
      return
    }
    const opts: Mood[] = ['surprised', 'wink', 'love', 'happy']
    react(opts[Math.floor(Math.random() * opts.length)], 1500)
  }

  const isCodingStep = /widget|css|theme|project_file|code/i.test(agentStep)
  const shownMood: Mood = aiBusy
    ? isCodingStep
      ? 'coding'
      : 'thinking'
    : mood !== 'idle'
      ? mood
      : aiOpen && aiInput.trim()
        ? 'listening'
        : 'idle'

  /* Tastenkürzel */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = ['INPUT', 'TEXTAREA'].includes(el.tagName)
      const dialogOpen = document.querySelector('dialog.lg-dialog[open]') != null
      if (e.key === '/' && !typing && !dialogOpen) {
        e.preventDefault()
        setActiveTab('Search')
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        setAiOpen((o) => !o)
      }
      if (e.key === 'Escape') {
        if (dialogOpen) return
        if (activeHighlights.length) setActiveHighlights([])
        else setAiOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeHighlights.length])

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat, aiBusy, aiOpen, agentStep])

  const money = useMemo(() => {
    const f = new Intl.NumberFormat('de-AT', { style: 'currency', currency: settings.currency })
    return (n: number) => f.format(n)
  }, [settings.currency])

  /* ---------- Live CSS & Theme ---------- */
  const liveStyleBlock = useMemo(() => {
    const vars: string[] = []
    if (themeTokens.accent) {
      vars.push(`--accent: ${themeTokens.accent};`)
      vars.push(`--accent-soft: color-mix(in srgb, ${themeTokens.accent} 22%, transparent);`)
    }
    if (themeTokens.bg) vars.push(`--bg: ${themeTokens.bg};`)
    if (themeTokens.glass) vars.push(`--glass: ${themeTokens.glass};`)
    if (themeTokens.glassStrong) vars.push(`--glass-strong: ${themeTokens.glassStrong};`)
    const rootCss = vars.length ? `:root {\n  ${vars.join('\n  ')}\n}` : ''
    return [rootCss, customCss].filter(Boolean).join('\n\n')
  }, [themeTokens, customCss])

  /* ---------- Lokaler Projektordner ---------- */
  const connectProject = async () => {
    if (!('showDirectoryPicker' in window)) {
      notify('Dein Browser unterstützt showDirectoryPicker nicht (nutze Chrome/Edge)')
      return
    }
    try {
      const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' })
      setProjectDir(handle)
      const files = await indexDirectory(handle)
      setProjectFiles(files)
      setSelectedFile('')
      setSelectedFileContent('')
      notify(`Projekt verbunden (${files.length} Dateien)`)
    } catch (e: any) {
      if (e?.name !== 'AbortError') notify('Ordner konnte nicht geöffnet werden')
    }
  }

  const refreshProjectFiles = async () => {
    if (!projectDirRef.current) return
    const files = await indexDirectory(projectDirRef.current)
    setProjectFiles(files)
  }

  const previewProjectFile = async (relPath: string) => {
    if (!projectDirRef.current) return
    try {
      const fh = await resolveFileHandle(projectDirRef.current, relPath)
      const file = await fh.getFile()
      const text = await file.text()
      setSelectedFile(relPath)
      setSelectedFileContent(text)
    } catch {
      notify('Datei konnte nicht gelesen werden')
    }
  }

  const undoLastFileEdit = async () => {
    const last = fileBackups[fileBackups.length - 1]
    if (!last || !projectDirRef.current) return
    try {
      if (last.previous === null) {
        notify('Neu angelegte Datei bitte manuell löschen')
        return
      }
      const fh = await resolveFileHandle(projectDirRef.current, last.path, true)
      const wr = await fh.createWritable()
      await wr.write(last.previous)
      await wr.close()
      setFileBackups((b) => b.slice(0, -1))
      if (selectedFile === last.path) setSelectedFileContent(last.previous)
      notify(`Änderung an ${last.path} rückgängig gemacht`)
    } catch {
      notify('Rückgängig fehlgeschlagen')
    }
  }

  /* ---------- Aufgaben ---------- */
  const addTask = (title: string, priority: Priority, due?: string) => {
    const t = title.trim()
    if (!t) return false
    setTasks((prev) => [{ id: uid(), title: t, done: false, priority, createdAt: Date.now(), ...(due ? { due } : {}) }, ...prev])
    notify('Aufgabe hinzugefügt')
    return true
  }
  /** Löscht ein Element und bietet "Rückgängig" an: an der alten Stelle wieder einfügen. */
  const removeWithUndo = <T extends { id: string }>(
    list: T[],
    setList: (fn: (prev: T[]) => T[]) => void,
    id: string,
    msg: string,
  ) => {
    const idx = list.findIndex((x) => x.id === id)
    const item = list[idx]
    if (!item) return
    setList((prev) => prev.filter((x) => x.id !== id))
    notify(msg, () =>
      setList((prev) => {
        if (prev.some((x) => x.id === id)) return prev
        const next = [...prev]
        next.splice(Math.min(idx, next.length), 0, item)
        return next
      }),
    )
  }
  const toggleTask = (id: string) => {
    const t = tasks.find((x) => x.id === id)
    if (t && !t.done) {
      const lastOne = tasks.filter((x) => !x.done).length === 1
      react(lastOne ? 'love' : 'wink', 1900)
    }
    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))
  }
  const removeTask = (id: string) => removeWithUndo(tasks, setTasks, id, 'Aufgabe gelöscht')
  const clearDone = () => {
    const removed = tasks.filter((t) => t.done)
    if (!removed.length) return
    setTasks((prev) => prev.filter((t) => !t.done))
    notify(`${removed.length} erledigte Aufgaben entfernt`, () =>
      setTasks((prev) => [...prev, ...removed.filter((r) => !prev.some((x) => x.id === r.id))]),
    )
  }

  /* ---------- Notizen ---------- */
  const addNote = (e: FormEvent) => {
    e.preventDefault()
    const title = noteTitle.trim()
    const body = noteBody.trim()
    if (!title && !body) return
    setNotes((prev) => [{ id: uid(), title: title || 'Ohne Titel', body, pinned: false, createdAt: Date.now() }, ...prev])
    setNoteTitle('')
    setNoteBody('')
    notify('Notiz gespeichert')
  }
  const togglePin = (id: string) =>
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)))
  const removeNote = (id: string) => removeWithUndo(notes, setNotes, id, 'Notiz gelöscht')

  /* ---------- Schule ---------- */
  const addHomework = (title: string, subject: string, due?: string) => {
    const t = title.trim()
    if (!t) return false
    setHomework((prev) => [{ id: uid(), title: t, subject, done: false, createdAt: Date.now(), ...(due ? { due } : {}) }, ...prev])
    notify('Hausaufgabe hinzugefügt')
    return true
  }
  const toggleHomework = (id: string) => {
    const h = homework.find((x) => x.id === id)
    if (h && !h.done) react('wink', 1600)
    setHomework((prev) => prev.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))
  }
  const removeHomework = (id: string) => removeWithUndo(homework, setHomework, id, 'Hausaufgabe gelöscht')
  const clearDoneHomework = () => {
    const doneCount = homework.filter((h) => h.done).length
    if (!doneCount) return
    setHomework((prev) => prev.filter((h) => !h.done))
    notify(`${doneCount} erledigte Hausaufgabe${doneCount === 1 ? '' : 'n'} entfernt`)
  }
  const addGrade = (subject: string, label: string, value: number, weight: number) => {
    if (!(value >= 1 && value <= 5)) return false
    setGrades((prev) => [{ id: uid(), subject, label: label.trim() || 'Note', value, weight: weight > 0 ? weight : 1, date: Date.now() }, ...prev])
    notify(`Note ${value} in ${subject} eingetragen`)
    return true
  }
  const removeGrade = (id: string) => removeWithUndo(grades, setGrades, id, 'Note gelöscht')
  const addCards = (items: { front: string; back: string }[], subject: string) => {
    const fresh = items
      .map((c) => ({ front: c.front.trim(), back: c.back.trim() }))
      .filter((c) => c.front && c.back && !cards.some((x) => x.subject === subject && x.front.toLowerCase() === c.front.toLowerCase()))
    if (!fresh.length) {
      notify('Keine neuen Karten (leer oder schon vorhanden)')
      return 0
    }
    setCards((prev) => [...fresh.map((c) => ({ id: uid(), subject, front: c.front, back: c.back, box: 1, seen: 0 })), ...prev])
    notify(`${fresh.length} Lernkarte${fresh.length === 1 ? '' : 'n'} gespeichert`)
    return fresh.length
  }
  const removeCard = (id: string) => removeWithUndo(cards, setCards, id, 'Karte gelöscht')
  const startStudy = () => {
    const pool = cards
      .filter((c) => cardFilter === 'all' || c.subject === cardFilter)
      .sort((a, b) => a.box - b.box || a.seen - b.seen)
    if (!pool.length) return notify('Keine Karten zum Lernen')
    setStudy({ ids: pool.slice(0, 20).map((c) => c.id), i: 0, show: false, right: 0 })
  }
  const rateCardById = useCallback(
    (id: string, rating: SrsRating) => {
      const now = Date.now()
      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c
          const prevEase = c.ease ?? 2.3
          const prevInt = c.interval ?? 1
          let ease = prevEase
          let interval = prevInt
          let box = c.box
          if (rating === 'again') {
            box = 1
            ease = Math.max(1.3, prevEase - 0.2)
            interval = 0.5
          } else if (rating === 'hard') {
            box = Math.max(1, c.box)
            ease = Math.max(1.3, prevEase - 0.1)
            interval = Math.max(1, Math.round(prevInt * 1.2))
          } else if (rating === 'good') {
            box = Math.min(3, c.box + 1)
            interval = Math.max(1, Math.round(prevInt * prevEase))
          } else {
            box = 3
            ease = Math.min(3.0, prevEase + 0.15)
            interval = Math.max(3, Math.round(prevInt * prevEase * 1.35))
          }
          return {
            ...c,
            box,
            ease,
            interval,
            dueAt: now + interval * 86400000,
            seen: now,
            lastRating: rating,
          }
        }),
      )
    },
    [setCards],
  )
  const answerCard = (known: boolean) => answerCardSrs(known ? 'good' : 'again')
  const answerCardSrs = (rating: SrsRating) => {
    if (!study) return
    rateCardById(study.ids[study.i], rating)
    const known = rating !== 'again'
    const right = study.right + (known ? 1 : 0)
    if (study.i + 1 >= study.ids.length) {
      notify(`Fertig: ${right} von ${study.ids.length} gewusst`)
      setStudy(null)
    } else setStudy({ ...study, i: study.i + 1, show: false, right })
  }

  /* ---------- Kalender ---------- */
  const addCalendarEvent = useCallback(
    (ev: Omit<CalendarEvent, 'id' | 'createdAt'>) => {
      setCalendarEvents((prev) => [{ ...ev, id: uid(), createdAt: Date.now() }, ...prev])
      notify(`Termin „${ev.title}“ gespeichert`)
    },
    [notify, setCalendarEvents],
  )
  const removeCalendarEvent = useCallback(
    (id: string) => removeWithUndo(calendarEvents, setCalendarEvents, id, 'Termin gelöscht'),
    [calendarEvents, setCalendarEvents],
  )
  const addLesson = useCallback(
    (lesson: Omit<TimetableLesson, 'id'>) => {
      setTimetable((prev) => [...prev, { ...lesson, id: uid() }])
      notify(`Stunde „${lesson.subject}“ gespeichert`)
    },
    [notify, setTimetable],
  )
  const removeLesson = useCallback(
    (id: string) => removeWithUndo(timetable, setTimetable, id, 'Stunde entfernt'),
    [setTimetable, timetable],
  )
  const addQuickNote = useCallback(
    (title: string, body: string) => {
      setNotes((prev) => [{ id: uid(), title: title.trim() || 'Ohne Titel', body: body.trim(), pinned: false, createdAt: Date.now() }, ...prev])
      notify('Notiz gespeichert')
    },
    [notify, setNotes],
  )

  /* ---------- Prüfungen & Habits ---------- */
  const addExam = (e: FormEvent) => {
    e.preventDefault()
    const title = examForm.title.trim()
    if (!title || !examForm.date) return notify('Titel und Datum für die Prüfung angeben')
    setExams((prev) => [{ id: uid(), subject: examForm.subject, title, date: examForm.date, topic: examForm.topic.trim() || undefined, progress: 0, createdAt: Date.now() }, ...prev])
    setExamForm((f) => ({ ...f, title: '', date: '', topic: '' }))
    notify('Prüfung angelegt')
  }
  const updateExamProgress = (id: string, progress: number) =>
    setExams((prev) => prev.map((ex) => (ex.id === id ? { ...ex, progress } : ex)))
  const removeExam = (id: string) => removeWithUndo(exams, setExams, id, 'Prüfung gelöscht')

  const addHabit = (e: FormEvent) => {
    e.preventDefault()
    const title = habitTitle.trim()
    if (!title) return
    setHabits((prev) => [{ id: uid(), title, streak: 0, createdAt: Date.now() }, ...prev])
    setHabitTitle('')
    notify('Habit angelegt')
  }
  const toggleHabitToday = (id: string) => {
    const td = todayStr()
    const yest = addDaysYmd(td, -1)
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h
        if (h.lastDoneDate === td) return { ...h, lastDoneDate: undefined, streak: Math.max(0, h.streak - 1) }
        return { ...h, lastDoneDate: td, streak: h.lastDoneDate === yest ? h.streak + 1 : 1 }
      }),
    )
  }
  const removeHabit = (id: string) => removeWithUndo(habits, setHabits, id, 'Habit gelöscht')

  /* ---------- Trade-Journal ---------- */
  const addJournal = (e: FormEvent) => {
    e.preventDefault()
    const symbol = journalForm.symbol.trim().toUpperCase()
    const reason = journalForm.reason.trim()
    if (!symbol || !reason) return notify('Symbol und Begründung ausfüllen')
    const price = num(journalForm.price)
    setJournal((prev) => [
      { id: uid(), symbol, side: journalForm.side, reason, date: Date.now(), ...(price > 0 ? { price } : {}) },
      ...prev,
    ])
    setJournalForm((f) => ({ ...f, symbol: '', price: '', reason: '' }))
    notify('Journal-Eintrag gespeichert')
  }
  const removeJournal = (id: string) => removeWithUndo(journal, setJournal, id, 'Eintrag gelöscht')

  /* ---------- Editor (Aufgabe / Notiz / Position) ---------- */
  const openEditor = (kind: EditorKind, id: string) => {
    if (kind === 'task') {
      const t = tasks.find((x) => x.id === id)
      if (!t) return
      setDraft({ title: t.title, body: '', prio: t.priority, due: t.due ?? '', shares: '', buy: '' })
    } else if (kind === 'note') {
      const n = notes.find((x) => x.id === id)
      if (!n) return
      setDraft({ title: n.title, body: n.body, prio: 'mid', due: '', shares: '', buy: '' })
    } else {
      const pos = positions.find((x) => x.id === id)
      if (!pos) return
      setDraft({ title: pos.symbol, body: '', prio: 'mid', due: '', shares: String(pos.shares), buy: String(pos.buy) })
    }
    setEditor({ kind, id })
  }
  const saveEditor = () => {
    if (!editor) return
    if (editor.kind === 'task') {
      const title = draft.title.trim()
      if (!title) return notify('Titel fehlt')
      setTasks((prev) =>
        prev.map((t) => (t.id === editor.id ? { ...t, title, priority: draft.prio, due: draft.due || undefined } : t)),
      )
      notify('Aufgabe aktualisiert')
    } else if (editor.kind === 'note') {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === editor.id ? { ...n, title: draft.title.trim() || 'Ohne Titel', body: draft.body.trim() } : n,
        ),
      )
      notify('Notiz aktualisiert')
    } else {
      const shares = num(draft.shares)
      const buy = num(draft.buy)
      if (shares <= 0 || buy <= 0) return notify('Gültige Stückzahl und Kaufkurs eingeben')
      setPositions((prev) => prev.map((x) => (x.id === editor.id ? { ...x, shares, buy } : x)))
      notify('Position aktualisiert')
    }
    setEditor(null)
  }

  /* ---------- Märkte ---------- */
  const addPosition = (e: FormEvent) => {
    e.preventDefault()
    const symbol = posForm.symbol.trim().toUpperCase()
    const shares = num(posForm.shares)
    const buy = num(posForm.buy)
    if (!symbol || shares <= 0 || buy <= 0) {
      notify('Symbol, Stück und Kaufkurs ausfüllen')
      return
    }
    setPositions((prev) => [{ id: uid(), symbol, shares, buy, price: buy, prev: buy }, ...prev])
    setPosForm({ symbol: '', shares: '', buy: '' })
    notify(`${symbol} hinzugefügt`)
  }
  const setPrice = (id: string, price: number) =>
    setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, price, prev: p.prev || price } : p)))
  const removePosition = (id: string) => removeWithUndo(positions, setPositions, id, 'Position entfernt')

  const loadDemoMarket = () => {
    setPositions([
      { id: uid(), symbol: 'AAPL', shares: 12, buy: 172, price: 224.5, prev: 221.2 },
      { id: uid(), symbol: 'MSFT', shares: 6, buy: 340, price: 428.0, prev: 425.0 },
      { id: uid(), symbol: 'NVDA', shares: 18, buy: 92, price: 138.4, prev: 141.0 },
      { id: uid(), symbol: 'VWCE', shares: 45, buy: 108, price: 132.8, prev: 131.9 },
    ])
    setWatch([
      { id: uid(), symbol: 'AMZN', price: 205.5, prev: 202.0, target: 200 },
      { id: uid(), symbol: 'GOOGL', price: 178.2, prev: 179.5, target: 180 },
    ])
    notify('Demo-Portfolio geladen')
  }

  const addWatch = (e: FormEvent) => {
    e.preventDefault()
    const symbol = watchForm.symbol.trim().toUpperCase()
    if (!symbol) return
    const price = num(watchForm.price)
    const target = num(watchForm.target)
    setWatch((prev) => [{ id: uid(), symbol, price, prev: price, ...(target > 0 ? { target } : {}) }, ...prev])
    setWatchForm({ symbol: '', price: '', target: '' })
    notify(`${symbol} beobachtet`)
  }
  const setWatchPrice = (id: string, price: number) =>
    setWatch((prev) => prev.map((w) => (w.id === id ? { ...w, price, prev: w.prev || price } : w)))
  const removeWatch = (id: string) => removeWithUndo(watch, setWatch, id, 'Aus Watchlist entfernt')

  const refresh = async () => {
    if (!settings.apiKey) {
      notify('Erst Finnhub API-Key in den Einstellungen eintragen')
      setActiveTab('Markets')
      setMarketView('settings')
      return
    }
    const symbols = [...new Set([...positions.map((p) => p.symbol), ...watch.map((w) => w.symbol)])]
    if (!symbols.length) {
      notify('Nichts zu aktualisieren')
      return
    }
    setLoading(true)
    const res = await Promise.allSettled(
      symbols.map(async (s) => ({ s, ...(await fetchQuote(s, settings.apiKey)) })),
    )
    const map = new Map<string, { price: number; prev: number }>()
    res.forEach((r) => {
      if (r.status === 'fulfilled') map.set(r.value.s, { price: r.value.price, prev: r.value.prev })
    })
    setPositions((prev) => prev.map((p) => (map.has(p.symbol) ? { ...p, ...map.get(p.symbol)! } : p)))
    setWatch((prev) => prev.map((w) => (map.has(w.symbol) ? { ...w, ...map.get(w.symbol)! } : w)))
    setSettings((s) => ({ ...s, lastRefresh: Date.now() }))
    setLoading(false)
    notify(`${map.size} von ${symbols.length} Kursen aktualisiert`)
  }

  /* ---------- Backup ---------- */
  const exportData = () => {
    const blob = new Blob(
      [JSON.stringify({ tasks, notes, positions, watch, widgets, customCss, themeTokens, focusSessions, focusLog, focusHistory, focusDailyGoal, calendarEvents, timetable, focusSound, focusGoals, playlists, homework, exams, habits, grades, cards, journal, budgetEntries, budgetLimit, waterLog }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `workspace-backup-${activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'profil'}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify('Backup exportiert')
  }
  const importData = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const d = JSON.parse(String(reader.result))
        if (Array.isArray(d.tasks) && Array.isArray(d.notes)) {
          setTasks(d.tasks)
          setNotes(d.notes)
          if (Array.isArray(d.positions)) setPositions(d.positions)
          if (Array.isArray(d.watch)) setWatch(d.watch)
          if (Array.isArray(d.widgets)) setWidgets(d.widgets)
          if (typeof d.customCss === 'string') setCustomCss(d.customCss)
          if (d.themeTokens && typeof d.themeTokens === 'object') setThemeTokens(d.themeTokens)
          if (typeof d.focusSessions === 'number') setFocusSessions(d.focusSessions)
          if (d.focusLog && typeof d.focusLog === 'object') setFocusLog(d.focusLog)
          if (d.focusHistory && typeof d.focusHistory === 'object') setFocusHistory(d.focusHistory)
          if (typeof d.focusDailyGoal === 'number') setFocusDailyGoal(d.focusDailyGoal)
          if (Array.isArray(d.calendarEvents)) setCalendarEvents(d.calendarEvents)
          if (Array.isArray(d.timetable)) setTimetable(d.timetable)
          if (typeof d.focusSound === 'boolean') setFocusSound(d.focusSound)
          if (Array.isArray(d.focusGoals)) setFocusGoals(d.focusGoals)
          if (Array.isArray(d.playlists)) setPlaylists(d.playlists)
          if (Array.isArray(d.homework)) setHomework(d.homework)
          if (Array.isArray(d.exams)) setExams(d.exams)
          if (Array.isArray(d.habits)) setHabits(d.habits)
          if (Array.isArray(d.grades)) setGrades(d.grades)
          if (Array.isArray(d.cards)) setCards(d.cards)
          if (Array.isArray(d.journal)) setJournal(d.journal)
          if (Array.isArray(d.budgetEntries)) setBudgetEntries(d.budgetEntries)
          if (typeof d.budgetLimit === 'number') setBudgetLimit(d.budgetLimit)
          if (d.waterLog && typeof d.waterLog === 'object') setWaterLog(d.waterLog)
          notify('Backup importiert')
        } else notify('Datei passt nicht')
      } catch {
        notify('Datei konnte nicht gelesen werden')
      }
    }
    reader.readAsText(file)
  }

  /* ---------- Abgeleitete Daten ---------- */
  const done = tasks.filter((t) => t.done).length
  const open = tasks.length - done
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const openHigh = tasks.filter((t) => !t.done && t.priority === 'high').length
  const openMid = tasks.filter((t) => !t.done && t.priority === 'mid').length
  const openLow = tasks.filter((t) => !t.done && t.priority === 'low').length

  const budgetMonthKey = todayStr().slice(0, 7)
  const budgetStats = useMemo(() => {
    let totalIn = 0
    let totalOut = 0
    for (const e of budgetEntries) {
      if (!e.date.startsWith(budgetMonthKey)) continue
      if (e.type === 'in') totalIn += e.amount
      else totalOut += e.amount
    }
    const net = totalIn - totalOut
    const left = budgetLimit > 0 ? budgetLimit - totalOut : net
    return { totalIn, totalOut, net, left }
  }, [budgetEntries, budgetMonthKey, budgetLimit])

  const todayWaterMl = waterLog.date === todayStr() ? waterLog.ml : 0

  const addBudgetEntry = useCallback(
    (entry: Omit<BudgetEntry, 'id' | 'createdAt'>) => {
      setBudgetEntries((prev) => [{ ...entry, id: uid(), createdAt: Date.now() }, ...prev])
    },
    [setBudgetEntries],
  )
  const removeBudgetEntry = useCallback(
    (id: string) => setBudgetEntries((prev) => prev.filter((e) => e.id !== id)),
    [setBudgetEntries],
  )
  const addWater = useCallback(
    (ml: number) => {
      const today = todayStr()
      setWaterLog((prev) => ({
        date: today,
        ml: (prev.date === today ? prev.ml : 0) + ml,
        goalMl: prev.goalMl || 2000,
      }))
    },
    [setWaterLog],
  )
  const resetWater = useCallback(() => {
    setWaterLog((prev) => ({ date: todayStr(), ml: 0, goalMl: prev.goalMl || 2000 }))
  }, [setWaterLog])
  const openTasksList = useMemo(() => tasks.filter((t) => !t.done), [tasks])

  const nextTasks = useMemo(
    () =>
      tasks
        .filter((t) => !t.done)
        .sort(
          (a, b) =>
            (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
            PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority] ||
            b.createdAt - a.createdAt,
        )
        .slice(0, 4),
    [tasks],
  )
  const pinned = notes.filter((n) => n.pinned).slice(0, 3)
  const overdue = tasks.filter((t) => !t.done && t.due && t.due < todayStr()).length
  const visibleNotes = useMemo(() => {
    const qn = noteSearch.trim().toLowerCase()
    return [...notes]
      .filter((n) => !qn || n.title.toLowerCase().includes(qn) || n.body.toLowerCase().includes(qn))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt)
  }, [notes, noteSearch])
  const visibleTasks = useMemo(() => {
    const qTask = taskSearch.trim().toLowerCase()
    return tasks
      .filter((t) => (filter === 'all' ? true : filter === 'open' ? !t.done : t.done))
      .filter((t) => (!qTask ? true : t.title.toLowerCase().includes(qTask)))
      .sort(
        (a, b) =>
          Number(a.done) - Number(b.done) ||
          (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
          PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority] ||
          b.createdAt - a.createdAt,
      )
  }, [tasks, filter, taskSearch])

  const sortedPositions = useMemo(() => {
    const arr = [...positions]
    if (marketSort === 'symbol') return arr.sort((a, b) => a.symbol.localeCompare(b.symbol))
    if (marketSort === 'pl') {
      return arr.sort((a, b) => {
        const pla = a.buy > 0 ? (a.price - a.buy) / a.buy : 0
        const plb = b.buy > 0 ? (b.price - b.buy) / b.buy : 0
        return plb - pla
      })
    }
    return arr.sort((a, b) => b.shares * b.price - a.shares * a.price)
  }, [positions, marketSort])

  const totals = useMemo(() => {
    const value = positions.reduce((s, p) => s + p.shares * p.price, 0)
    const cost = positions.reduce((s, p) => s + p.shares * p.buy, 0)
    const day = positions.reduce((s, p) => s + p.shares * (p.price - p.prev), 0)
    const pl = value - cost
    return {
      value,
      cost,
      day,
      dayPct: value - day > 0 ? (day / (value - day)) * 100 : 0,
      pl,
      plPct: cost > 0 ? (pl / cost) * 100 : 0,
    }
  }, [positions])

  const q = query.trim().toLowerCase()
  const taskHits = q ? tasks.filter((t) => t.title.toLowerCase().includes(q)) : []
  const noteHits = q ? notes.filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)) : []
  const widgetHits = q ? widgets.filter((w) => w.title.toLowerCase().includes(q) || (w.description || '').toLowerCase().includes(q)) : []
  const stockHits = q
    ? [
        ...positions.filter((p) => p.symbol.toLowerCase().includes(q)).map((p) => ({ id: p.id, symbol: p.symbol, kind: 'Portfolio' })),
        ...watch.filter((w) => w.symbol.toLowerCase().includes(q)).map((w) => ({ id: w.id, symbol: w.symbol, kind: 'Watchlist' })),
      ]
    : []
  const featureHits = q
    ? [
        { label: 'Sparplan-Rechner', tab: 'Tools' as TabValue, sub: 'savings', hi: 'tools:savings' },
        { label: 'Risiko & Positionsgröße', tab: 'Tools' as TabValue, sub: 'risk', hi: 'tools:risk' },
        { label: 'Prozentrechner', tab: 'Tools' as TabValue, sub: 'percent', hi: 'tools:percent' },
        { label: 'Fokus-Timer (Pomodoro)', tab: 'Tools' as TabValue, sub: 'focus', hi: 'tools:focus' },
        { label: 'KI-API Einstellungen', tab: 'Markets' as TabValue, sub: 'settings', hi: 'markets:settings' },
        { label: 'Portfolio-Analyse & Stresstest', tab: 'Markets' as TabValue, sub: 'analysis', hi: 'markets:analysis' },
        { label: 'Trade-Journal', tab: 'Markets' as TabValue, sub: 'journal', hi: 'markets:journal' },
        { label: 'Hausaufgaben', tab: 'School' as TabValue, sub: 'homework', hi: 'school:homework' },
        { label: 'Noten & Notenrechner', tab: 'School' as TabValue, sub: 'grades', hi: 'school:grades' },
        { label: 'Lernkarten', tab: 'School' as TabValue, sub: 'cards', hi: 'school:cards' },
        { label: 'Börsen-Lexikon', tab: 'School' as TabValue, sub: 'lexicon', hi: 'school:lexicon' },
      ].filter((f) => f.label.toLowerCase().includes(q))
    : []
  const totalHits = taskHits.length + noteHits.length + stockHits.length + widgetHits.length + featureHits.length

  const openLibrary = (view: LibView) => {
    if (view === 'calendar') {
      setCalInitialView('month')
      setCalViewSeq((n) => n + 1)
    }
    setLibView(view)
    setActiveTab('Library')
  }

  /* ---------- Rechner ---------- */
  const savingsResult = useMemo(
    () => calcSavings(num(sav.start), num(sav.monthly), num(sav.rate), num(sav.years)),
    [sav],
  )
  const savingsSeries = useMemo(
    () => calcSavingsSeries(num(sav.start), num(sav.monthly), num(sav.rate), num(sav.years)),
    [sav],
  )

  const riskResult = useMemo(() => {
    const capital = num(risk.capital)
    const riskPct = num(risk.risk)
    const entry = num(risk.entry)
    const stop = num(risk.stop)
    const tp = num(risk.tp)
    const perShare = Math.abs(entry - stop)
    const maxLoss = (capital * riskPct) / 100
    const shares = perShare > 0 ? Math.floor(maxLoss / perShare) : 0
    const rewardPerShare = Math.abs(tp - entry)
    const crv = perShare > 0 && tp > 0 ? rewardPerShare / perShare : 0
    return { maxLoss, shares, value: shares * entry, perShare, crv, potentialProfit: shares * rewardPerShare }
  }, [risk])

  const changePct = num(pc.a) !== 0 ? ((num(pc.b) - num(pc.a)) / Math.abs(num(pc.a))) * 100 : 0
  const sharePct = num(pc.whole) !== 0 ? (num(pc.part) / num(pc.whole)) * 100 : 0
  const partOfValue = (num(pc.pctOf) / 100) * num(pc.baseOf)

  /* ---------- KI-API Konfiguration ---------- */
  const provider: Provider = settings.provider && PROVIDERS[settings.provider] ? settings.provider : 'gemini'
  const aiKey = (settings.keys?.[provider] ?? '') || ENV_KEYS[provider] || ''
  const aiModel = settings.models?.[provider]?.trim() || PROVIDERS[provider].model
  const rawProviderUrl =
    settings.customUrls?.[provider]?.trim() ||
    (provider === 'custom' ? settings.customUrl?.trim() : '') ||
    PROVIDERS[provider].url
  const aiUrl = normalizeChatUrl(rawProviderUrl, provider)
  const toolsEnabled = settings.aiToolsEnabled !== false
  const hasValidAuth = provider === 'custom' ? Boolean(aiUrl) : Boolean(aiKey.trim())

  const setProvider = (p: Provider) => {
    setSettings((s) => ({ ...s, provider: p }))
    setApiTestStatus({ state: 'idle', text: '' })
  }
  const setAiKey = (v: string) => {
    setSettings((s) => ({ ...s, keys: { ...s.keys, [provider]: v } }))
    setApiTestStatus({ state: 'idle', text: '' })
  }
  const setAiModel = (v: string) => {
    setSettings((s) => ({ ...s, models: { ...s.models, [provider]: v } }))
    setApiTestStatus({ state: 'idle', text: '' })
  }
  const setAiUrlOverride = (v: string) => {
    setSettings((s) => ({
      ...s,
      ...(provider === 'custom' ? { customUrl: v } : {}),
      customUrls: { ...s.customUrls, [provider]: v },
    }))
    setApiTestStatus({ state: 'idle', text: '' })
  }

  const testAiConnection = async () => {
    if (!hasValidAuth) {
      setApiTestStatus({ state: 'err', text: 'Bitte zuerst einen API-Key eintragen.' })
      return
    }
    setApiTestStatus({ state: 'testing', text: `Teste Verbindung zu ${PROVIDERS[provider].label} (${aiModel})…` })
    try {
      const res = await callLLM(
        provider,
        aiUrl,
        aiKey.trim(),
        aiModel,
        [{ role: 'user', content: 'Antworte exakt mit: OK' }],
        false,
      )
      setApiTestStatus({
        state: 'ok',
        text: `✓ Verbunden mit ${PROVIDERS[provider].label} (${aiModel}). Antwort: "${res.content || 'OK'}"`,
      })
      react('happy', 1800)
    } catch (e: any) {
      setApiTestStatus({
        state: 'err',
        text: `Fehler: ${e?.message || 'Verbindung fehlgeschlagen'}. Prüfe Key, Modellname und CORS/Endpoint.`,
      })
      react('sad', 2200)
    }
  }

  /* ---------- KI-Agent ---------- */
  stateRef.current = {
    tasks,
    notes,
    positions,
    watch,
    homework,
    grades,
    cards,
    journal,
    settings,
    activeTab,
    totals,
    widgets,
    customCss,
    themeTokens,
    projectFiles,
  }

  const buildSystem = () => {
    const s = stateRef.current
    const t = s.totals
    return [
      'Du bist Optimus, der persönliche Assistent in einem mobilen Dashboard für AKTIEN & MÄRKTE und SCHULE. Antworte natürlich als Optimus (erwähne niemals APIs, Anbieter oder Tokens, außer der Nutzer fragt explizit nach Einstellungen). Der Nutzer ist vermutlich Schüler und lernt gerade, wie Investieren funktioniert.',
      'Du hilfst bei Portfolio-Analyse, Aktien und Märkten verstehen, Risiko, Sparplänen, Trade-Journal, Hausaufgaben, Noten, Lernkarten und Lernplanung. Zusätzlich verwaltest du Aufgaben, Notizen, Widgets und das Design.',
      '',
      'INVESTIEREN, REGELN (WICHTIG):',
      '- Du bist Lehrer und Analyst, KEIN Anlageberater. Erkläre Konzepte, Kennzahlen, Rechenwege, Risiken und Szenarien. Gib keine persönlichen Kauf-/Verkaufsempfehlungen und keine Kursprognosen. Bei Fragen wie "soll ich X kaufen?" zeigst du Pro, Contra, Risiken und Fragen, die der Nutzer selbst beantworten sollte (Anlagehorizont, Risikobereitschaft, Anteil am Depot).',
      '- Rechne mit Tools statt zu raten: `analyze_portfolio` vor jeder Portfolio-Bewertung, außerdem `position_size` und `savings_plan`. Erfinde keine aktuellen Kurse, Kennzahlen oder News. Kurse in der App sind vom Nutzer eingetragen oder von Finnhub und können veraltet sein.',
      '- Erwähne bei Aktien immer, dass Verluste möglich sind. Wenn der Nutzer unter 18 sein könnte und ans echte Kaufen denkt: Ein Depot braucht in der Regel die Zustimmung der Erziehungsberechtigten.',
      '- Halte Begründungen mit `add_journal_entry` im Trade-Journal fest. Hilf dem Nutzer, aus Entscheidungen zu lernen.',
      '',
      'SCHULE, REGELN:',
      '- Notensystem: Österreich, 1 = sehr gut bis 5 = nicht genügend. Bei Hausaufgaben erst Tipps, Zwischenschritte und Rückfragen geben, die komplette Lösung nur auf ausdrücklichen Wunsch und mit Erklärung. Ziel ist Verstehen, nicht Abschreiben.',
      '- Nutze `add_homework`, `complete_homework`, `add_grade` und `add_flashcards` (Karten kurz, eine Frage pro Karte). Biete Lernpläne an, die zu den fälligen Hausaufgaben und Terminen passen.',
      'Antworte auf Deutsch in der Du-Form, präzise und direkt. Wenn du Code erklärst, nutze saubere ```lang Code-Blöcke.',
      '',
      'HIGHLIGHTING & VISUELLES ERKLÄREN (SEHR WICHTIG):',
      '- Wenn der Nutzer eine Frage zu bestimmten Bereichen, Zahlen, Aufgaben, Aktien, Notizen oder Rechnern stellt (z. B. "Wo sehe ich meinen Gewinn?", "Welche Aufgaben sind wichtig?", "Wie ist mein Portfolio verteilt?", "Erkläre den Sparplan"), nutze PROAKTIV das Tool `highlight_ui` (optional direkt mit `tab` & `subview`), um die passenden Elemente auf der Oberfläche leuchtend zu umranden und mit kurzen Erklär-Labels zu beschriften!',
      '- Verfügbare Highlight-IDs:',
      '  * Home: home:command-bar, home:kpi-portfolio, home:kpi-today, home:kpi-tasks, home:kpi-workspace, home:portfolio-card, home:progress, home:next-tasks, home:pinned-notes, home:watchlist',
      '  * Markets: markets:stats, markets:alloc, markets:portfolio-list, markets:analysis, markets:journal, markets:watchlist, markets:settings',
      '  * Tools: tools:savings, tools:savings-chart, tools:risk, tools:percent, tools:focus',
      '  * Library: library:tasks, library:calendar, library:notes, library:backup',
      '  * School: school:homework, school:exams, school:learn, school:grades, school:cards, school:lexicon, home:school',
      '  * Einzelne Elemente: task:<titel>, note:<titel>, position:<symbol>, watch:<symbol>, widget:<titel>',
      '',
      'DEINE PROGRAMMIER- & AGENT-FÄHIGKEITEN:',
      '1. Live-Widgets bauen (`create_widget`, `update_widget`, `delete_widget`): Schreibe sauberes, eigenständiges HTML + CSS + JavaScript für Home. Die Widgets erben automatisch --accent, --accent-soft, --text, --text-muted und Inter.',
      '2. Design & Layout live verändern (`set_theme`, `set_custom_css`).',
      `3. Lokaler Quellcode-Zugriff: ${projectDirRef.current ? `AKTIV (${projectDirRef.current.name}, ${s.projectFiles.length} Dateien).` : 'NICHT VERBUNDEN (Hinweis: Tab "Projekt" im Agent-Studio).'}`,
      '4. Workspace & Tools: `add_task`, `update_task`, `complete_task`, `delete_task`, `add_note`, `update_note`, `delete_note`, `add_position`, `delete_position`, `add_to_watchlist`, `delete_from_watchlist`, `savings_plan`, `position_size`, `control_timer`, `set_currency`, `open_tab`, `analyze_portfolio`, `add_journal_entry`, `add_homework`, `complete_homework`, `add_grade`, `add_flashcards`.',
      '',
      `AKTUELLER ZUSTAND (${new Date().toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}):`,
      `- Aktiver Tab: ${s.activeTab}, Währung: ${s.settings.currency}`,
      `- Aktives Theme: ${JSON.stringify(s.themeTokens)}, Custom-CSS: ${s.customCss.length} Zeichen`,
      `- Dashboard-Widgets (${s.widgets.length}): ${s.widgets.map((w: AgentWidget) => `${w.title} (id=${w.id})`).join(', ') || 'keine'}`,
      `- Aufgaben (${s.tasks.length}):`,
      ...s.tasks.slice(0, 35).map((x: Task) => `  - [${x.done ? 'x' : ' '}] ${x.title} (${x.priority})`),
      `- Notizen (${s.notes.length}):`,
      ...s.notes.slice(0, 20).map((n: Note) => `  - ${n.pinned ? '[angepinnt] ' : ''}${n.title}: ${n.body.slice(0, 140)}`),
      `- Portfolio (${s.positions.length}, Wert ${t.value.toFixed(2)}, Einsatz ${t.cost.toFixed(2)}, G/V ${t.pl.toFixed(2)}):`,
      ...s.positions.map((p: Position) => `  - ${p.symbol}: ${p.shares} Stk, Kauf ${p.buy}, aktuell ${p.price}`),
      `- Watchlist (${s.watch.length}): ${s.watch.map((w: Watch) => `${w.symbol} (${w.price || '–'})`).join(', ') || 'leer'}`,
      `- Hausaufgaben offen (${s.homework.filter((h: Homework) => !h.done).length}):`,
      ...s.homework.filter((h: Homework) => !h.done).slice(0, 15).map((h: Homework) => `  - ${h.subject}: ${h.title}${h.due ? ` (fällig ${h.due})` : ''}`),
      `- Noten: ${subjectStats(s.grades).map((x) => `${x.subject} Ø ${fmtAvg(x.avg)} (${x.count})`).join(', ') || 'keine'}`,
      `- Lernkarten: ${s.cards.length} (Fächer: ${[...new Set(s.cards.map((c: Card) => c.subject))].join(', ') || '–'})`,
      `- Trade-Journal (letzte ${Math.min(8, s.journal.length)}):`,
      ...s.journal.slice(0, 8).map((j: JournalEntry) => `  - ${j.side} ${j.symbol}${j.price ? ` @${j.price}` : ''}: ${j.reason.slice(0, 120)}`),
    ].join('\n')
  }

  const runTool = async (
    name: string,
    input: any,
  ): Promise<{ ok: boolean; msg: string; silent?: boolean; highlightPayload?: ChatMsg['highlights'] }> => {
    const s = stateRef.current
    switch (name) {
      case 'highlight_ui': {
        const rawTargets = Array.isArray(input.targets) ? input.targets : []
        const items: HighlightTarget[] = rawTargets
          .filter((x: any) => x && x.target)
          .map((x: any) => ({
            target: String(x.target),
            label: x.label ? String(x.label) : undefined,
            color: ['accent', 'up', 'down', 'warn'].includes(x.color) ? x.color : 'accent',
          }))
        if (!items.length) return { ok: false, msg: 'Keine gültigen Highlight-Ziele angegeben' }
        const tab = ['Home', 'Markets', 'Tools', 'School', 'Library', 'Search'].includes(input.tab) ? (input.tab as TabValue) : undefined
        const subview = input.subview ? String(input.subview) : undefined
        triggerHighlights(items, {
          tab,
          subview,
          scroll: input.scroll !== false,
          dim: Boolean(input.dim_background),
          durationMs: 11000,
        })
        return {
          ok: true,
          msg: `Markiert: ${items.map((x) => x.label || x.target).join(', ')}`,
          highlightPayload: { tab, subview, items },
        }
      }
      case 'clear_highlights': {
        setActiveHighlights([])
        setHighlightDim(false)
        return { ok: true, msg: 'Highlights ausgeblendet' }
      }
      case 'add_task': {
        const title = String(input.title ?? '').trim()
        if (!title) return { ok: false, msg: 'Titel fehlt' }
        const priority: Priority = ['high', 'mid', 'low'].includes(input.priority) ? input.priority : 'mid'
        setTasks((prev) => [{ id: uid(), title, done: false, priority, createdAt: Date.now() }, ...prev])
        return { ok: true, msg: `Aufgabe angelegt: ${title}` }
      }
      case 'update_task': {
        const needle = String(input.match_title ?? '').trim().toLowerCase()
        const hit = needle ? s.tasks.find((t: Task) => t.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Aufgabe nicht gefunden' }
        setTasks((prev) =>
          prev.map((t) =>
            t.id === hit.id
              ? {
                  ...t,
                  title: input.new_title ? String(input.new_title).trim() : t.title,
                  priority: ['high', 'mid', 'low'].includes(input.priority) ? input.priority : t.priority,
                }
              : t,
          ),
        )
        return { ok: true, msg: `Aufgabe aktualisiert: ${hit.title}` }
      }
      case 'complete_task': {
        const needle = String(input.title ?? '').trim().toLowerCase()
        const hit = needle ? s.tasks.find((t: Task) => !t.done && t.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Keine passende offene Aufgabe gefunden' }
        setTasks((prev) => prev.map((x) => (x.id === hit.id ? { ...x, done: true } : x)))
        return { ok: true, msg: `Erledigt: ${hit.title}` }
      }
      case 'delete_task': {
        const needle = String(input.title ?? '').trim().toLowerCase()
        const hit = needle ? s.tasks.find((t: Task) => t.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Keine passende Aufgabe gefunden' }
        setTasks((prev) => prev.filter((x) => x.id !== hit.id))
        return { ok: true, msg: `Aufgabe gelöscht: ${hit.title}` }
      }
      case 'add_note': {
        const title = String(input.title ?? '').trim() || 'Ohne Titel'
        const body = String(input.body ?? '').trim()
        setNotes((prev) => [{ id: uid(), title, body, pinned: !!input.pinned, createdAt: Date.now() }, ...prev])
        return { ok: true, msg: `Notiz gespeichert: ${title}` }
      }
      case 'update_note': {
        const needle = String(input.match_title ?? '').trim().toLowerCase()
        const hit = needle ? s.notes.find((n: Note) => n.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Notiz nicht gefunden' }
        setNotes((prev) =>
          prev.map((n) =>
            n.id === hit.id
              ? {
                  ...n,
                  title: input.new_title ? String(input.new_title) : n.title,
                  body: input.new_body !== undefined ? String(input.new_body) : n.body,
                  pinned: input.pinned !== undefined ? Boolean(input.pinned) : n.pinned,
                }
              : n,
          ),
        )
        return { ok: true, msg: `Notiz aktualisiert: ${hit.title}` }
      }
      case 'delete_note': {
        const needle = String(input.title ?? '').trim().toLowerCase()
        const hit = needle ? s.notes.find((n: Note) => n.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Notiz nicht gefunden' }
        setNotes((prev) => prev.filter((n) => n.id !== hit.id))
        return { ok: true, msg: `Notiz gelöscht: ${hit.title}` }
      }
      case 'add_position': {
        const symbol = String(input.symbol ?? '').trim().toUpperCase()
        const shares = Number(input.shares)
        const buy = Number(input.buy_price)
        const current = Number(input.current_price) > 0 ? Number(input.current_price) : buy
        if (!symbol || !(shares > 0) || !(buy > 0)) return { ok: false, msg: 'Symbol, Stück und Kaufkurs müssen gültig sein' }
        setPositions((prev) => [{ id: uid(), symbol, shares, buy, price: current, prev: current }, ...prev])
        return { ok: true, msg: `Position angelegt: ${shares} × ${symbol}` }
      }
      case 'delete_position': {
        const sym = String(input.symbol ?? '').trim().toUpperCase()
        const hit = s.positions.find((p: Position) => p.symbol === sym)
        if (!hit) return { ok: false, msg: `Position ${sym} nicht gefunden` }
        setPositions((prev) => prev.filter((p) => p.id !== hit.id))
        return { ok: true, msg: `Position entfernt: ${sym}` }
      }
      case 'add_to_watchlist': {
        const symbol = String(input.symbol ?? '').trim().toUpperCase()
        if (!symbol) return { ok: false, msg: 'Symbol fehlt' }
        const price = Number(input.price) > 0 ? Number(input.price) : 0
        const target = Number(input.target) > 0 ? Number(input.target) : undefined
        setWatch((prev) => [{ id: uid(), symbol, price, prev: price, ...(target ? { target } : {}) }, ...prev])
        return { ok: true, msg: `${symbol} auf der Watchlist` }
      }
      case 'delete_from_watchlist': {
        const sym = String(input.symbol ?? '').trim().toUpperCase()
        const hit = s.watch.find((w: Watch) => w.symbol === sym)
        if (!hit) return { ok: false, msg: `${sym} nicht auf der Watchlist` }
        setWatch((prev) => prev.filter((w) => w.id !== hit.id))
        return { ok: true, msg: `${sym} von Watchlist entfernt` }
      }
      case 'savings_plan': {
        const start = Number(input.start) || 0
        const monthly = Number(input.monthly) || 0
        const rate = Number(input.rate_percent) || 0
        const years = Number(input.years) || 0
        if (input.apply_to_ui) {
          setSav({ start: String(start), monthly: String(monthly), rate: String(rate), years: String(years) })
          setActiveTab('Tools')
          setToolView('savings')
        }
        const r = calcSavings(start, monthly, rate, years)
        return {
          ok: true,
          silent: !input.apply_to_ui,
          msg: `Sparplan: Endwert ${money(r.fv)}, eingezahlt ${money(r.paid)}, Ertrag ${money(r.gain)}`,
        }
      }
      case 'position_size': {
        const capital = Number(input.capital)
        const riskPct = Number(input.risk_percent)
        const entry = Number(input.entry)
        const stop = Number(input.stop)
        const tp = Number(input.take_profit) || 0
        const perShare = Math.abs(entry - stop)
        if (!(perShare > 0)) return { ok: false, msg: 'Einstieg und Stop dürfen nicht gleich sein' }
        if (input.apply_to_ui) {
          setRisk({
            capital: String(capital),
            risk: String(riskPct),
            entry: String(entry),
            stop: String(stop),
            tp: tp > 0 ? String(tp) : risk.tp,
          })
          setActiveTab('Tools')
          setToolView('risk')
        }
        const maxLoss = (capital * riskPct) / 100
        const shares = Math.floor(maxLoss / perShare)
        return {
          ok: true,
          silent: !input.apply_to_ui,
          msg: `Max. Verlust ${money(maxLoss)}, Stückzahl ${shares}, Positionswert ${money(shares * entry)}`,
        }
      }
      case 'control_timer': {
        const cur = timerStore.getState()
        const mins = Number(input.minutes) > 0 ? Math.min(120, Math.round(Number(input.minutes))) : cur.focusMinutes
        if (input.minutes) {
          timerStore.setPreset(mins, cur.breakMinutes)
        }
        if (input.action === 'start') {
          if (!timerStore.getState().running) timerStore.toggle()
          return { ok: true, msg: `Fokus-Timer gestartet (${mins} Min)` }
        }
        if (input.action === 'pause') {
          if (timerStore.getState().running) timerStore.toggle()
          return { ok: true, msg: 'Fokus-Timer pausiert' }
        }
        timerStore.reset()
        return { ok: true, msg: `Fokus-Timer zurückgesetzt (${mins} Min)` }
      }
      case 'analyze_portfolio': {
        const a = analyzePortfolio(s.positions)
        if (!a.rows.length) return { ok: true, silent: true, msg: 'Portfolio ist leer: keine Analyse möglich.' }
        return {
          ok: true,
          silent: true,
          msg: [
            `Gesamtwert ${a.value.toFixed(2)}, ${a.rows.length} Positionen, wirkt wie ${a.effN.toFixed(1)} gleich große Positionen.`,
            `Konzentration: ${a.level} (größte Position ${a.top.symbol} ${a.top.weight.toFixed(1)} %).`,
            `Beste: ${a.best.symbol} ${a.best.plPct.toFixed(1)} %, schwächste: ${a.worst.symbol} ${a.worst.plPct.toFixed(1)} %.`,
            `Gewichte: ${a.rows.map((r) => `${r.symbol} ${r.weight.toFixed(1)} %`).join(', ')}.`,
          ].join(' '),
        }
      }
      case 'add_journal_entry': {
        const symbol = String(input.symbol ?? '').trim().toUpperCase()
        const reason = String(input.reason ?? '').trim()
        if (!symbol || !reason) return { ok: false, msg: 'Symbol und Begründung fehlen' }
        const side: JournalSide = ['buy', 'sell', 'idea'].includes(input.side) ? input.side : 'idea'
        const price = Number(input.price) > 0 ? Number(input.price) : undefined
        setJournal((prev) => [{ id: uid(), symbol, side, reason, date: Date.now(), ...(price ? { price } : {}) }, ...prev])
        return { ok: true, msg: `Journal-Eintrag: ${symbol}` }
      }
      case 'add_homework': {
        const title = String(input.title ?? '').trim()
        if (!title) return { ok: false, msg: 'Titel fehlt' }
        const due = /^\d{4}-\d{2}-\d{2}$/.test(String(input.due ?? '')) ? String(input.due) : undefined
        setHomework((prev) => [
          { id: uid(), title, subject: String(input.subject ?? 'Sonstiges'), done: false, createdAt: Date.now(), ...(due ? { due } : {}) },
          ...prev,
        ])
        return { ok: true, msg: `Hausaufgabe angelegt: ${title}` }
      }
      case 'complete_homework': {
        const needle = String(input.title ?? '').trim().toLowerCase()
        const hit = needle ? s.homework.find((h: Homework) => !h.done && h.title.toLowerCase().includes(needle)) : null
        if (!hit) return { ok: false, msg: 'Keine passende offene Hausaufgabe gefunden' }
        setHomework((prev) => prev.map((x) => (x.id === hit.id ? { ...x, done: true } : x)))
        return { ok: true, msg: `Erledigt: ${hit.title}` }
      }
      case 'add_grade': {
        const value = Number(input.value)
        if (!(value >= 1 && value <= 5)) return { ok: false, msg: 'Note muss zwischen 1 und 5 liegen' }
        const weight = Number(input.weight) > 0 ? Number(input.weight) : 1
        const subject = String(input.subject ?? 'Sonstiges')
        setGrades((prev) => [{ id: uid(), subject, label: String(input.label ?? 'Note'), value, weight, date: Date.now() }, ...prev])
        return { ok: true, msg: `Note ${value} in ${subject}` }
      }
      case 'add_flashcards': {
        const subject = String(input.subject ?? 'Sonstiges')
        const list = (Array.isArray(input.cards) ? input.cards : [])
          .filter((c: any) => c && c.front && c.back)
          .map((c: any) => ({ front: String(c.front).trim(), back: String(c.back).trim() }))
        const fresh = list.filter(
          (c: { front: string }) => !s.cards.some((x: Card) => x.subject === subject && x.front.toLowerCase() === c.front.toLowerCase()),
        )
        if (!fresh.length) return { ok: false, msg: 'Keine neuen Karten (leer oder schon vorhanden)' }
        setCards((prev) => [
          ...fresh.map((c: { front: string; back: string }) => ({ id: uid(), subject, front: c.front, back: c.back, box: 1, seen: 0 })),
          ...prev,
        ])
        return { ok: true, msg: `${fresh.length} Lernkarten (${subject})` }
      }
      case 'open_tab': {
        if (!['Home', 'Markets', 'Tools', 'School', 'Library', 'Search'].includes(input.tab)) return { ok: false, msg: 'Unbekannter Bereich' }
        setActiveTab(input.tab)
        if (input.subview) {
          if (['portfolio', 'analysis', 'watch', 'journal', 'settings'].includes(input.subview)) setMarketView(input.subview)
          if (['homework', 'exams', 'learn', 'grades', 'cards', 'lexicon'].includes(input.subview)) setSchoolView(input.subview)
          if (['savings', 'risk', 'percent', 'focus', 'budget', 'converter'].includes(input.subview)) setToolView(input.subview)
          if (['tasks', 'calendar', 'notes'].includes(input.subview)) setLibView(input.subview)
        }
        return { ok: true, msg: `Geöffnet: ${input.tab}` }
      }
      case 'set_currency': {
        if (!['EUR', 'USD'].includes(input.currency)) return { ok: false, msg: 'Nur EUR oder USD möglich' }
        setSettings((prev) => ({ ...prev, currency: input.currency }))
        return { ok: true, msg: `Währung auf ${input.currency} gestellt` }
      }
      case 'create_widget': {
        const title = String(input.title ?? '').trim() || 'KI-Widget'
        const html = String(input.html ?? '')
        if (!html.trim()) return { ok: false, msg: 'HTML für Widget fehlt' }
        const w: AgentWidget = {
          id: uid().slice(0, 8),
          title,
          description: input.description ? String(input.description) : undefined,
          html,
          css: String(input.css ?? ''),
          js: String(input.js ?? ''),
          span: input.span === 2 ? 2 : 1,
          height: Math.min(560, Math.max(120, Number(input.height) || 220)),
          createdAt: Date.now(),
        }
        setWidgets((prev) => [w, ...prev])
        setActiveTab('Home')
        return { ok: true, msg: `Widget programmiert: ${w.title} (id=${w.id})` }
      }
      case 'update_widget': {
        const needle = String(input.id_or_title ?? '').trim().toLowerCase()
        const hit = s.widgets.find(
          (w: AgentWidget) => w.id.toLowerCase() === needle || w.title.toLowerCase().includes(needle),
        )
        if (!hit) return { ok: false, msg: 'Widget nicht gefunden' }
        setWidgets((prev) =>
          prev.map((w) =>
            w.id === hit.id
              ? {
                  ...w,
                  title: input.title ? String(input.title) : w.title,
                  html: input.html !== undefined ? String(input.html) : w.html,
                  css: input.css !== undefined ? String(input.css) : w.css,
                  js: input.js !== undefined ? String(input.js) : w.js,
                  span: input.span === 1 || input.span === 2 ? input.span : w.span,
                  height: input.height ? Math.min(560, Math.max(120, Number(input.height))) : w.height,
                }
              : w,
          ),
        )
        return { ok: true, msg: `Widget aktualisiert: ${hit.title}` }
      }
      case 'delete_widget': {
        const needle = String(input.id_or_title ?? '').trim().toLowerCase()
        const hit = s.widgets.find(
          (w: AgentWidget) => w.id.toLowerCase() === needle || w.title.toLowerCase().includes(needle),
        )
        if (!hit) return { ok: false, msg: 'Widget nicht gefunden' }
        setWidgets((prev) => prev.filter((w) => w.id !== hit.id))
        return { ok: true, msg: `Widget entfernt: ${hit.title}` }
      }
      case 'set_custom_css': {
        const css = String(input.css ?? '')
        const mode = input.mode === 'append' ? 'append' : 'replace'
        setCustomCss((prev) => (mode === 'append' && prev ? `${prev}\n\n${css}` : css))
        return { ok: true, msg: mode === 'append' ? 'Custom-CSS ergänzt' : 'Custom-CSS angewendet' }
      }
      case 'set_theme': {
        setThemeTokens((prev) => ({
          ...prev,
          ...(input.accent ? { accent: String(input.accent) } : {}),
          ...(input.bg ? { bg: String(input.bg) } : {}),
          ...(input.glass ? { glass: String(input.glass) } : {}),
          ...(input.glassStrong ? { glassStrong: String(input.glassStrong) } : {}),
        }))
        return { ok: true, msg: 'Website-Theme live aktualisiert' }
      }
      case 'list_project_files': {
        if (!projectDirRef.current) return { ok: false, msg: 'Kein Projektordner verbunden.' }
        const files = await indexDirectory(projectDirRef.current)
        setProjectFiles(files)
        return { ok: true, silent: true, msg: `Dateien (${files.length}):\n${files.join('\n')}` }
      }
      case 'read_project_file': {
        if (!projectDirRef.current) return { ok: false, msg: 'Kein Projektordner verbunden.' }
        const rel = String(input.path ?? '').trim()
        try {
          const fh = await resolveFileHandle(projectDirRef.current, rel)
          const text = await (await fh.getFile()).text()
          return { ok: true, silent: true, msg: `Inhalt von ${rel}:\n${text.slice(0, 24000)}` }
        } catch (e: any) {
          return { ok: false, msg: `Konnte ${rel} nicht lesen: ${e?.message ?? 'Fehler'}` }
        }
      }
      case 'edit_project_file': {
        if (!projectDirRef.current) return { ok: false, msg: 'Kein Projektordner verbunden.' }
        const rel = String(input.path ?? '').trim()
        if (!rel) return { ok: false, msg: 'Dateipfad fehlt' }
        try {
          let previous: string | null = null
          try {
            const existing = await resolveFileHandle(projectDirRef.current, rel, false)
            previous = await (await existing.getFile()).text()
          } catch {
            previous = null
          }

          let nextContent = ''
          if (typeof input.content === 'string') {
            nextContent = input.content
          } else if (typeof input.search === 'string' && typeof input.replace === 'string') {
            if (previous === null) return { ok: false, msg: `Datei ${rel} existiert nicht für Search & Replace.` }
            if (!previous.includes(input.search)) {
              return { ok: false, msg: `Suchtext in ${rel} nicht exakt gefunden. Lies die Datei zuerst mit read_project_file.` }
            }
            nextContent = previous.replace(input.search, input.replace)
          } else {
            return { ok: false, msg: 'Entweder content oder search + replace angeben.' }
          }

          const fh = await resolveFileHandle(projectDirRef.current, rel, true)
          const wr = await fh.createWritable()
          await wr.write(nextContent)
          await wr.close()

          setFileBackups((b) => [...b.slice(-9), { path: rel, previous }])
          await refreshProjectFiles()
          if (selectedFile === rel) setSelectedFileContent(nextContent)
          return { ok: true, msg: `Datei gespeichert: ${rel}` }
        } catch (e: any) {
          return { ok: false, msg: `Schreibfehler bei ${rel}: ${e?.message ?? 'Fehler'}` }
        }
      }
      default:
        return { ok: false, msg: 'Unbekanntes Tool' }
    }
  }

  const sendAi = async (raw: string, opts?: { fromVoice?: boolean }) => {
    const text = raw.trim()
    if (!text || aiBusy) return
    const fromVoice = Boolean(opts?.fromVoice)
    const shouldSpeak = settings.voiceReply !== false && (fromVoice || settings.voiceReply === true)
    const localInput = text.startsWith('/ai ') ? text : text
    const isForcedAi = text.toLowerCase().startsWith('/ai ')
    const promptForAi = isForcedAi ? text.slice(4).trim() : text

    setAiInput('')

    /* ---- 1. Immer zuerst lokal prüfen (0 KI-Tokens für Highlights, Navigation & Dashboard-Daten!) ---- */
    if (!isForcedAi) {
      const todayKey = todayStr()
      const localStats = subjectStats(grades)
      const localOverallAvg = localStats.length
        ? localStats.reduce((sum, x) => sum + x.avg, 0) / localStats.length
        : null
      const audioSnap = audioStore.getState()
      const activeSoundLabel = audioSnap.playing && audioSnap.activeSound
        ? FOCUS_SOUNDS.find((s) => s.id === audioSnap.activeSound)?.label ?? null
        : null
      const focusTodayMin = Math.max(focusLog.date === todayKey ? focusLog.minutes : 0, focusHistory[todayKey] ?? 0)

      const localRes = runLocalAssistant(localInput, {
        tasks,
        notes,
        homework,
        exams,
        grades,
        cards,
        habits,
        positions,
        watch,
        calendarEvents,
        timetable,
        focusTodayMinutes: focusTodayMin,
        focusDailyGoal,
        currentTrack: audioSnap.currentTrack,
        trackPlaying: audioSnap.trackPlaying,
        activeSoundLabel,
        portfolioValue: totals.value,
        portfolioPl: totals.pl,
        portfolioPlPct: totals.plPct,
        portfolioDay: totals.day,
        currencySymbol: settings.currency === 'USD' ? '$' : '€',
        subjects: SUBJECTS,
        lexicon: LEXICON,
        formatMoney: money,
        overallAvg: localOverallAvg,
        subjectAverages: localStats.map((x) => ({ subject: x.subject, avg: x.avg, count: x.count })),
        navigate: (tab, subview, calView) => {
          setActiveTab(tab)
          if (subview) {
            if (['portfolio', 'analysis', 'watch', 'journal', 'settings'].includes(subview)) setMarketView(subview as MarketView)
            if (['homework', 'exams', 'learn', 'grades', 'cards', 'lexicon'].includes(subview)) setSchoolView(subview as SchoolView)
            if (['savings', 'risk', 'percent', 'focus', 'budget', 'converter'].includes(subview)) setToolView(subview as ToolView)
            if (['tasks', 'calendar', 'notes'].includes(subview)) setLibView(subview as LibView)
          }
          if (calView) {
            setCalInitialView(calView)
            setCalViewSeq((n) => n + 1)
          }
        },
        highlight: (payload) => {
          triggerHighlights(payload.items, {
            tab: payload.tab,
            subview: payload.subview,
            calView: payload.calView,
            scroll: true,
            dim: true,
          })
        },
        clearHighlights: () => {
          window.clearTimeout(highlightTimer.current)
          setActiveHighlights([])
          setHighlightDim(false)
        },
        addTask,
        addHomework,
        addNote: addQuickNote,
        openQuickCapture: (kind) => setQuickCapture({ open: true, kind }),
        openSettings: () => setSettingsOpen(true),
        openProfiles: onOpenProfiles,
        openPalette: () => setPaletteOpen(true),
        closeAssistant: () => setAiOpen(false),
        stopVoice: () => stopSpeaking(),
        setFx: (mode) => setSettings((st) => ({ ...st, fx: mode })),
        setHaptics: (enabled) => setSettings((st) => ({ ...st, haptics: enabled })),
        startTimer: (mins) => {
          if (mins) timerStore.setPreset(mins, 5)
          if (!timerStore.getState().running) timerStore.toggle()
        },
        pauseTimer: () => {
          if (timerStore.getState().running) timerStore.toggle()
        },
        resetTimer: () => timerStore.reset(),
        lockFocus: () => {
          if (!timerStore.getState().running) timerStore.toggle()
          setFocusLocked(true)
        },
        openWidgets: () => setWidgetManagerOpen(true),
        openNotifications: () => setSettingsOpen(true),
        musicPlay: () => audioStore.resumeTrack(),
        musicPause: () => audioStore.pauseTrack(),
        musicStop: () => audioStore.stopTrack(),
        musicNext: () => audioStore.nextTrack(),
        musicPrev: () => audioStore.prevTrack(),
        musicToggleShuffle: () => audioStore.toggleShuffle(),
        playFocusSound: (id) => {
          if (id === 'off') audioStore.stop()
          else audioStore.playSound(id)
        },
        budgetMonthIn: budgetStats.totalIn,
        budgetMonthOut: budgetStats.totalOut,
        budgetLimit,
        waterMl: todayWaterMl,
        waterGoalMl: waterLog.goalMl || 2000,
        addBudgetEntry: (e) => addBudgetEntry({ ...e, date: todayStr() }),
        addWater,
      })

      if (localRes.handled) {
        if (!localRes.skipOpenPanel) {
          setAiOpen(true)
          setAiView('chat')
        }
        const replyText = localRes.reply ?? 'Erledigt.'
        setChat((c) => [
          ...c,
          { role: 'user', content: text },
          {
            role: 'assistant',
            content: replyText,
            source: 'local',
            actions: localRes.actions,
            highlights: localRes.highlights,
          },
        ])
        hapticSuccess()
        react(localRes.actions?.length ? 'happy' : 'talking', 1800)
        if (shouldSpeak && (localRes.speak || localRes.reply)) {
          speakText(localRes.speak ?? replyText, true)
        }
        return
      }
    }

    /* ---- 2. Nur Fragen außerhalb des Dashboards nutzen KI-Tokens ---- */
    if (!promptForAi) return
    setAiOpen(true)
    setAiView('chat')
    setChat((c) => [...c, { role: 'user', content: text }])

    if (!hasValidAuth) {
      const noKeyMsg = 'Für diese Frage braucht Optimus kurz eine Verbindung. Du kannst sie unter Einstellungen → Verbindung einrichten. Alles rund um Dashboard, Stundenplan, Kalender, Musik & Fokus funktioniert immer sofort.'
      setChat((c) => [
        ...c,
        {
          role: 'assistant',
          source: 'local',
          content: noKeyMsg,
        },
      ])
      if (shouldSpeak) speakText(noKeyMsg, true)
      react('surprised', 1600)
      return
    }

    setAiBusy(true)
    setAgentStep('Optimus denkt nach…')
    const snapshot = [...apiHistory.current]
    apiHistory.current.push({ role: 'user', content: promptForAi })
    const actions: string[] = []
    let lastHighlights: ChatMsg['highlights'] | undefined
    let finished = false

    try {
      for (let i = 0; i < 10 && !finished; i++) {
        const res = await callLLM(
          provider,
          aiUrl,
          aiKey.trim(),
          aiModel,
          [{ role: 'system', content: buildSystem() }, ...apiHistory.current],
          toolsEnabled,
        )

        const calls = res.tool_calls ?? []
        apiHistory.current.push({
          role: 'assistant',
          content: calls.length ? (res.content || null) : res.content,
          ...(calls.length ? { tool_calls: calls } : {}),
        })

        if (!calls.length) {
          const answer = res.content || 'Erledigt.'
          setChat((c) => [...c, { role: 'assistant', source: 'ai', content: answer, actions, highlights: lastHighlights }])
          if (shouldSpeak) speakText(answer, true)
          if (actions.length) react('happy', 2400)
          else react('talking', Math.min(4200, 900 + answer.length * 24))
          finished = true
          break
        }

        for (const c of calls) {
          const fnName = c.function?.name || 'tool'
          setAgentStep(`Führt aus: ${fnName}…`)
          const input = safeJsonParse(c.function?.arguments)
          const r = await runTool(fnName, input)
          if (r.ok && !r.silent) actions.push(r.msg)
          if (r.highlightPayload) lastHighlights = r.highlightPayload
          apiHistory.current.push({ role: 'tool', tool_call_id: c.id, content: r.msg })
        }
        setAgentStep('Werte Ergebnis aus…')
      }
      if (!finished) {
        setChat((c) => [...c, { role: 'assistant', source: 'ai', content: 'Alle Schritte ausgeführt.', actions, highlights: lastHighlights }])
        react('happy', 2000)
      }
    } catch (e: any) {
      apiHistory.current = snapshot
      setChat((c) => [...c, { role: 'assistant', source: 'ai', content: `Fehler: ${e?.message ?? 'Unbekannt'}`, error: true }])
      hapticError()
      react('sad', 3200)
    } finally {
      setAgentStep('')
      setAiBusy(false)
    }
  }

  const toggleVoiceListen = (openPanel = true) => {
    hapticTap()
    stopSpeaking()
    if (voiceListening) {
      voiceStopRef.current?.()
      voiceStopRef.current = null
      setVoiceListening(false)
      setVoiceInterim('')
      return
    }
    if (!isSpeechRecognitionSupported()) {
      if (openPanel) {
        setAiOpen(true)
        setAiView('chat')
      }
      notify('Spracherkennung wird in diesem Browser/WebView nicht unterstützt — tippe einfach ein.')
      return
    }
    if (openPanel) {
      setAiOpen(true)
      setAiView('chat')
    }
    setVoiceInterim('')
    setVoiceListening(true)
    react('listening' as Mood, 6000)
    const stop = startVoiceListening({
      lang: 'de-DE',
      onInterim: (t) => setVoiceInterim(t),
      onFinal: (finalText) => {
        setVoiceInterim('')
        setVoiceListening(false)
        voiceStopRef.current = null
        void sendAi(finalText, { fromVoice: true })
      },
      onError: (msg) => {
        notify(msg)
        setVoiceInterim('')
        setVoiceListening(false)
        voiceStopRef.current = null
      },
      onEnd: () => {
        setVoiceListening(false)
        voiceStopRef.current = null
      },
    })
    voiceStopRef.current = stop
  }

  const sendAiRef = useRef(sendAi)
  sendAiRef.current = sendAi
  const toggleVoiceRef = useRef(toggleVoiceListen)
  toggleVoiceRef.current = toggleVoiceListen

  const triggerWake = useCallback(
    (cmd: string) => {
      playWakeChime()
      hapticTap()
      setAiOpen(true)
      setAiView('chat')
      const cleaned = cmd.trim()
      if (cleaned) {
        void sendAiRef.current(cleaned, { fromVoice: true })
        return
      }
      if (settings.voiceReply === false) {
        toggleVoiceRef.current(true)
      } else {
        speakText('Ja? Ich hör zu.', true, () => {
          toggleVoiceRef.current(true)
        })
      }
    },
    [settings.voiceReply],
  )
  const triggerWakeRef = useRef(triggerWake)
  triggerWakeRef.current = triggerWake

  // Native Hintergrund-Wake-Events („Hey Optimus“ vom Startbildschirm oder aus anderen Apps)
  useEffect(() => {
    const unsub = subscribeNativeWakeEvents((cmd) => {
      triggerWakeRef.current(cmd)
    })
    void consumePendingWakeCommand().then((res) => {
      if (res.triggered) {
        window.setTimeout(() => triggerWakeRef.current(res.command), 350)
      }
    })
    return () => unsub()
  }, [])

  // Hintergrund-Wake-Dienst auf Android synchron halten
  useEffect(() => {
    if (settings.wakeWord && settings.wakeWordBackground && !focusLocked) {
      void startBackgroundWakeService('de-DE').then((res) => {
        if (res === 'unsupported') {
          notify('Hintergrund-Modus ist nur in der Android-App verfügbar.')
          setSettings((st) => ({ ...st, wakeWordBackground: false }))
        } else if (res === 'denied') {
          notify('Mikrofon-Berechtigung fehlt – Hintergrund-Modus pausiert.')
          setSettings((st) => ({ ...st, wakeWordBackground: false }))
        }
      })
    } else {
      void stopBackgroundWakeService()
    }
  }, [settings.wakeWord, settings.wakeWordBackground, focusLocked, notify, setSettings])

  // „Hey Optimus“ In-App Wake-Word-Modus (läuft, wenn Hintergrund-Dienst aus ist)
  useEffect(() => {
    if (!settings.wakeWord || settings.wakeWordBackground || voiceListening || focusLocked || aiBusy) return
    if (!isSpeechRecognitionSupported()) return
    const stopWake = startWakeWordListener({
      lang: 'de-DE',
      onWake: (cmd) => triggerWakeRef.current(cmd),
      onError: (msg) => {
        notify(msg)
        setSettings((st) => ({ ...st, wakeWord: false }))
      },
    })
    return () => {
      stopWake?.()
    }
  }, [settings.wakeWord, settings.wakeWordBackground, voiceListening, focusLocked, aiBusy, notify, setSettings])

  useEffect(() => {
    return () => {
      voiceStopRef.current?.()
      stopSpeaking()
    }
  }, [])

  const resetChat = () => {
    stopSpeaking()
    apiHistory.current = []
    setChat([])
  }

  /* ---------- TabBar ---------- */
  const iconColor = (tab: TabValue) => (activeTab === tab ? 'var(--icon-active)' : 'var(--icon-idle)')
  const items = [
    {
      value: 'Home',
      label: 'Home',
      icon: (
        <TabIcon>
          <HouseIcon size={20} active={activeTab === 'Home'} color={iconColor('Home')} />
        </TabIcon>
      ),
    },
    {
      value: 'Markets',
      label: 'Märkte',
      icon: (
        <TabGlyph color={iconColor('Markets')}>
          <path d="M3 17l6-6 4 4 8-9" />
          <path d="M15 6h6v6" />
        </TabGlyph>
      ),
    },
    {
      value: 'Tools',
      label: 'Tools',
      icon: (
        <TabGlyph color={iconColor('Tools')}>
          <rect x="5" y="3" width="14" height="18" rx="3" />
          <path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" />
        </TabGlyph>
      ),
    },
    {
      value: 'School',
      label: 'Schule',
      icon: (
        <TabGlyph color={iconColor('School')}>
          <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
          <path d="M8 7h7M8 11h5" />
        </TabGlyph>
      ),
    },
    {
      value: 'Music',
      label: 'Musik',
      icon: (
        <TabGlyph color={iconColor('Music')}>
          <path d="M9 18V6l11-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </TabGlyph>
      ),
    },
    {
      value: 'Library',
      label: 'Library',
      icon: (
        <TabIcon>
          <LayersIcon size={20} active={activeTab === 'Library'} color={iconColor('Library')} />
        </TabIcon>
      ),
    },
  ]

  const today = new Date().toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })
  const lastRefresh = settings.lastRefresh
    ? new Date(settings.lastRefresh).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })
    : 'noch nie'
  const todayYmd = todayStr()
  const todayFocusMin = Math.max(focusLog.date === todayYmd ? focusLog.minutes : 0, focusHistory[todayYmd] ?? 0)
  const dueCardsCount = useMemo(() => {
    const now = Date.now()
    return cards.filter((c) => !c.dueAt || c.dueAt <= now).length
  }, [cards])
  const sortedExams = useMemo(() => [...exams].sort((a, b) => a.date.localeCompare(b.date)), [exams])
  const nextExam = sortedExams[0] ?? null
  const upcomingWeekItems = useMemo(() => {
    const horizon = addDaysYmd(todayYmd, 7)
    const rows: { id: string; date: string; time?: string; title: string; kind: 'event' | 'exam' | 'hw' | 'task' }[] = []
    calendarEvents.forEach((ev) => {
      if (ev.date >= todayYmd && ev.date <= horizon) {
        rows.push({ id: `ev-${ev.id}`, date: ev.date, time: ev.startTime, title: ev.title, kind: 'event' })
      }
    })
    exams.forEach((ex) => {
      if (ex.date >= todayYmd && ex.date <= horizon) {
        rows.push({ id: `ex-${ex.id}`, date: ex.date, title: `${ex.title} (${ex.subject})`, kind: 'exam' })
      }
    })
    homework.forEach((hw) => {
      if (!hw.done && hw.due && hw.due >= todayYmd && hw.due <= horizon) {
        rows.push({ id: `hw-${hw.id}`, date: hw.due, title: `${hw.title} (${hw.subject})`, kind: 'hw' })
      }
    })
    tasks.forEach((t) => {
      if (!t.done && t.due && t.due >= todayYmd && t.due <= horizon) {
        rows.push({ id: `t-${t.id}`, date: t.due, title: t.title, kind: 'task' })
      }
    })
    return rows
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99:99').localeCompare(b.time ?? '99:99'))
      .slice(0, 5)
  }, [calendarEvents, exams, homework, tasks, todayYmd])

  const widgetCalendarItems = useMemo(
    () =>
      upcomingWeekItems.slice(0, 3).map((item) => ({
        title: item.title,
        dateLabel:
          item.date === todayYmd
            ? 'Heute'
            : item.date.split('-').reverse().slice(0, 2).join('.') + '.',
        time: item.time,
      })),
    [upcomingWeekItems, todayYmd],
  )
  const widgetMarketSummary = useMemo(() => {
    const posTickers = positions.map((p) => ({
      symbol: p.symbol,
      price: p.price,
      pct: p.prev > 0 ? ((p.price - p.prev) / p.prev) * 100 : 0,
    }))
    const watchTickers = watch
      .filter((w) => !positions.some((p) => p.symbol === w.symbol))
      .map((w) => ({
        symbol: w.symbol,
        price: w.price,
        pct: w.prev > 0 ? ((w.price - w.prev) / w.prev) * 100 : 0,
      }))
    return {
      value: totals.value,
      day: totals.day,
      dayPct: totals.dayPct,
      pl: totals.pl,
      plPct: totals.plPct,
      tickers: [...posTickers, ...watchTickers].slice(0, 4),
    }
  }, [positions, watch, totals])
  const widgetCalLines = useMemo(
    () => widgetCalendarItems.map((it) => `${it.dateLabel}${it.time ? ` ${it.time}` : ''} · ${it.title}`),
    [widgetCalendarItems],
  )
  const widgetMarketTickersText = useMemo(
    () =>
      widgetMarketSummary.tickers.length
        ? widgetMarketSummary.tickers
            .map((t) => `${t.symbol} ${t.pct >= 0 ? '+' : ''}${t.pct.toFixed(1)}%`)
            .join('  ·  ')
        : 'Noch keine Positionen',
    [widgetMarketSummary.tickers],
  )

  const liveLessonInfo = useMemo(() => {
    const d = new Date()
    const g = d.getDay()
    if (g < 1 || g > 5) return null
    const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    const todayLessons = timetable
      .filter((l) => l.day === g)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
    if (!todayLessons.length) return null
    const current = todayLessons.find((l) => l.startTime <= hhmm && hhmm < l.endTime) ?? null
    const next = todayLessons.find((l) => l.startTime > hhmm) ?? null
    if (!current && !next) return null
    return { current, next }
  }, [timetable, clock])

  /* ---------- Gemeinsames API-Formular (in Panel & Einstellungen nutzbar) ---------- */
  /* ---------- Schule & Analyse: abgeleitete Daten ---------- */
  const analysis = useMemo(() => analyzePortfolio(positions), [positions])
  const checks = useMemo(() => riskChecks(analysis), [analysis])
  const subjStats = useMemo(() => subjectStats(grades), [grades])
  const overallAvg = subjStats.length ? subjStats.reduce((sum, x) => sum + x.avg, 0) / subjStats.length : null
  const openHw = homework.filter((h) => !h.done).length
  const sortedHw = useMemo(
    () =>
      [...homework].sort(
        (a, b) =>
          Number(a.done) - Number(b.done) || (a.due ?? '9999').localeCompare(b.due ?? '9999') || b.createdAt - a.createdAt,
      ),
    [homework],
  )
  const upcomingHw = sortedHw.filter((h) => !h.done).slice(0, 4)
  const filteredHw = useMemo(() => {
    if (hwFilter === 'open') return sortedHw.filter((h) => !h.done)
    if (hwFilter === 'done') return sortedHw.filter((h) => h.done)
    if (hwFilter === 'soon') {
      return sortedHw.filter((h) => {
        if (h.done || !h.due) return false
        const d = daysUntilYmd(h.due)
        return d !== null && d <= 2
      })
    }
    return sortedHw
  }, [sortedHw, hwFilter])
  const habitsDoneToday = useMemo(() => habits.filter((h) => h.lastDoneDate === todayYmd).length, [habits, todayYmd])
  const androidWidgetStyle: AndroidWidgetStyle = settings.androidWidgetStyle ?? 'floating'
  const studyCard = study ? cards.find((c) => c.id === study.ids[study.i]) : undefined
  const cardSubjects = useMemo(() => [...new Set(cards.map((c) => c.subject))], [cards])
  const cardsInScope = cards.filter((c) => cardFilter === 'all' || c.subject === cardFilter)
  const lexHits = useMemo(() => {
    const ql = lexQ.trim().toLowerCase()
    return LEXICON.filter((l) => !ql || l.term.toLowerCase().includes(ql) || l.def.toLowerCase().includes(ql))
  }, [lexQ])
  const goalResult = useMemo(() => {
    const gs = grades.filter((g) => g.subject === goal.subject)
    const sum = gs.reduce((acc, g) => acc + g.value * g.weight, 0)
    const w0 = gs.reduce((acc, g) => acc + g.weight, 0)
    const w = num(goal.weight) || 1
    return { need: (num(goal.target) * (w0 + w) - sum) / w, avg: w0 > 0 ? sum / w0 : null }
  }, [grades, goal])
  const stressPct = Math.min(100, Math.max(0, num(stress)))

  /* Automatischer Leistungsschutz: ruckelt es nach dem Start, wird "Leicht" gewählt (nur wenn du nie selbst gewählt hast). */
  useEffect(() => {
    if (settings.fx) return
    let raf = 0
    let frames = 0
    let t0 = 0
    let hiddenSeen = false
    const onVis = () => {
      if (document.hidden) hiddenSeen = true
    }
    document.addEventListener('visibilitychange', onVis)
    const tick = (t: number) => {
      if (!t0) t0 = t
      frames += 1
      if (t - t0 < 4000) {
        raf = requestAnimationFrame(tick)
        return
      }
      const fps = frames / ((t - t0) / 1000)
      if (!hiddenSeen && fps < 38) {
        setSettings((st) => (st.fx ? st : { ...st, fx: 'lite' }))
        notify('Dein Gerät ruckelt: Effekte auf „Leicht“ gestellt. Änderbar in den Einstellungen.')
      }
    }
    const timer = window.setTimeout(() => {
      raf = requestAnimationFrame(tick)
    }, 2500)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------- Effekte, Design & Glas ---------- */
  const fx: FxMode = settings.fx ?? defaultFx()
  const glassTheme: GlassTheme = settings.glassTheme ?? 'oled'
  const wallpaperDim = settings.wallpaperDim ?? 24
  const wallpaperBlur = settings.wallpaperBlur ?? 0
  const [wallpaperUrl, setWallpaperUrl] = useState<string | null>(null)
  const wallpaperInputRef = useRef<HTMLInputElement>(null)
  const glass: GlassTuning = {
    light: settings.glass?.light ?? DEFAULT_LIQUID_GLASS.light,
    refraction: settings.glass?.refraction ?? settings.glass?.bend ?? DEFAULT_LIQUID_GLASS.refraction,
    depth: settings.glass?.depth ?? DEFAULT_LIQUID_GLASS.depth,
    dispersion: settings.glass?.dispersion ?? DEFAULT_LIQUID_GLASS.dispersion,
    frost: settings.glass?.frost ?? DEFAULT_LIQUID_GLASS.frost,
    splay: settings.glass?.splay ?? DEFAULT_LIQUID_GLASS.splay,
  }

  useEffect(() => {
    document.documentElement.dataset.glassTheme = glassTheme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', glassTheme === 'crystal' ? '#061824' : '#050b17')
  }, [glassTheme])

  useEffect(() => {
    let activeUrl: string | null = null
    let cancelled = false
    void loadWallpaperBlob().then((blob) => {
      if (cancelled || !blob) return
      activeUrl = URL.createObjectURL(blob)
      setWallpaperUrl(activeUrl)
    })
    return () => {
      cancelled = true
      if (activeUrl) URL.revokeObjectURL(activeUrl)
    }
  }, [])

  const onWallpaperSelected = async (file: File | undefined) => {
    if (!file) return
    try {
      const compressed = await compressWallpaperFile(file)
      await saveWallpaperBlob(compressed)
      setWallpaperUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(compressed)
      })
      notify('Hintergrundbild aktualisiert')
    } catch {
      notify('Bild konnte nicht geladen werden.')
    }
  }

  const removeWallpaper = async () => {
    await clearWallpaperBlob()
    setWallpaperUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    notify('Hintergrundbild entfernt')
  }

  /* Live-Optik-Parameter für Liquid Glass (feine Spiegelkante wie Header/Quick-Rail + 6 Optik-Regler) */
  const lgRimShine = Math.min(0.32, 0.08 + glass.light * 0.16).toFixed(3)
  const lgGlassZoom = (1 + Math.max(0, glass.splay - 0.3) * 0.085).toFixed(3)
  const lgFilter = `saturate(${(1.40 + glass.light * 0.24).toFixed(2)}) brightness(${(1.0 + glass.light * 0.07).toFixed(2)})`
  const lgDepth = Math.max(0.08, Math.min(0.95, glass.depth)).toFixed(3)
  const glassKey = `${glassTheme}:${glass.light}:${glass.refraction}:${glass.depth}:${glass.dispersion}:${glass.frost}:${glass.splay}`

  const glassVars = {
    '--lg-light': glass.light,
    '--lg-refraction': glass.refraction,
    '--lg-depth': glass.depth,
    '--lg-dispersion': glass.dispersion,
    '--lg-frost': `${glass.frost}px`,
    '--lg-splay': glass.splay,
    '--card-depth': lgDepth,
    '--card-bend': glass.refraction,
    '--card-dispersion': glass.dispersion,
    '--card-frost': `${glass.frost}px`,
    '--lg-glass-depth': lgDepth,
    '--lg-glass-bend': glass.refraction,
    '--lg-glass-dispersion': glass.dispersion,
    '--lg-blur': `${glass.frost}px`,
    '--lg-glass-zoom': lgGlassZoom,
    '--lg-rim-shine': lgRimShine,
    '--lg-filter': lgFilter,
  } as CSSProperties

  useEffect(() => {
    const s = document.documentElement.style
    s.setProperty('--lg-light', String(glass.light))
    s.setProperty('--lg-refraction', String(glass.refraction))
    s.setProperty('--lg-depth', String(glass.depth))
    s.setProperty('--lg-dispersion', String(glass.dispersion))
    s.setProperty('--lg-frost', `${glass.frost}px`)
    s.setProperty('--lg-splay', String(glass.splay))
    s.setProperty('--lg-glass-depth', lgDepth)
    s.setProperty('--lg-glass-bend', String(glass.refraction))
    s.setProperty('--lg-glass-dispersion', String(glass.dispersion))
    s.setProperty('--lg-blur', `${glass.frost}px`)
    s.setProperty('--lg-glass-zoom', lgGlassZoom)
    s.setProperty('--lg-rim-shine', lgRimShine)
    s.setProperty('--lg-filter', lgFilter)
  }, [glass.light, glass.refraction, glass.depth, glass.dispersion, glass.frost, glass.splay, lgDepth, lgGlassZoom, lgRimShine, lgFilter])

  const setGlass = (patch: Partial<GlassTuning>) => setSettings((st) => ({ ...st, glass: { ...glass, ...patch } }))

  /* ---------- Befehlspalette ---------- */
  type Cmd = { id: string; label: string; hint?: string; run: () => void }
  const goTab = (tab: TabValue, sub?: string) => () => triggerHighlights([], { tab, subview: sub, scroll: false, durationMs: 1 })
  const paletteCommands: Cmd[] = [
    { id: 'home', label: 'Gehe zu Home', hint: 'Navigation', run: goTab('Home') },
    { id: 'markets', label: 'Gehe zu Märkte', hint: 'Navigation', run: goTab('Markets', 'portfolio') },
    { id: 'watch', label: 'Gehe zu Watchlist', hint: 'Navigation', run: goTab('Markets', 'watch') },
    { id: 'analysis', label: 'Portfolio-Analyse & Stresstest', hint: 'Märkte', run: goTab('Markets', 'analysis') },
    { id: 'journal', label: 'Trade-Journal', hint: 'Märkte', run: goTab('Markets', 'journal') },
    { id: 'homework', label: 'Hausaufgaben', hint: 'Schule', run: goTab('School', 'homework') },
    { id: 'grades', label: 'Noten & Notenrechner', hint: 'Schule', run: goTab('School', 'grades') },
    { id: 'learn', label: 'Lern-Werkstatt & Quiz', hint: 'Schule', run: goTab('School', 'learn') },
    { id: 'cards', label: 'Lernkarten lernen', hint: 'Schule', run: goTab('School', 'cards') },
    { id: 'lexicon', label: 'Börsen-Lexikon', hint: 'Schule', run: goTab('School', 'lexicon') },
    { id: 'savings', label: 'Sparplan-Rechner', hint: 'Tools', run: goTab('Tools', 'savings') },
    { id: 'risk', label: 'Risiko & Positionsgröße', hint: 'Tools', run: goTab('Tools', 'risk') },
    { id: 'focus', label: 'Fokus-Timer', hint: 'Tools', run: goTab('Tools', 'focus') },
    { id: 'budget', label: 'Budget-Tracker', hint: 'Tools', run: goTab('Tools', 'budget') },
    { id: 'converter', label: 'Umrechner & Noten-Punkte', hint: 'Tools', run: goTab('Tools', 'converter') },
    { id: 'tasks', label: 'Aufgaben öffnen', hint: 'Library', run: goTab('Library', 'tasks') },
    { id: 'calendar', label: 'Kalender öffnen', hint: 'Library', run: goTab('Library', 'calendar') },
    { id: 'notes', label: 'Notizen öffnen', hint: 'Library', run: goTab('Library', 'notes') },
    { id: 'search', label: 'Suche öffnen', hint: '/', run: goTab('Search') },
    { id: 'ai', label: 'Optimus öffnen', hint: 'Strg/⌘ J', run: () => setAiOpen(true) },
    { id: 'focus-lock', label: 'Fokus-Sperre starten', run: () => { if (!timerStore.getState().running) timerStore.toggle(); setFocusLocked(true) } },
    { id: 'widgets', label: 'Home-Widgets anpassen', run: () => setWidgetManagerOpen(true) },
    { id: 'profiles', label: 'Profile & PIN-Sperre', hint: 'Datenschutz', run: onOpenProfiles },
    { id: 'settings', label: 'Einstellungen öffnen', hint: 'App', run: () => setSettingsOpen(true) },
    { id: 'exams', label: 'Prüfungen & Countdown', hint: 'Schule', run: goTab('School', 'exams') },
    { id: 'music', label: 'Musik & Fokus-Sounds', hint: 'Navigation', run: goTab('Music') },
    { id: 'timer', label: 'Fokus-Timer starten / pausieren', hint: 'Timer', run: () => timerStore.toggle() },
    { id: 'export', label: 'Backup exportieren', hint: 'Daten', run: exportData },
    ...(positions.length === 0 ? [{ id: 'demo', label: 'Demo-Portfolio laden', hint: 'Märkte', run: loadDemoMarket }] : []),
    ...FX_OPTIONS.map((o) => ({
      id: `fx-${o.value}`,
      label: `Effekte: ${o.label}`,
      hint: 'Performance',
      run: () => setSettings((st) => ({ ...st, fx: o.value })),
    })),
  ]
  const pq = paletteQ.trim().toLowerCase()
  const paletteList: Cmd[] = [
    ...(pq
      ? [
          { id: 'new-task', label: `Aufgabe anlegen: „${paletteQ.trim()}“`, hint: 'Neu', run: () => void addTask(paletteQ, 'mid') },
          {
            id: 'ask-ai',
            label: `Optimus fragen: „${paletteQ.trim()}“`,
            hint: 'KI',
            run: () => {
              setAiOpen(true)
              sendAi(paletteQ)
            },
          },
        ]
      : []),
    ...paletteCommands.filter((c) => !pq || c.label.toLowerCase().includes(pq) || (c.hint ?? '').toLowerCase().includes(pq)),
  ]
  const runPalette = (c?: Cmd) => {
    if (!c) return
    setPaletteOpen(false)
    setPaletteQ('')
    setPaletteIdx(0)
    window.setTimeout(c.run, c.id === 'settings' ? 420 : 80)
  }

  const renderApiConfig = (compact = false) => (
    <div className={compact ? 'studio-section' : 'settings'} data-hi="markets:settings" data-hi-label="KI-API Einstellungen">
      <div className="studio-head">
        <span className="eyebrow">KI-Anbieter wählen</span>
        <Button size="sm" loading={apiTestStatus.state === 'testing'} onClick={testAiConnection}>
          Verbindung testen
        </Button>
      </div>

      <GlassSelect
        aria-label="KI-Anbieter"
        items={PROVIDER_LIST.map((pv) => ({ value: pv, label: PROVIDERS[pv].label }))}
        value={provider}
        onValueChange={(v) => setProvider(v as Provider)}
      />

      <Field label={`API-Key für ${PROVIDERS[provider].label}`}>
        <div className="input-with-btn">
          <Input
            
            type={showKey ? 'text' : 'password'}
            autoComplete="off"
            value={settings.keys?.[provider] ?? ''}
            onValueChange={(v) => setAiKey(v)}
            onBlur={(e) => setAiKey(e.target.value.trim())}
            placeholder={
              provider === 'custom'
                ? 'Optional für lokale Server (z. B. Ollama)'
                : ENV_KEYS[provider]
                  ? 'Key kommt aus .env (hier überschreibbar)'
                  : 'API-Key einfügen'
            }
          />
          <Button
            size="sm"
            type="button"
            icon={<EyeIcon />}
            aria-label="Key anzeigen"
            onClick={() => setShowKey((s) => !s)}
          />
          {settings.keys?.[provider] && (
            <Button
              size="sm"
              type="button"
              destructive
              icon={<TrashIcon />}
              aria-label="Key löschen"
              onClick={() => setAiKey('')}
            />
          )}
        </div>
      </Field>

      <Field label="Modell">
        <Input
          
          value={settings.models?.[provider] ?? ''}
          onValueChange={(v) => setAiModel(v)}
          onBlur={(e) => setAiModel(e.target.value.trim())}
          placeholder={PROVIDERS[provider].model}
        />
        <div className="preset-row">
          {PROVIDERS[provider].presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`preset-chip${aiModel === preset ? ' is-active' : ''}`}
              onClick={() => setAiModel(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      </Field>

      <Field label="API-Endpoint URL (optional / Proxy)">
        <div className="input-with-btn">
          <Input
            className="mono"
            value={settings.customUrls?.[provider] ?? (provider === 'custom' ? settings.customUrl ?? '' : '')}
            onValueChange={(v) => setAiUrlOverride(v)}
            placeholder={PROVIDERS[provider].url}
          />
          {(settings.customUrls?.[provider] || (provider === 'custom' && settings.customUrl !== PROVIDERS.custom.url)) && (
            <Button
              size="sm"
              type="button"
              onClick={() => setAiUrlOverride('')}
            >
              Standard
            </Button>
          )}
        </div>
      </Field>

      <div className="studio-item">
        <div className="studio-item-meta">
          <strong>App-Tools &amp; Highlighting</strong>
          <span>Erlaubt der KI Aufgaben, Widgets, CSS &amp; UI-Highlights auszuführen</span>
        </div>
        <Toggle
          checked={toolsEnabled}
          label="KI-Tools aktivieren"
          onChange={(v) => setSettings((st) => ({ ...st, aiToolsEnabled: v }))}
        />
      </div>

      {apiTestStatus.state !== 'idle' && (
        <div className={`status-banner ${apiTestStatus.state === 'ok' ? 'ok' : apiTestStatus.state === 'err' ? 'err' : ''}`}>
          {apiTestStatus.text}
        </div>
      )}

      <p className="hint nomargin">
        Key-Quelle: <strong>{PROVIDERS[provider].keyUrl}</strong> · Aktiver Endpoint: <code>{aiUrl}</code>
      </p>
    </div>
  )

  return (
    <div
      className={`app-shell fx-${fx}${settings.glass ? ' glass-custom' : ''}${wallpaperUrl ? ' has-wallpaper' : ''}`}
      data-glass-theme={glassTheme}
      style={glassVars}
    >
      <LiquidGlassDefs settings={glass} enabled={fx !== 'lite'} />
      {liveStyleBlock && <style id="agent-live-style">{liveStyleBlock}</style>}

      <HighlightOverlay
        items={activeHighlights}
        dim={highlightDim}
        onClear={() => {
          setActiveHighlights([])
          setHighlightDim(false)
        }}
      />

      <div className="silk-backdrop">
        {wallpaperUrl ? (
          <>
            <img
              src={wallpaperUrl}
              alt=""
              className="custom-wallpaper"
              style={{
                filter: wallpaperBlur > 0 ? `blur(${wallpaperBlur}px)` : undefined,
                transform: wallpaperBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
            <div
              className="custom-wallpaper-scrim"
              style={{ background: `rgba(0, 0, 0, ${wallpaperDim / 100})` }}
            />
          </>
        ) : (
          <Silk
            color={glassTheme === 'crystal' ? '#0e7490' : '#0b4a5e'}
            speed={fx === 'lite' ? 0 : fx === 'calm' ? 0.75 : 2.1}
            scale={1.08}
            rotation={0}
            noiseIntensity={0.85}
            interactive={fx === 'full'}
            theme={glassTheme}
            staticOnly={fx === 'lite'}
          />
        )}
        <div className="backdrop-vignette" />
      </div>

      <main className="main-stage">
        <div className="tab-content" key={activeTab}>
          {/* ================= HOME ================= */}
          {activeTab === 'Home' && (
            <div className="glass-panel">
              <div className="home-hero-top">
                <div className="home-badges">
                  <img
                    src="/icon-192.png"
                    alt="Dashboard AI"
                    className="brand-logo-mark"
                    width={30}
                    height={30}
                    referrerPolicy="no-referrer"
                  />
                  <span className="pill-badge">{today}</span>
                  <span className="live-clock">{clock} Uhr</span>
                  <TimerStatusPill
                    onClick={() => {
                      setActiveTab('Tools')
                      setToolView('focus')
                    }}
                  />
                </div>
                <div className="home-hero-actions">
                  <Button
                    size="sm"
                    icon={<SparkIcon size={14} />}
                    onClick={() => {
                      setAiOpen(true)
                      setAiView('chat')
                    }}
                  >
                    Optimus
                  </Button>
                  <Button
                    size="sm"
                    icon={<CodeIcon />}
                    onClick={() => {
                      setAiOpen(true)
                      setAiExpanded(true)
                      setAiView('studio')
                    }}
                  >
                    Studio
                  </Button>
                </div>
              </div>

              <h1 className="panel-title"><SplitText text={greeting()} /></h1>
              <p className="panel-subtitle">
                {open === 0
                  ? 'Alles erledigt. Sag „Hey Optimus“ für Auswertungen, Termine oder neue Ideen.'
                  : `Du hast ${open} offene ${open === 1 ? 'Aufgabe' : 'Aufgaben'}${positions.length ? ` · Portfolio ${money(totals.value)}` : ''}.`}
              </p>

              {/* Einhand Schnellaktionen fürs Handy */}
              <div className="quick-rail" aria-label="Schnellaktionen">
                <button
                  type="button"
                  className="quick-rail-btn is-primary"
                  onClick={() => toggleVoiceListen(true)}
                >
                  <MicIcon /> Optimus
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setBriefingOpen(true)
                  }}
                >
                  Briefing
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setQuickCapture({ open: true, kind: 'task' })
                  }}
                >
                  <PlusIcon /> Anlegen
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setSchoolView('learn')
                    setActiveTab('School')
                  }}
                >
                  Lernen & Quiz
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setCalInitialView('plan')
                    setCalViewSeq((n) => n + 1)
                    setLibView('calendar')
                    setActiveTab('Library')
                  }}
                >
                  Stundenplan
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setToolView('focus')
                    setActiveTab('Tools')
                  }}
                >
                  Fokus-Timer
                </button>
                <button
                  type="button"
                  className="quick-rail-btn"
                  onClick={() => {
                    hapticTap()
                    setActiveTab('Music')
                  }}
                >
                  MP3-Player
                </button>
              </div>

              {/* Live-Stundenplan-Banner */}
              {liveLessonInfo && (
                <button
                  type="button"
                  className="live-lesson-banner"
                  onClick={() => {
                    hapticTap()
                    setCalInitialView('plan')
                    setCalViewSeq((n) => n + 1)
                    setLibView('calendar')
                    setActiveTab('Library')
                  }}
                >
                  <div className="live-lesson-banner-meta">
                    <strong>
                      {liveLessonInfo.current
                        ? `Jetzt: ${liveLessonInfo.current.subject}${liveLessonInfo.current.room ? ` · ${liveLessonInfo.current.room}` : ''}`
                        : `Nächste Stunde: ${liveLessonInfo.next?.subject}${liveLessonInfo.next?.room ? ` · ${liveLessonInfo.next.room}` : ''}`}
                    </strong>
                    <span>
                      {liveLessonInfo.current
                        ? `${liveLessonInfo.current.startTime}–${liveLessonInfo.current.endTime}${liveLessonInfo.next ? ` · Danach: ${liveLessonInfo.next.subject} (${liveLessonInfo.next.startTime})` : ''}`
                        : `Ab ${liveLessonInfo.next?.startTime}–${liveLessonInfo.next?.endTime}`}
                    </span>
                  </div>
                  <span className={`due-chip ${liveLessonInfo.current ? 'today' : 'soon'}`}>
                    {liveLessonInfo.current ? 'Live' : liveLessonInfo.next?.startTime}
                  </span>
                </button>
              )}

              {/* Kommando-Leiste */}
              <form
                className="command-bar"
                data-hi="home:command-bar"
                data-hi-label="Befehlszeile & Optimus"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (quickTitle.trim().startsWith('/ai ')) {
                    sendAi(quickTitle.slice(4))
                    setQuickTitle('')
                    return
                  }
                  if (addTask(quickTitle, 'mid')) setQuickTitle('')
                }}
              >
                <Input
                  
                  value={quickTitle}
                  onValueChange={(v) => setQuickTitle(v)}
                  placeholder="Neue Aufgabe oder Frage an Optimus…"
                />
                <div className="command-actions">
                  <Button type="submit" variant="glass" icon={<PlusIcon />}>Aufgabe</Button>
                  <Button
                    type="button"
                    variant="filled"
                    icon={<SparkIcon size={14} />}
                    onClick={() => {
                      if (!quickTitle.trim()) {
                        setAiOpen(true)
                        return
                      }
                      const txt = quickTitle
                      setQuickTitle('')
                      sendAi(txt)
                    }}
                  >
                    Optimus
                  </Button>
                </div>
              </form>

              {/* Anpassbare Mobile-Widgets */}
              <DashboardWidgets
                glassKey={glassKey}
                activeWidgets={activeHomeWidgets}
                wakeWordOn={Boolean(settings.wakeWord)}
                liveLesson={liveLessonInfo}
                nextEvent={widgetCalendarItems[0] ?? null}
                calendarItems={widgetCalendarItems}
                marketSummary={widgetMarketSummary}
                openTasks={openTasksList}
                overallAvg={overallAvg}
                openHwCount={openHw}
                budgetLeft={budgetStats.left}
                budgetHasLimit={budgetLimit > 0}
                currency={settings.currency}
                waterMl={todayWaterMl}
                waterGoalMl={waterLog.goalMl || 2000}
                habits={habits}
                todayYmd={todayYmd}
                nextExam={nextExam}
                onVoice={() => toggleVoiceListen(true)}
                onOpenOptimus={() => {
                  setAiOpen(true)
                  setAiView('chat')
                }}
                onOpenFocus={() => {
                  setToolView('focus')
                  setActiveTab('Tools')
                }}
                onLockFocus={() => {
                  if (!timerStore.getState().running) timerStore.toggle()
                  setFocusLocked(true)
                }}
                onOpenTimetable={() => {
                  setCalInitialView('plan')
                  setCalViewSeq((n) => n + 1)
                  setLibView('calendar')
                  setActiveTab('Library')
                }}
                onOpenCalendar={() => openLibrary('calendar')}
                onOpenMarkets={() => {
                  setMarketView('portfolio')
                  setActiveTab('Markets')
                }}
                onOpenGrades={() => {
                  setSchoolView('grades')
                  setActiveTab('School')
                }}
                onOpenExams={() => {
                  setSchoolView('exams')
                  setActiveTab('School')
                }}
                onOpenMusic={() => setActiveTab('Music')}
                onOpenBudget={() => {
                  setToolView('budget')
                  setActiveTab('Tools')
                }}
                onAddWater={addWater}
                onResetWater={resetWater}
                onToggleTask={toggleTask}
                onToggleHabit={toggleHabitToday}
                onManage={() => setWidgetManagerOpen(true)}
              />

              {/* Interaktive KPI-Leiste */}
              <div className="stat-row four">
                <Stat
                  hi="home:kpi-portfolio"
                  label="Portfolio"
                  value={positions.length ? money(totals.value) : '–'}
                  sub={positions.length ? pctFmt(totals.plPct) : 'keine Positionen'}
                  tn={positions.length ? tone(totals.pl) : ''}
                  onClick={() => {
                    setMarketView('portfolio')
                    setActiveTab('Markets')
                  }}
                />
                <Stat
                  hi="home:kpi-today"
                  label="Heute"
                  value={positions.length ? money(totals.day) : '–'}
                  sub={positions.length ? pctFmt(totals.dayPct) : `Watchlist: ${watch.length}`}
                  tn={positions.length ? tone(totals.day) : ''}
                  onClick={() => {
                    setMarketView(positions.length ? 'portfolio' : 'watch')
                    setActiveTab('Markets')
                  }}
                />
                <Stat
                  hi="home:kpi-tasks"
                  label="Aufgaben"
                  value={`${open} offen`}
                  sub={overdue > 0 ? `${overdue} überfällig` : `${pct}% erledigt`}
                  onClick={() => openLibrary('tasks')}
                />
                <Stat
                  hi="home:kpi-school"
                  label="Schule"
                  value={`${openHw} Hausaufgaben`}
                  sub={overallAvg ? `Notenschnitt ${fmtAvg(overallAvg)}` : 'Noch keine Noten'}
                  onClick={() => {
                    setSchoolView('homework')
                    setActiveTab('School')
                  }}
                />
              </div>

              <div className="bento">
                {/* KI-programmierte Live-Widgets */}
                {widgets.map((w) => {
                  const showCode = !!widgetCodeOpen[w.id]
                  return (
                    <Section
                      key={w.id}
                      hi={`widget:${w.title}`}
                      hiLabel={w.title}
                      plain
                      className={`widget-card${w.span === 2 ? ' span-2' : ''}`}
                      title={w.title}
                      aside={
                        <div className="bento-head-actions">
                          <Button
                            size="sm"
                            icon={<SparkIcon size={13} />}
                            onClick={() => {
                              setAiOpen(true)
                              setAiView('chat')
                              setAiInput(`Ändere das Widget "${w.title}" (${w.id}): `)
                            }}
                          >
                            Ändern
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              setWidgets((prev) =>
                                prev.map((x) => (x.id === w.id ? { ...x, span: x.span === 2 ? 1 : 2 } : x)),
                              )
                            }
                            aria-label="Breite umschalten"
                          >
                            {w.span === 2 ? '1/2' : '2/2'}
                          </Button>
                          <Button
                            size="sm"
                            icon={<CodeIcon />}
                            aria-label="Widget-Code anzeigen"
                            onClick={() => setWidgetCodeOpen((prev) => ({ ...prev, [w.id]: !prev[w.id] }))}
                          />
                          <Button
                            size="sm"
                            destructive
                            icon={<TrashIcon />}
                            aria-label="Widget entfernen"
                            onClick={() => {
                              setWidgets((prev) => prev.filter((x) => x.id !== w.id))
                              notify('Widget entfernt')
                            }}
                          />
                        </div>
                      }
                    >
                      {showCode ? (
                        <pre className="widget-code-preview">
                          {`<!-- HTML -->\n${w.html}\n\n/* CSS */\n${w.css}\n\n// JS\n${w.js}`}
                        </pre>
                      ) : (
                        <iframe
                          title={w.title}
                          className="widget-frame"
                          sandbox="allow-scripts"
                          style={{ height: w.height || 220 }}
                          srcDoc={buildWidgetDoc(w, themeTokens)}
                        />
                      )}
                    </Section>
                  )
                })}

                {widgets.length === 0 && (
                  <div className="bento-card span-2 widget-empty-cta">
                    <p>
                      <strong>KI-Dashboard-Builder:</strong> Lass den Agenten eigene Live-Widgets direkt hierher programmieren (z. B. Habit-Tracker, Krypto-Rechner, Quick-Kanban).
                    </p>
                    <Button
                      size="sm"
                      variant="filled"
                      icon={<SparkIcon size={14} />}
                      onClick={() => sendAi('Programmiere mir ein modernes, interaktives Habit-Tracker Widget für mein Dashboard.')}
                    >
                      Beispiel-Widget bauen
                    </Button>
                  </div>
                )}

                <Section
                  className="span-2"
                  title="Portfolio"
                  hi="home:portfolio-card"
                  hiLabel="Portfolio-Übersicht"
                  aside={
                    <div className="bento-head-actions">
                      {positions.length === 0 && (
                        <Button size="sm" onClick={loadDemoMarket}>Demo laden</Button>
                      )}
                      <Button size="sm" onClick={() => setActiveTab('Markets')}>Märkte</Button>
                    </div>
                  }
                >
                  {positions.length ? (
                    <>
                      <div className="stat-row">
                        <Stat flat label="Wert" value={money(totals.value)} />
                        <Stat flat label="Heute" value={money(totals.day)} sub={pctFmt(totals.dayPct)} tn={tone(totals.day)} />
                        <Stat flat label="Gesamt" value={money(totals.pl)} sub={pctFmt(totals.plPct)} tn={tone(totals.pl)} />
                      </div>
                      {totals.value > 0 && (
                        <div className="alloc">
                          <div className="alloc-bar">
                            {positions.map((p, i) => (
                              <span
                                key={p.id}
                                title={`${p.symbol} ${((p.shares * p.price) / totals.value * 100).toFixed(1)} %`}
                                style={{ flexGrow: p.shares * p.price, background: COLORS[i % COLORS.length] }}
                              />
                            ))}
                          </div>
                          <div className="alloc-legend">
                            {positions.map((p, i) => (
                              <span key={p.id}>
                                <i style={{ background: COLORS[i % COLORS.length] }} />
                                {p.symbol} {((p.shares * p.price) / totals.value * 100).toFixed(0)}%
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="empty">Noch keine Positionen. Lege unter „Märkte“ oder per Optimus deine erste Aktie an.</p>
                  )}
                </Section>

                <Section
                  title="Schule"
                  hi="home:school"
                  aside={
                    <Button
                      size="sm"
                      onClick={() => {
                        setSchoolView('homework')
                        setActiveTab('School')
                      }}
                    >
                      Öffnen
                    </Button>
                  }
                >
                  {nextExam && (
                    <div className="next-exam-banner">
                      <span>
                        <strong>Nächste Prüfung:</strong> {nextExam.title} ({nextExam.subject})
                      </span>
                      <span className="due-chip soon">
                        {(() => {
                          const d = daysUntilYmd(nextExam.date)
                          if (d === null) return nextExam.date
                          if (d < 0) return 'vorbei'
                          if (d === 0) return 'Heute'
                          if (d === 1) return 'Morgen'
                          return `in ${d} T.`
                        })()}
                      </span>
                    </div>
                  )}
                  {upcomingHw.length ? (
                    <ul className="task-list">
                      {upcomingHw.map((h) => {
                        const due = dueInfo(h)
                        return (
                          <li key={h.id} className="task-row">
                            <Check checked={h.done} onChange={() => toggleHomework(h.id)} label={`${h.title} erledigt`} />
                            <span className="task-title">{h.title}</span>
                            <span className="subject-chip">{h.subject}</span>
                            {due && <span className={`due-chip ${due.tone}`}>{due.label}</span>}
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="empty">Keine offenen Hausaufgaben.</p>
                  )}
                </Section>

                <Section title="Habits & Streaks" hi="home:habits">
                  <form className="quick-form" onSubmit={addHabit}>
                    <Input placeholder="Neues Habit (z. B. 20 Min. lernen)…" value={habitTitle} onValueChange={setHabitTitle} />
                    <Button type="submit" size="sm" variant="filled">+</Button>
                  </form>
                  <ul className="task-list">
                    {habits.length === 0 && <li className="empty">Noch keine Habits angelegt.</li>}
                    {habits.map((h) => {
                      const doneToday = h.lastDoneDate === todayStr()
                      return (
                        <li key={h.id} className={`task-row${doneToday ? ' is-done' : ''}`}>
                          <Check checked={doneToday} onChange={() => toggleHabitToday(h.id)} label={`${h.title} heute erledigt`} />
                          <span className="task-title">{h.title}</span>
                          {h.streak > 0 && <span className="habit-streak">🔥 {h.streak}</span>}
                          <Button size="sm" aria-label="Habit löschen" onClick={() => removeHabit(h.id)}>×</Button>
                        </li>
                      )
                    })}
                  </ul>
                </Section>

                <Section title="Fortschritt" hi="home:progress" hiLabel="Aufgaben-Fortschritt">
                  <div className="progress-wrap">
                    <div className="ring" style={{ '--p': pct } as CSSProperties}><span>{pct}%</span></div>
                    <div className="stat-list">
                      <div><strong>{open}</strong><span>offen ({openHigh} hoch)</span></div>
                      <div><strong>{done}</strong><span>erledigt</span></div>
                      <div><strong>{todayFocusMin}</strong><span>Min. Fokus heute ({focusSessions} R.)</span></div>
                    </div>
                  </div>
                  {open > 0 && (
                    <div className="prio-bar" title={`Hoch: ${openHigh} · Mittel: ${openMid} · Niedrig: ${openLow}`}>
                      {openHigh > 0 && <span style={{ flexGrow: openHigh, background: 'var(--high)' }} />}
                      {openMid > 0 && <span style={{ flexGrow: openMid, background: 'var(--mid)' }} />}
                      {openLow > 0 && <span style={{ flexGrow: openLow, background: 'var(--low)' }} />}
                    </div>
                  )}
                </Section>

                <Section
                  title="Kalender (Nächste 7 Tage)"
                  hi="home:calendar"
                  aside={<Button size="sm" onClick={() => openLibrary('calendar')}>Kalender</Button>}
                >
                  {upcomingWeekItems.length ? (
                    <ul className="task-list">
                      {upcomingWeekItems.map((item) => {
                        const d = daysUntilYmd(item.date)
                        const label = d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d !== null ? `in ${d} T.` : item.date
                        return (
                          <li key={item.id} className="task-row">
                            <span className={`cal-dot ${item.kind}`} aria-hidden="true" />
                            <span className="task-title">
                              {item.time ? `${item.time} · ` : ''}{item.title}
                            </span>
                            <span className={`due-chip ${d === 0 ? 'today' : item.kind === 'exam' ? 'late' : 'soon'}`}>{label}</span>
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="empty">Keine anstehenden Termine, Prüfungen oder Abgaben in den nächsten 7 Tagen.</p>
                  )}
                </Section>

                <Section
                  title="Lern-Status"
                  hi="home:learn"
                  aside={
                    <Button
                      size="sm"
                      variant="filled"
                      onClick={() => {
                        setSchoolView('learn')
                        setActiveTab('School')
                      }}
                    >
                      Quiz & Lernen
                    </Button>
                  }
                >
                  <div className="stat-list">
                    <div>
                      <strong>{todayFocusMin} / {focusDailyGoal}</strong>
                      <span>Min. Tagesziel heute</span>
                    </div>
                    <div>
                      <strong>{dueCardsCount}</strong>
                      <span>fällige Lernkarten ({cards.length} gesamt)</span>
                    </div>
                    {overallAvg !== null && (
                      <div>
                        <strong>Ø {fmtAvg(overallAvg)}</strong>
                        <span>aktueller Notenschnitt</span>
                      </div>
                    )}
                  </div>
                  <Progress value={todayFocusMin} max={Math.max(15, focusDailyGoal)} aria-label="Tagesziel Fortschritt" />
                </Section>

                <Section
                  title="Als Nächstes"
                  hi="home:next-tasks"
                  hiLabel="Nächste Aufgaben"
                  aside={<Button size="sm" onClick={() => openLibrary('tasks')}>Alle</Button>}
                >
                  {nextTasks.length ? (
                    <ul className="task-list">
                      {nextTasks.map((t) => (
                        <TaskRow key={t.id} task={t} compact onToggle={() => toggleTask(t.id)} />
                      ))}
                    </ul>
                  ) : (
                    <p className="empty">Keine offenen Aufgaben.</p>
                  )}
                </Section>

                {watch.length > 0 && (
                  <Section
                    className="span-2"
                    title="Watchlist"
                    hi="home:watchlist"
                    hiLabel="Watchlist"
                    aside={
                      <Button
                        size="sm"
                        onClick={() => {
                          setMarketView('watch')
                          setActiveTab('Markets')
                        }}
                      >
                        Verwalten
                      </Button>
                    }
                  >
                    <div className="watch-chips">
                      {watch.map((w) => {
                        const ch = w.prev > 0 ? ((w.price - w.prev) / w.prev) * 100 : 0
                        const hit = w.target && w.price > 0 && w.price <= w.target
                        return (
                          <div key={w.id} className="watch-chip">
                            <strong>{w.symbol}</strong>
                            <span>{w.price ? money(w.price) : '–'}</span>
                            {w.price > 0 && <span className={tone(ch)}>{pctFmt(ch)}</span>}
                            {hit && <span className="target-hit">Ziel!</span>}
                          </div>
                        )
                      })}
                    </div>
                  </Section>
                )}

                <Section
                  className="span-2"
                  title="Angepinnte Notizen"
                  hi="home:pinned-notes"
                  hiLabel="Angepinnte Notizen"
                  aside={<Button size="sm" onClick={() => openLibrary('notes')}>Notizen</Button>}
                >
                  {pinned.length ? (
                    <div className="pinned">
                      {pinned.map((n) => (
                        <article key={n.id} className="mini-note" data-hi={`note:${n.title}`} data-hi-label={n.title}>
                          <header>
                            <strong>{n.title}</strong>
                            <Button
                              size="sm"
                              icon={<PinIcon filled />}
                              aria-label="Lösen"
                              onClick={() => togglePin(n.id)}
                            />
                          </header>
                          <p>{n.body}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="empty">Pinne eine Notiz in der Library, dann erscheint sie hier.</p>
                  )}
                </Section>
              </div>
            </div>
          )}

          {/* ================= MÄRKTE ================= */}
          {activeTab === 'Markets' && (
            <div className="glass-panel">
              <div className="lib-top">
                <div>
                  <span className="pill-badge">Aktualisiert: {lastRefresh}</span>
                  <h1 className="panel-title"><SplitText text="Märkte" /></h1>
                </div>
                <Segmented<MarketView>
                  value={marketView}
                  onChange={setMarketView}
                  options={[
                    { value: 'portfolio', label: 'Portfolio' },
                    { value: 'analysis', label: 'Analyse' },
                    { value: 'watch', label: 'Watchlist' },
                    { value: 'journal', label: 'Journal' },
                    { value: 'settings', label: 'Einstellungen' },
                  ]}
                />
              </div>

              {marketView === 'portfolio' && (
                <>
                  <div className="stat-row" data-hi="markets:stats" data-hi-label="Portfolio-Kennzahlen">
                    <Stat label="Wert" value={money(totals.value)} sub={`Einsatz ${money(totals.cost)}`} />
                    <Stat label="Heute" value={money(totals.day)} sub={pctFmt(totals.dayPct)} tn={tone(totals.day)} />
                    <Stat label="Gesamt" value={money(totals.pl)} sub={pctFmt(totals.plPct)} tn={tone(totals.pl)} />
                  </div>

                  {totals.value > 0 && (
                    <div className="alloc" data-hi="markets:alloc" data-hi-label="Portfolio-Verteilung">
                      <div className="alloc-bar">
                        {sortedPositions.map((p, i) => (
                          <span
                            key={p.id}
                            title={`${p.symbol} ${((p.shares * p.price) / totals.value * 100).toFixed(1)} %`}
                            style={{ flexGrow: p.shares * p.price, background: COLORS[i % COLORS.length] }}
                          />
                        ))}
                      </div>
                      <div className="alloc-legend">
                        {sortedPositions.map((p, i) => (
                          <span key={p.id}>
                            <i style={{ background: COLORS[i % COLORS.length] }} />
                            {p.symbol} {((p.shares * p.price) / totals.value * 100).toFixed(0)}%
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <form className="fin-form" onSubmit={addPosition}>
                    <Input  value={posForm.symbol} onValueChange={(v) => setPosForm({ ...posForm, symbol: v })} placeholder="Symbol (z. B. AAPL)" />
                    <Input  inputMode="decimal" value={posForm.shares} onValueChange={(v) => setPosForm({ ...posForm, shares: v })} placeholder="Stück" />
                    <Input  inputMode="decimal" value={posForm.buy} onValueChange={(v) => setPosForm({ ...posForm, buy: v })} placeholder="Kaufkurs" />
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Hinzufügen</Button>
                  </form>

                  <div className="list-bar">
                    <Segmented<MarketSort>
                      value={marketSort}
                      onChange={setMarketSort}
                      options={[
                        { value: 'value', label: 'Nach Wert' },
                        { value: 'pl', label: 'Nach Gewinn' },
                        { value: 'symbol', label: 'A–Z' },
                      ]}
                    />
                    <div className="note-actions">
                      {positions.length === 0 && (
                        <Button size="sm" onClick={loadDemoMarket}>Demo-Daten</Button>
                      )}
                      <Button size="sm" loading={loading} icon={<RefreshIcon />} onClick={refresh}>Live-Kurse</Button>
                    </div>
                  </div>

                  <ul className="task-list scroll" data-hi="markets:portfolio-list" data-hi-label="Portfolio-Positionen">
                    {sortedPositions.map((p, i) => {
                      const value = p.shares * p.price
                      const pl = value - p.shares * p.buy
                      const plPct = p.buy > 0 ? ((p.price - p.buy) / p.buy) * 100 : 0
                      const dayPct = p.prev > 0 ? ((p.price - p.prev) / p.prev) * 100 : 0
                      return (
                        <li key={p.id} className="pos-row" data-hi={`position:${p.symbol}`} data-hi-label={`Position ${p.symbol}`}>
                          <i className="dot" style={{ background: COLORS[i % COLORS.length] }} />
                          <div className="pos-name">
                            <strong>{p.symbol}</strong>
                            <span>{p.shares} Stk · Kauf {money(p.buy)}</span>
                          </div>
                          <Input
                            key={`${p.id}-${p.price}`}
                            className="mini"
                            size="sm"
                            inputMode="decimal"
                            defaultValue={String(p.price)}
                            aria-label={`Kurs ${p.symbol}`}
                            onBlur={(e) => {
                              const v = num(e.target.value)
                              if (v > 0 && v !== p.price) setPrice(p.id, v)
                            }}
                          />
                          <div className="pos-val">
                            <strong>{money(value)}</strong>
                            <span className={tone(pl)}>{money(pl)} · {pctFmt(plPct)}</span>
                            <span className={`tiny ${tone(dayPct)}`}>heute {pctFmt(dayPct)}</span>
                          </div>
                          <Menu
                            aria-label={`Aktionen für ${p.symbol}`}
                            items={[
                              { label: 'Bearbeiten', icon: <EditIcon />, onSelect: () => openEditor('position', p.id) },
                              'separator',
                              { label: 'Entfernen', icon: <TrashIcon />, destructive: true, onSelect: () => removePosition(p.id) },
                            ]}
                          />
                        </li>
                      )
                    })}
                    {positions.length === 0 && <li className="empty">Noch keine Positionen. Klicke oben auf „Demo-Daten“ oder lege eine Aktie an.</li>}
                  </ul>
                </>
              )}

              {marketView === 'watch' && (
                <>
                  <form className="fin-form watch" onSubmit={addWatch}>
                    <Input  value={watchForm.symbol} onValueChange={(v) => setWatchForm({ ...watchForm, symbol: v })} placeholder="Symbol (z. B. MSFT)" />
                    <Input  inputMode="decimal" value={watchForm.price} onValueChange={(v) => setWatchForm({ ...watchForm, price: v })} placeholder="Kurs (optional)" />
                    <Input  inputMode="decimal" value={watchForm.target} onValueChange={(v) => setWatchForm({ ...watchForm, target: v })} placeholder="Zielkurs (optional)" />
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Beobachten</Button>
                  </form>
                  <div className="list-bar">
                    <span className="hint nomargin">Bei Erreichen deines Zielkurses erscheint ein grüner Hinweis.</span>
                    <Button size="sm" loading={loading} icon={<RefreshIcon />} onClick={refresh}>Live-Kurse</Button>
                  </div>
                  <ul className="task-list scroll" data-hi="markets:watchlist" data-hi-label="Watchlist">
                    {watch.map((w) => {
                      const ch = w.prev > 0 ? ((w.price - w.prev) / w.prev) * 100 : 0
                      const targetHit = Boolean(w.target && w.price > 0 && w.price <= w.target)
                      return (
                        <li key={w.id} className="pos-row" data-hi={`watch:${w.symbol}`} data-hi-label={`Watchlist ${w.symbol}`}>
                          <div className="pos-name">
                            <strong>
                              {w.symbol}
                              {targetHit && <span className="target-hit">Ziel erreicht</span>}
                            </strong>
                            {w.target ? <span>Ziel: {money(w.target)}</span> : null}
                          </div>
                          <Input
                            key={`${w.id}-${w.price}`}
                            className="mini" size="sm"
                            inputMode="decimal"
                            defaultValue={w.price ? String(w.price) : ''}
                            aria-label={`Kurs ${w.symbol}`}
                            onBlur={(e) => {
                              const v = num(e.target.value)
                              if (v > 0 && v !== w.price) setWatchPrice(w.id, v)
                            }}
                          />
                          <div className="pos-val">
                            <strong>{w.price ? money(w.price) : '–'}</strong>
                            <span className={tone(ch)}>{pctFmt(ch)}</span>
                          </div>
                          <Menu
                            aria-label={`Aktionen für ${w.symbol}`}
                            items={[{ label: 'Entfernen', icon: <TrashIcon />, destructive: true, onSelect: () => removeWatch(w.id) }]}
                          />
                        </li>
                      )
                    })}
                    {watch.length === 0 && <li className="empty">Deine Watchlist ist leer.</li>}
                  </ul>
                </>
              )}

              {marketView === 'analysis' && (
                <div data-hi="markets:analysis" data-hi-label="Portfolio-Analyse">
                  {analysis.rows.length === 0 ? (
                    <p className="empty">Lege zuerst Positionen im Portfolio an, dann analysiere ich Verteilung und Risiko.</p>
                  ) : (
                    <>
                      <div className="stat-row four">
                        <Stat label="Positionen" value={String(analysis.rows.length)} sub={`wirkt wie ${analysis.effN.toFixed(1)} gleich große`} />
                        <Stat
                          label="Größte Position"
                          value={`${analysis.top.weight.toFixed(0)} %`}
                          sub={analysis.top.symbol}
                          tn={analysis.level === 'high' ? 'down' : analysis.level === 'low' ? 'up' : ''}
                        />
                        <Stat label="Beste" value={pctFmt(analysis.best.plPct)} sub={analysis.best.symbol} tn={tone(analysis.best.plPct)} />
                        <Stat label="Schwächste" value={pctFmt(analysis.worst.plPct)} sub={analysis.worst.symbol} tn={tone(analysis.worst.plPct)} />
                      </div>

                      <span className="eyebrow group">Risiko-Check</span>
                      <ul className="check-list">
                        {checks.map((c) => (
                          <li key={c.text} className={c.ok ? 'ok' : 'warn'}>
                            <b>{c.ok ? '✓' : '!'}</b>
                            <span>{c.text}</span>
                          </li>
                        ))}
                      </ul>

                      <span className="eyebrow group">Gewinn / Verlust je Position</span>
                      <ul className="pl-bars">
                        {analysis.rows.map((r) => (
                          <li key={r.id}>
                            <span>{r.symbol}</span>
                            <div className="pl-track">
                              <i style={{ width: `${Math.min(100, Math.abs(r.plPct))}%`, background: r.pl >= 0 ? 'var(--up)' : 'var(--down)' }} />
                            </div>
                            <span className={tone(r.pl)}>{pctFmt(r.plPct)}</span>
                          </li>
                        ))}
                      </ul>

                      <span className="eyebrow group">Stresstest: Was, wenn der Markt fällt?</span>
                      <SliderField label="Marktrückgang" value={stress} onChange={setStress} min={0} max={60} step={1} suffix="%" />
                      <div className="stat-row">
                        <Stat label="Wert danach" value={money(analysis.value * (1 - stressPct / 100))} />
                        <Stat label="Verlust" value={money(-(analysis.value * stressPct) / 100)} tn="down" />
                        <Stat
                          label="Gesamt-G/V danach"
                          value={money(analysis.value * (1 - stressPct / 100) - totals.cost)}
                          tn={tone(analysis.value * (1 - stressPct / 100) - totals.cost)}
                        />
                      </div>
                      <p className="hint">
                        Vereinfachung: Alle Positionen fallen gleich stark. Echte Aktien schwanken unterschiedlich. Das ist eine
                        Lernhilfe, keine Prognose und keine Anlageberatung.
                      </p>
                    </>
                  )}
                </div>
              )}

              {marketView === 'journal' && (
                <div data-hi="markets:journal" data-hi-label="Trade-Journal">
                  <form className="journal-form" onSubmit={addJournal}>
                    <div className="task-form-row">
                      <Input
                        placeholder="Symbol"
                        className="compact"
                        value={journalForm.symbol}
                        onValueChange={(v) => setJournalForm((f) => ({ ...f, symbol: v }))}
                      />
                      <Segmented<JournalSide> size="sm" value={journalForm.side} onChange={(v) => setJournalForm((f) => ({ ...f, side: v }))} options={JOURNAL_SIDES} />
                      <Input
                        placeholder="Kurs (optional)"
                        inputMode="decimal"
                        className="compact"
                        value={journalForm.price}
                        onValueChange={(v) => setJournalForm((f) => ({ ...f, price: v }))}
                      />
                    </div>
                    <textarea
                      className="field"
                      rows={3}
                      placeholder="Warum? Deine Begründung, die Risiken und wann du wieder aussteigst …"
                      value={journalForm.reason}
                      onChange={(e) => setJournalForm((f) => ({ ...f, reason: e.target.value }))}
                    />
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Eintrag speichern</Button>
                  </form>
                  <p className="hint">Wer Entscheidungen aufschreibt, erkennt später Fehler und Muster. Das ist eine der besten Gewohnheiten beim Investieren.</p>
                  <ul className="task-list scroll">
                    {journal.map((j) => (
                      <li key={j.id} className="journal-item">
                        <span className={`side-chip ${j.side}`}>{JOURNAL_SIDES.find((x) => x.value === j.side)?.label}</span>
                        <div className="journal-text">
                          <strong>{j.symbol}{j.price ? ` @ ${money(j.price)}` : ''}</strong>
                          <p>{j.reason}</p>
                          <time>{new Date(j.date).toLocaleDateString('de-AT')}</time>
                        </div>
                        <Menu
                          aria-label={`Aktionen für ${j.symbol}`}
                          items={[{ label: 'Löschen', icon: <TrashIcon />, destructive: true, onSelect: () => removeJournal(j.id) }]}
                        />
                      </li>
                    ))}
                    {journal.length === 0 && <li className="empty">Noch keine Einträge.</li>}
                  </ul>
                </div>
              )}

              {marketView === 'settings' && (
                <div className="settings">
                  <Field label="Anzeige-Währung">
                    <Segmented<Currency>
                      value={settings.currency}
                      onChange={(c) => setSettings((s) => ({ ...s, currency: c }))}
                      options={[
                        { value: 'EUR', label: 'Euro €' },
                        { value: 'USD', label: 'Dollar $' },
                      ]}
                    />
                  </Field>
                  <Field label="Finnhub API-Key (optional, für Live-Kurse)">
                    <Input
                      
                      type="password"
                      autoComplete="off"
                      value={settings.apiKey}
                      onValueChange={(v) => setSettings((s) => ({ ...s, apiKey: v.trim() }))}
                      placeholder="Key von finnhub.io"
                    />
                  </Field>
                  <p className="hint">
                    Den kostenlosen Key bekommst du auf finnhub.io. Er bleibt nur lokal in deinem Browser gespeichert.
                  </p>

                  <span className="eyebrow group">Optimus Verbindung (API)</span>
                  {renderApiConfig(false)}
                </div>
              )}
            </div>
          )}

          {/* ================= TOOLS ================= */}
          {activeTab === 'Tools' && (
            <div className="glass-panel">
              <div className="lib-top">
                <div>
                  <span className="pill-badge">Rechner &amp; Fokus</span>
                  <h1 className="panel-title"><SplitText text="Tools" /></h1>
                </div>
                <div className="scroll-seg">
                  <Segmented<ToolView>
                    value={toolView}
                    onChange={setToolView}
                    options={[
                      { value: 'savings', label: 'Sparplan' },
                      { value: 'budget', label: 'Budget' },
                      { value: 'converter', label: 'Umrechner' },
                      { value: 'risk', label: 'Risiko' },
                      { value: 'percent', label: 'Prozent' },
                      { value: 'focus', label: 'Fokus' },
                    ]}
                  />
                </div>
              </div>

              {toolView === 'savings' && (
                <div data-hi="tools:savings" data-hi-label="Sparplan-Rechner">
                  <div className="calc-grid">
                    <Field label="Startkapital"><Input  inputMode="decimal" value={sav.start} onValueChange={(v) => setSav({ ...sav, start: v })} /></Field>
                    <SliderField label="Sparrate pro Monat" value={sav.monthly} onChange={(v) => setSav({ ...sav, monthly: v })} min={0} max={5000} step={25} suffix="€" />
                    <SliderField label="Rendite pro Jahr (%)" value={sav.rate} onChange={(v) => setSav({ ...sav, rate: v })} min={0} max={15} step={0.1} suffix="%" />
                    <SliderField label="Laufzeit (Jahre)" value={sav.years} onChange={(v) => setSav({ ...sav, years: v })} min={1} max={50} step={1} suffix="J" />
                  </div>
                  <div className="stat-row">
                    <Stat label="Endwert" value={money(savingsResult.fv)} />
                    <Stat label="Eingezahlt" value={money(savingsResult.paid)} />
                    <Stat label="Ertrag" value={money(savingsResult.gain)} tn={tone(savingsResult.gain)} />
                  </div>
                  <SavingsChart series={savingsSeries} money={money} />
                  <p className="hint">Monatliche Verzinsung, Einzahlung am Monatsende, vor Steuern und Gebühren. Keine Prognose.</p>
                </div>
              )}

              {toolView === 'risk' && (
                <div data-hi="tools:risk" data-hi-label="Risiko & CRV Rechner">
                  <div className="calc-grid">
                    <Field label="Kapital"><Input  inputMode="decimal" value={risk.capital} onValueChange={(v) => setRisk({ ...risk, capital: v })} /></Field>
                    <SliderField label="Risiko pro Trade (%)" value={risk.risk} onChange={(v) => setRisk({ ...risk, risk: v })} min={0.1} max={5} step={0.1} suffix="%" />
                    <Field label="Einstiegskurs"><Input  inputMode="decimal" value={risk.entry} onValueChange={(v) => setRisk({ ...risk, entry: v })} /></Field>
                    <Field label="Stop-Loss"><Input  inputMode="decimal" value={risk.stop} onValueChange={(v) => setRisk({ ...risk, stop: v })} /></Field>
                    <Field label="Take-Profit Ziel (optional)"><Input  inputMode="decimal" value={risk.tp} onValueChange={(v) => setRisk({ ...risk, tp: v })} /></Field>
                  </div>
                  <div className="stat-row four">
                    <Stat label="Stückzahl" value={String(riskResult.shares)} />
                    <Stat label="Positionswert" value={money(riskResult.value)} />
                    <Stat label="Max. Verlust" value={money(riskResult.maxLoss)} tn="down" />
                    <Stat
                      label="CRV / Ziel"
                      value={riskResult.crv > 0 ? `1 : ${riskResult.crv.toFixed(2)}` : '–'}
                      sub={riskResult.potentialProfit > 0 ? `+${money(riskResult.potentialProfit)}` : 'Take-Profit setzen'}
                      tn={riskResult.crv >= 2 ? 'up' : ''}
                    />
                  </div>
                  <p className="hint">Stückzahl = (Kapital × Risiko) ÷ Abstand zwischen Einstieg und Stop, abgerundet.</p>
                </div>
              )}

              {toolView === 'percent' && (
                <div data-hi="tools:percent" data-hi-label="Prozentrechner">
                  <span className="eyebrow group">Veränderung von A nach B</span>
                  <div className="calc-grid">
                    <Field label="A (vorher)"><Input  inputMode="decimal" value={pc.a} onValueChange={(v) => setPc({ ...pc, a: v })} /></Field>
                    <Field label="B (nachher)"><Input  inputMode="decimal" value={pc.b} onValueChange={(v) => setPc({ ...pc, b: v })} /></Field>
                  </div>
                  <div className="stat-row one">
                    <Stat label="Veränderung" value={pctFmt(changePct)} tn={tone(changePct)} />
                  </div>

                  <span className="eyebrow group">Anteil (Teil von Ganzem)</span>
                  <div className="calc-grid">
                    <Field label="Teil"><Input  inputMode="decimal" value={pc.part} onValueChange={(v) => setPc({ ...pc, part: v })} /></Field>
                    <Field label="Ganzes"><Input  inputMode="decimal" value={pc.whole} onValueChange={(v) => setPc({ ...pc, whole: v })} /></Field>
                  </div>
                  <div className="stat-row one">
                    <Stat label="Anteil in Prozent" value={`${sharePct.toFixed(2).replace('.', ',')} %`} />
                  </div>

                  <span className="eyebrow group">X % von Y berechnen</span>
                  <div className="calc-grid">
                    <Field label="Prozent (%)"><Input  inputMode="decimal" value={pc.pctOf} onValueChange={(v) => setPc({ ...pc, pctOf: v })} /></Field>
                    <Field label="Grundwert"><Input  inputMode="decimal" value={pc.baseOf} onValueChange={(v) => setPc({ ...pc, baseOf: v })} /></Field>
                  </div>
                  <div className="stat-row one">
                    <Stat label="Ergebnis" value={partOfValue.toFixed(2).replace('.', ',')} />
                  </div>
                </div>
              )}

              {toolView === 'focus' && (
                <div data-hi="tools:focus" data-hi-label="Fokus-Timer">
                  <FocusTimerPanel
                    focusSessions={focusSessions}
                    todayMinutes={todayFocusMin}
                    goals={focusGoals}
                    onAddGoal={(text) => setFocusGoals((prev) => [{ id: uid(), text, done: false, createdAt: Date.now() }, ...prev])}
                    onToggleGoal={(id) => setFocusGoals((prev) => prev.map((g) => (g.id === id ? { ...g, done: !g.done } : g)))}
                    onRemoveGoal={(id) => setFocusGoals((prev) => prev.filter((g) => g.id !== id))}
                    onSoundToggle={(enabled) => setFocusSound(enabled)}
                    onResetToday={() => {
                      setFocusLog({ date: todayStr(), minutes: 0 })
                      notify('Heutige Fokuszeit zurückgesetzt')
                    }}
                    onOpenMusic={() => setActiveTab('Music')}
                    onLockScreen={() => setFocusLocked(true)}
                  />
                </div>
              )}

              {toolView === 'budget' && (
                <Suspense fallback={<div className="hint" style={{ padding: '24px 0', textAlign: 'center' }}>Lade Budget…</div>}>
                  <BudgetTab
                    entries={budgetEntries}
                    monthlyLimit={budgetLimit}
                    currency={settings.currency}
                    onAdd={addBudgetEntry}
                    onRemove={removeBudgetEntry}
                    onLimitChange={setBudgetLimit}
                  />
                </Suspense>
              )}

              {toolView === 'converter' && (
                <Suspense fallback={<div className="hint" style={{ padding: '24px 0', textAlign: 'center' }}>Lade Umrechner…</div>}>
                  <ConverterTab />
                </Suspense>
              )}
            </div>
          )}

          {/* ================= SCHULE ================= */}
          {activeTab === 'School' && (
            <div className="glass-panel">
              <div className="lib-top">
                <div>
                  <span className="pill-badge">Hausaufgaben · Noten · Lernen</span>
                  <h1 className="panel-title"><SplitText text="Schule" /></h1>
                </div>
                  <Segmented<SchoolView>
                    value={schoolView}
                    onChange={setSchoolView}
                    options={[
                      { value: 'homework', label: 'Aufgaben' },
                      { value: 'exams', label: 'Prüfungen' },
                      { value: 'learn', label: 'Lernen' },
                      { value: 'grades', label: 'Noten' },
                      { value: 'cards', label: 'Karten' },
                      { value: 'lexicon', label: 'Lexikon' },
                    ]}
                  />
              </div>

              {schoolView === 'exams' && (
                <div data-hi="school:exams" data-hi-label="Prüfungen">
                  <form className="note-form" onSubmit={addExam}>
                    <div className="task-form-row">
                      <GlassSelect aria-label="Fach" items={SUBJECT_ITEMS} value={examForm.subject} onValueChange={(v) => setExamForm((f) => ({ ...f, subject: v }))} />
                      <GlassDatePicker className="date-input" aria-label="Prüfungsdatum" value={examForm.date} onValueChange={(v) => setExamForm((f) => ({ ...f, date: v }))} />
                    </div>
                    <Input placeholder="Prüfung / Schularbeit (z. B. 2. SA Vektoren)" value={examForm.title} onValueChange={(v) => setExamForm((f) => ({ ...f, title: v }))} />
                    <Input placeholder="Stoff / Themen (optional)" value={examForm.topic} onValueChange={(v) => setExamForm((f) => ({ ...f, topic: v }))} />
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Prüfung speichern</Button>
                  </form>
                  <ul className="task-list">
                    {sortedExams.length === 0 && <li className="empty">Noch keine Prüfungen eingetragen.</li>}
                    {sortedExams.map((ex) => {
                      const d = daysUntilYmd(ex.date)
                      const label = d === null ? ex.date : d < 0 ? 'Vorbei' : d === 0 ? 'Heute' : d === 1 ? 'Morgen' : `in ${d} T.`
                      const tn = d !== null && d <= 2 && d >= 0 ? 'late' : d !== null && d <= 7 && d >= 0 ? 'today' : 'soon'
                      return (
                        <li key={ex.id} className="exam-row">
                          <div className="exam-head">
                            <div className="exam-meta">
                              <strong>{ex.title}</strong>
                              <span className="subject-chip">{ex.subject}</span>
                              <span className={`due-chip ${tn}`}>{label}</span>
                            </div>
                            <div className="bento-head-actions">
                              <Button
                                size="sm"
                                icon={<SparkIcon size={13} />}
                                onClick={() => {
                                  setAiOpen(true)
                                  setAiView('chat')
                                  setAiInput(`Erstelle mir einen kompakten Lernplan für ${ex.subject}: ${ex.title}${ex.topic ? ` (Stoff: ${ex.topic})` : ''} am ${ex.date}.`)
                                }}
                              >
                                Lernplan
                              </Button>
                              <Button size="sm" aria-label="Prüfung löschen" onClick={() => removeExam(ex.id)}>×</Button>
                            </div>
                          </div>
                          {ex.topic && <span className="hint nomargin">{ex.topic}</span>}
                          <div className="focus-slider">
                            <span style={{ textAlign: 'left', minWidth: 66 }}>Fortschritt</span>
                            <Slider
                              aria-label={`Lernfortschritt für ${ex.title}`}
                              min={0}
                              max={100}
                              step={5}
                              value={ex.progress ?? 0}
                              onValueChange={(v) => updateExamProgress(ex.id, v)}
                            />
                            <span>{ex.progress ?? 0}%</span>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {schoolView === 'homework' && (
                <div data-hi="school:homework" data-hi-label="Hausaufgaben">
                  <form
                    className="task-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (addHomework(hwForm.title, hwForm.subject, hwForm.due)) setHwForm((f) => ({ ...f, title: '', due: '' }))
                    }}
                  >
                    <Input placeholder="Hausaufgabe, z. B. Aufgabe 5, Seite 42" value={hwForm.title} onValueChange={(v) => setHwForm((f) => ({ ...f, title: v }))} />
                    <div className="task-form-row">
                      <GlassSelect aria-label="Fach" items={SUBJECT_ITEMS} value={hwForm.subject} onValueChange={(v) => setHwForm((f) => ({ ...f, subject: v }))} />
                      <GlassDatePicker size="sm" aria-label="Fällig am" className="date-input" value={hwForm.due} onValueChange={(v) => setHwForm((f) => ({ ...f, due: v }))} />
                      <Button type="submit" variant="filled" icon={<PlusIcon />}>Hinzufügen</Button>
                    </div>
                  </form>
                  {homework.length > 0 && (
                    <div className="hw-filter-bar" role="group" aria-label="Hausaufgaben filtern">
                      {(
                        [
                          { id: 'all', label: `Alle (${homework.length})` },
                          { id: 'open', label: `Offen (${openHw})` },
                          { id: 'soon', label: 'Dringend' },
                          { id: 'done', label: `Erledigt (${homework.length - openHw})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          className={`hw-filter-pill${hwFilter === tab.id ? ' is-active' : ''}`}
                          onClick={() => {
                            hapticTap()
                            setHwFilter(tab.id)
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                      {homework.some((h) => h.done) && (
                        <button type="button" className="hw-filter-pill is-clear" onClick={clearDoneHomework}>
                          Erledigte entfernen
                        </button>
                      )}
                    </div>
                  )}
                  <ul className="task-list scroll">
                    {filteredHw.map((h) => {
                      const due = dueInfo(h)
                      return (
                        <li key={h.id} className={`task-row${h.done ? ' is-done' : ''}`}>
                          <Check checked={h.done} onChange={() => toggleHomework(h.id)} label={`${h.title} erledigt`} />
                          <span className="task-title">{h.title}</span>
                          <span className="subject-chip">{h.subject}</span>
                          {due && <span className={`due-chip ${due.tone}`}>{due.label}</span>}
                          <Menu
                            aria-label={`Aktionen für ${h.title}`}
                            items={[{ label: 'Löschen', icon: <TrashIcon />, destructive: true, onSelect: () => removeHomework(h.id) }]}
                          />
                        </li>
                      )
                    })}
                    {homework.length === 0 && <li className="empty">Keine Hausaufgaben. Trag die erste ein oder sag es Optimus.</li>}
                    {homework.length > 0 && filteredHw.length === 0 && <li className="empty">Keine Hausaufgaben in diesem Filter.</li>}
                  </ul>
                </div>
              )}

              {schoolView === 'grades' && (
                <div data-hi="school:grades" data-hi-label="Noten">
                  <div className="stat-row">
                    <Stat
                      label="Gesamtschnitt"
                      value={overallAvg ? fmtAvg(overallAvg) : '–'}
                      sub="1 = sehr gut, 5 = nicht genügend"
                      tn={overallAvg ? (overallAvg <= 2.5 ? 'up' : overallAvg > 3.5 ? 'down' : '') : ''}
                    />
                    <Stat label="Noten" value={String(grades.length)} sub={`${subjStats.length} Fächer`} />
                    <Stat label="Bestes Fach" value={subjStats[0]?.subject ?? '–'} sub={subjStats[0] ? `Ø ${fmtAvg(subjStats[0].avg)}` : undefined} tn={subjStats[0] ? 'up' : ''} />
                  </div>

                  <form
                    className="task-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (addGrade(gradeForm.subject, gradeForm.label, Number(gradeForm.value), Number(gradeForm.weight)))
                        setGradeForm((f) => ({ ...f, label: '' }))
                    }}
                  >
                    <div className="task-form-row">
                      <GlassSelect aria-label="Fach" items={SUBJECT_ITEMS} value={gradeForm.subject} onValueChange={(v) => setGradeForm((f) => ({ ...f, subject: v }))} />
                      <GlassSelect aria-label="Note" items={GRADE_ITEMS} value={gradeForm.value} onValueChange={(v) => setGradeForm((f) => ({ ...f, value: v }))} />
                      <GlassSelect aria-label="Gewichtung" items={WEIGHT_ITEMS} value={gradeForm.weight} onValueChange={(v) => setGradeForm((f) => ({ ...f, weight: v }))} />
                    </div>
                    <div className="task-form-row">
                      <Input placeholder="Bezeichnung, z. B. 2. Schularbeit" value={gradeForm.label} onValueChange={(v) => setGradeForm((f) => ({ ...f, label: v }))} />
                      <Button type="submit" variant="filled" icon={<PlusIcon />}>Eintragen</Button>
                    </div>
                  </form>

                  <ul className="grade-list">
                    {subjStats.map((sa) => (
                      <li key={sa.subject}>
                        <div className="grade-head">
                          <strong>{sa.subject}</strong>
                          <span className={sa.avg <= 2.5 ? 'up' : sa.avg > 3.5 ? 'down' : ''}>Ø {fmtAvg(sa.avg)}</span>
                        </div>
                        <Progress value={Math.max(0, 5 - sa.avg)} max={4} aria-label={`Schnitt ${sa.subject}`} />
                        <div className="grade-chips">
                          {grades
                            .filter((g) => g.subject === sa.subject)
                            .map((g) => (
                              <span key={g.id} className="grade-chip" title={g.label}>
                                {g.value}<small>×{g.weight}</small>
                                <button type="button" aria-label="Note löschen" onClick={() => removeGrade(g.id)}>✕</button>
                              </span>
                            ))}
                        </div>
                      </li>
                    ))}
                    {grades.length === 0 && <li className="empty">Noch keine Noten eingetragen.</li>}
                  </ul>

                  <span className="eyebrow group">Notenrechner: Was brauche ich?</span>
                  <div className="calc-grid">
                    <div className="labeled">
                      <span>Fach</span>
                      <GlassSelect aria-label="Fach" items={SUBJECT_ITEMS} value={goal.subject} onValueChange={(v) => setGoal((g) => ({ ...g, subject: v }))} />
                    </div>
                    <div className="labeled">
                      <span>Gewichtung der nächsten Note</span>
                      <GlassSelect aria-label="Gewichtung" items={WEIGHT_ITEMS} value={goal.weight} onValueChange={(v) => setGoal((g) => ({ ...g, weight: v }))} />
                    </div>
                    <SliderField label="Zielschnitt" value={goal.target} onChange={(v) => setGoal((g) => ({ ...g, target: v }))} min={1} max={4} step={0.1} />
                  </div>
                  <div className="goal-result">
                    {goalResult.need < 1
                      ? 'Mit der nächsten Note ist dieser Schnitt nicht mehr erreichbar. Dafür brauchst du mehrere gute Noten.'
                      : goalResult.need >= 5
                        ? 'Dein Ziel ist schon sicher, selbst mit einer 5.'
                        : `Du brauchst mindestens eine ${Math.floor(goalResult.need + 1e-9)} (genau ${goalResult.need.toFixed(2).replace('.', ',')}).`}
                    {goalResult.avg !== null && <small>Aktueller Schnitt in {goal.subject}: {fmtAvg(goalResult.avg)}</small>}
                  </div>
                </div>
              )}

              {schoolView === 'cards' && (
                <div data-hi="school:cards" data-hi-label="Lernkarten">
                  {study ? (
                    <div className="study">
                      <Progress value={study.i} max={study.ids.length} aria-label="Fortschritt" />
                      {studyCard ? (
                        <Glass className="study-card">
                          <span className="eyebrow">{studyCard.subject} · Karte {study.i + 1} von {study.ids.length}</span>
                          <p className="study-front">{studyCard.front}</p>
                          {study.show && <p className="study-back">{studyCard.back}</p>}
                        </Glass>
                      ) : (
                        <p className="empty">Karte nicht gefunden.</p>
                      )}
                      {!study.show ? (
                        <Button variant="filled" onClick={() => setStudy({ ...study, show: true })}>Antwort zeigen</Button>
                      ) : (
                        <div className="srs-row">
                          <Button destructive onClick={() => answerCardSrs('again')}>Nochmal</Button>
                          <Button onClick={() => answerCardSrs('hard')}>Schwer</Button>
                          <Button variant="filled" onClick={() => answerCardSrs('good')}>Gut</Button>
                          <Button tint="#4ade80" onClick={() => answerCardSrs('easy')}>Leicht</Button>
                        </div>
                      )}
                      <Button size="sm" onClick={() => setStudy(null)}>Beenden</Button>
                    </div>
                  ) : (
                    <>
                      <div className="stat-row">
                        <Stat label="Neu / unsicher" value={String(cardsInScope.filter((c) => c.box === 1).length)} />
                        <Stat label="Gefestigt" value={String(cardsInScope.filter((c) => c.box === 2).length)} />
                        <Stat label="Sitzt" value={String(cardsInScope.filter((c) => c.box === 3).length)} tn="up" />
                      </div>
                      <div className="list-bar">
                        <GlassSelect
                          aria-label="Fach filtern"
                          items={[{ value: 'all', label: 'Alle Fächer' }, ...cardSubjects.map((x) => ({ value: x, label: x }))]}
                          value={cardFilter}
                          onValueChange={setCardFilter}
                        />
                        <Button variant="filled" disabled={cardsInScope.length === 0} onClick={startStudy}>
                          Lernen starten ({Math.min(20, cardsInScope.length)})
                        </Button>
                      </div>
                      <form
                        className="note-form"
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (addCards([{ front: cardForm.front, back: cardForm.back }], cardForm.subject)) setCardForm((f) => ({ ...f, front: '', back: '' }))
                        }}
                      >
                        <div className="task-form-row">
                          <GlassSelect aria-label="Fach" items={SUBJECT_ITEMS} value={cardForm.subject} onValueChange={(v) => setCardForm((f) => ({ ...f, subject: v }))} />
                        </div>
                        <Input placeholder="Vorderseite: Frage oder Begriff" value={cardForm.front} onValueChange={(v) => setCardForm((f) => ({ ...f, front: v }))} />
                        <textarea className="field" rows={2} placeholder="Rückseite: Antwort" value={cardForm.back} onChange={(e) => setCardForm((f) => ({ ...f, back: e.target.value }))} />
                        <Button type="submit" variant="filled" icon={<PlusIcon />}>Karte speichern</Button>
                      </form>
                      <p className="hint">Falsch beantwortete Karten kommen zuerst wieder dran. Tipp: Lass die KI Karten zu einem Thema erstellen.</p>
                      <ul className="task-list scroll">
                        {cardsInScope.map((c) => (
                          <li key={c.id} className="task-row">
                            <span className={`box-dot box-${c.box}`} title={`Stufe ${c.box}`} />
                            <span className="task-title">{c.front}</span>
                            <span className="subject-chip">{c.subject}</span>
                            <Menu
                              aria-label={`Aktionen für ${c.front}`}
                              items={[{ label: 'Löschen', icon: <TrashIcon />, destructive: true, onSelect: () => removeCard(c.id) }]}
                            />
                          </li>
                        ))}
                        {cardsInScope.length === 0 && <li className="empty">Noch keine Karten. Speichere Begriffe aus dem Lexikon oder erstelle eigene.</li>}
                      </ul>
                    </>
                  )}
                </div>
              )}

              {schoolView === 'learn' && (
                <Suspense fallback={<p className="empty">Lade Lern-Werkstatt…</p>}>
                  <LearnStudio
                    cards={cards}
                    exams={exams}
                    focusLog={focusLog}
                    focusHistory={focusHistory}
                    focusDailyGoal={focusDailyGoal}
                    onChangeDailyGoal={setFocusDailyGoal}
                    onRateCard={rateCardById}
                    onStartFocus={() => {
                      setToolView('focus')
                      setActiveTab('Tools')
                    }}
                    onOpenCards={() => setSchoolView('cards')}
                    onAskAiQuiz={(subj) => {
                      setAiOpen(true)
                      setAiView('chat')
                      setAiInput(`Erstelle mir 6 Lernkarten für das Fach ${subj} zum Üben.`)
                    }}
                  />
                </Suspense>
              )}

              {schoolView === 'lexicon' && (
                <div data-hi="school:lexicon" data-hi-label="Börsen-Lexikon">
                  <Input type="search" size="lg" aria-label="Begriff suchen" placeholder="Begriff suchen: KGV, ETF, Dividende …" value={lexQ} onValueChange={setLexQ} />
                  <ul className="lex-list">
                    {lexHits.map((l) => (
                      <li key={l.term} className="lex-item">
                        <div>
                          <strong>{l.term}</strong>
                          <p>{l.def}</p>
                        </div>
                        <Button size="sm" icon={<PlusIcon />} aria-label={`${l.term} als Lernkarte speichern`} onClick={() => addCards([{ front: l.term, back: l.def }], 'Wirtschaft')} />
                      </li>
                    ))}
                    {lexHits.length === 0 && <li className="empty">Kein Begriff gefunden.</li>}
                  </ul>
                  <p className="hint">Lernhilfe, keine Anlageberatung. Steuer- und Rechtsfragen bitte bei offiziellen Stellen prüfen.</p>
                </div>
              )}
            </div>
          )}

          {/* ================= SEARCH ================= */}
          {/* ================= MUSIK ================= */}
          {activeTab === 'Music' && (
            <Suspense fallback={<div className="glass-panel"><p className="empty">Lade Musik-Bereich…</p></div>}>
              <MusicTab
                playlists={playlists}
                onAddPlaylist={(item) => setPlaylists((prev) => [item, ...prev])}
                onRemovePlaylist={(id) => removeWithUndo(playlists, setPlaylists, id, 'Playlist gelöscht')}
                onNotify={notify}
              />
            </Suspense>
          )}

          {activeTab === 'Search' && (
            <div className="glass-panel">
              <span className="pill-badge">Schnellsuche im Profil</span>
              <h1 className="panel-title"><SplitText text="Suche" /></h1>
              <p className="panel-subtitle">Durchsucht Aufgaben, Notizen, Portfolio, Watchlist, KI-Widgets und Tools gleichzeitig.</p>

              <Input
                autoFocus
                type="search"
                size="lg"
                icon={<SearchIcon size={16} active color="var(--icon-active)" />}
                aria-label="Alles durchsuchen"
                placeholder="Alles durchsuchen…"
                value={query}
                onValueChange={setQuery}
              />

              {!q && <p className="empty big">Tippe etwas ein, um zu starten.</p>}
              {q && totalHits === 0 && <p className="empty big">Nichts gefunden für „{query}“.</p>}

              {featureHits.length > 0 && (
                <>
                  <span className="eyebrow group">Funktionen · {featureHits.length}</span>
                  <ul className="result-list">
                    {featureHits.map((f) => (
                      <li key={f.hi}>
                        <button
                          type="button"
                          className="result-item"
                          onClick={() => triggerHighlights([{ target: f.hi, label: f.label }], { tab: f.tab, subview: f.sub })}
                        >
                          <span>{f.label}</span>
                          <span className="result-type">Bereich</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {widgetHits.length > 0 && (
                <>
                  <span className="eyebrow group">KI-Widgets · {widgetHits.length}</span>
                  <ul className="result-list">
                    {widgetHits.map((w) => (
                      <li key={w.id}>
                        <button
                          type="button"
                          className="result-item"
                          onClick={() => triggerHighlights([{ target: `widget:${w.title}`, label: w.title }], { tab: 'Home' })}
                        >
                          <span>{w.title}</span>
                          <span className="result-type">Widget</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {stockHits.length > 0 && (
                <>
                  <span className="eyebrow group">Aktien · {stockHits.length}</span>
                  <ul className="result-list">
                    {stockHits.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          className="result-item"
                          onClick={() =>
                            triggerHighlights(
                              [{ target: `${s.kind === 'Portfolio' ? 'position' : 'watch'}:${s.symbol}`, label: s.symbol }],
                              { tab: 'Markets', subview: s.kind === 'Portfolio' ? 'portfolio' : 'watch' },
                            )
                          }
                        >
                          <span>{s.symbol}</span>
                          <span className="result-type">{s.kind}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {taskHits.length > 0 && (
                <>
                  <span className="eyebrow group">Aufgaben · {taskHits.length}</span>
                  <ul className="result-list">
                    {taskHits.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          className="result-item"
                          onClick={() =>
                            triggerHighlights([{ target: `task:${t.title}`, label: t.title }], { tab: 'Library', subview: 'tasks' })
                          }
                        >
                          <span className={`prio prio-${t.priority}`} />
                          <span className={t.done ? 'strike' : ''}>{t.title}</span>
                          <span className="result-type">{t.done ? 'Erledigt' : 'Offen'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {noteHits.length > 0 && (
                <>
                  <span className="eyebrow group">Notizen · {noteHits.length}</span>
                  <ul className="result-list">
                    {noteHits.map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          className="result-item"
                          onClick={() =>
                            triggerHighlights([{ target: `note:${n.title}`, label: n.title }], { tab: 'Library', subview: 'notes' })
                          }
                        >
                          <span>{n.title}</span>
                          <span className="result-type">{n.pinned ? 'Angepinnt' : 'Notiz'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {/* ================= LIBRARY ================= */}
          {activeTab === 'Library' && (
            <div className="glass-panel">
              <div className="lib-top">
                <div>
                  <span className="pill-badge">Collection</span>
                  <h1 className="panel-title"><SplitText text="Library" /></h1>
                </div>
                <Segmented<LibView>
                  value={libView}
                  onChange={setLibView}
                  options={[
                    { value: 'tasks', label: 'Aufgaben' },
                    { value: 'calendar', label: 'Kalender' },
                    { value: 'notes', label: 'Notizen' },
                  ]}
                />
              </div>

              {libView === 'tasks' && (
                <div data-hi="library:tasks" data-hi-label="Aufgabenliste">
                  <form
                    className="task-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (addTask(taskTitle, taskPrio, taskDue)) {
                        setTaskTitle('')
                        setTaskDue('')
                      }
                    }}
                  >
                    <Input  value={taskTitle} onValueChange={(v) => setTaskTitle(v)} placeholder="Neue Aufgabe…" />
                    <div className="task-form-row">
                      <Segmented<Priority> size="sm" value={taskPrio} onChange={setTaskPrio} options={PRIORITIES} />
                      <GlassDatePicker size="sm" aria-label="Fällig am" className="date-input" value={taskDue} onValueChange={setTaskDue} />
                    </div>
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Hinzufügen</Button>
                  </form>

                  <div className="list-bar">
                    <Segmented<Filter>
                      value={filter}
                      onChange={setFilter}
                      options={[
                        { value: 'all', label: 'Alle' },
                        { value: 'open', label: 'Offen' },
                        { value: 'done', label: 'Erledigt' },
                      ]}
                    />
                    <div className="note-actions">
                      <Input
                        className="compact task-filter-input" size="sm"
                        value={taskSearch}
                        onValueChange={(v) => setTaskSearch(v)}
                        placeholder="Aufgaben filtern…"
                      />
                      <Button
                        size="sm"
                        destructive
                        disabled={done === 0}
                        onClick={() =>
                          setConfirm({
                            title: 'Erledigte Aufgaben löschen?',
                            description: `${done} ${done === 1 ? 'Aufgabe wird' : 'Aufgaben werden'} entfernt. Direkt danach kannst du es rückgängig machen.`,
                            label: 'Löschen',
                            action: clearDone,
                          })
                        }
                      >
                        Erledigte löschen
                      </Button>
                    </div>
                  </div>

                  {tasks.length > 0 && (
                    <div className="task-progress">
                      <Progress value={done} max={tasks.length} aria-label="Erledigte Aufgaben" />
                      <span>{done} von {tasks.length} erledigt{overdue > 0 ? ` · ${overdue} überfällig` : ''}</span>
                    </div>
                  )}

                  <ul className="task-list scroll">
                    {visibleTasks.map((t) => (
                      <TaskRow
                        key={t.id}
                        task={t}
                        onToggle={() => toggleTask(t.id)}
                        onEdit={() => openEditor('task', t.id)}
                        onRemove={() => removeTask(t.id)}
                      />
                    ))}
                    {visibleTasks.length === 0 && <li className="empty">Hier ist nichts.</li>}
                  </ul>
                </div>
              )}

              {libView === 'calendar' && (
                <Suspense fallback={<p className="empty">Lade Kalender…</p>}>
                  <CalendarTab
                    key={`${calInitialView}:${calViewSeq}`}
                    events={calendarEvents}
                    tasks={tasks}
                    homework={homework}
                    exams={exams}
                    timetable={timetable}
                    initialView={calInitialView}
                    onAddEvent={addCalendarEvent}
                    onRemoveEvent={removeCalendarEvent}
                    onAddLesson={addLesson}
                    onRemoveLesson={removeLesson}
                    onToggleTask={toggleTask}
                    onToggleHomework={toggleHomework}
                    onOpenExamPlan={(ex) => {
                      setAiOpen(true)
                      setAiView('chat')
                      setAiInput(`Erstelle mir einen kompakten Lernplan für ${ex.subject}: ${ex.title}${ex.topic ? ` (Stoff: ${ex.topic})` : ''} am ${ex.date}.`)
                    }}
                    onStartFocus={() => {
                      setToolView('focus')
                      setActiveTab('Tools')
                    }}
                  />
                </Suspense>
              )}

              {libView === 'notes' && (
                <div data-hi="library:notes" data-hi-label="Notizen">
                  <form className="note-form" onSubmit={addNote}>
                    <Input  value={noteTitle} onValueChange={(v) => setNoteTitle(v)} placeholder="Titel" />
                    <textarea className="field" rows={3} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Schreib etwas auf…" />
                    <Button type="submit" variant="filled" icon={<PlusIcon />}>Notiz speichern</Button>
                  </form>

                  <div className="note-search">
                    <Input
                      type="search"
                      size="sm"
                      aria-label="Notizen filtern"
                      placeholder="Notizen filtern…"
                      value={noteSearch}
                      onValueChange={setNoteSearch}
                    />
                  </div>

                  <div className="note-grid">
                    {visibleNotes.map((n) => (
                      <article key={n.id} className="note-card" onMouseMove={spotlight} data-hi={`note:${n.title}`} data-hi-label={n.title}>
                        <header>
                          <strong>{n.title}</strong>
                          <div className="note-actions">
                            <Button
                              size="sm"
                              variant={n.pinned ? 'filled' : 'glass'}
                              icon={<PinIcon filled={n.pinned} />}
                              aria-label={n.pinned ? 'Lösen' : 'Anpinnen'}
                              onClick={() => togglePin(n.id)}
                            />
                            <Menu
                              aria-label={`Aktionen für ${n.title}`}
                              items={[
                                { label: 'Bearbeiten', icon: <EditIcon />, onSelect: () => openEditor('note', n.id) },
                                'separator',
                                { label: 'Löschen', icon: <TrashIcon />, destructive: true, onSelect: () => removeNote(n.id) },
                              ]}
                            />
                          </div>
                        </header>
                        <p>{n.body}</p>
                        <time>{new Date(n.createdAt).toLocaleDateString('de-AT')}</time>
                      </article>
                    ))}
                    {visibleNotes.length === 0 && <p className="empty">{notes.length === 0 ? 'Noch keine Notizen.' : 'Keine Treffer.'}</p>}
                  </div>
                </div>
              )}

              <footer className="backup" data-hi="library:backup" data-hi-label="Backup & Daten">
                <span className="eyebrow">Backup</span>
                <div className="backup-actions">
                  <Button size="sm" icon={<DownloadIcon />} onClick={exportData}>Export</Button>
                  <Button size="sm" icon={<UploadIcon />} onClick={() => fileRef.current?.click()}>Import</Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f)
                        setConfirm({
                          title: 'Backup importieren?',
                          description: 'Deine aktuellen Daten werden durch den Inhalt des Backups ersetzt.',
                          label: 'Importieren',
                          action: () => importData(f),
                        })
                      e.target.value = ''
                    }}
                  />
                </div>
              </footer>
            </div>
          )}
        </div>
      </main>

      {/* ================= OPTIMUS & STUDIO ================= */}
      <button
        type="button"
        className={`ai-orb${settings.wakeWord ? ' is-wake' : ''}`}
        aria-label="Optimus öffnen"
        aria-expanded={aiOpen}
        title="Optimus (Strg/⌘ + J)"
        onClick={() => {
          react(aiOpen ? 'happy' : 'wink', 1300)
          setAiOpen((o) => !o)
        }}
      >
        <Buddy mood={shownMood} size={46} />
      </button>

      {aiOpen && (
        <Glass className={`ai-panel${aiExpanded ? ' is-expanded' : ''}`} role="dialog" aria-label="Optimus">
          <header className="ai-head">
            <div className="ai-title">
              <span className="ai-badge"><SparkIcon size={16} /></span>
              <div>
                <strong>Optimus</strong>
                <span>{settings.wakeWord ? 'Hört auf „Hey Optimus“' : 'Sprachassistent · bereit'}</span>
              </div>
            </div>
            <div className="ai-head-actions">
              <Button
                size="sm"
                variant={settings.wakeWord ? 'filled' : 'glass'}
                icon={<MicIcon />}
                aria-label="Hey Optimus Zuhör-Modus umschalten"
                onClick={() => {
                  const next = !settings.wakeWord
                  setSettings((st) => ({ ...st, wakeWord: next }))
                  notify(next ? '„Hey Optimus“ aktiv (solange die App offen ist)' : '„Hey Optimus“ pausiert')
                }}
              />
              <Button
                size="sm"
                variant={settings.voiceReply !== false ? 'filled' : 'glass'}
                icon={settings.voiceReply !== false ? <VolumeOnIcon /> : <VolumeOffIcon />}
                aria-label="Sprachausgabe umschalten"
                onClick={() => {
                  const next = settings.voiceReply === false
                  setSettings((st) => ({ ...st, voiceReply: next }))
                  if (!next) stopSpeaking()
                  notify(next ? 'Sprachausgabe aktiviert' : 'Sprachausgabe stumm')
                }}
              />
              <Button
                size="sm"
                icon={<ExpandIcon />}
                aria-label="Größe umschalten"
                onClick={() => setAiExpanded((e) => !e)}
              />
              <Button size="sm" icon={<NewChatIcon />} aria-label="Neuer Chat" onClick={resetChat} />
              <Button size="sm" icon={<CloseIcon />} aria-label="Schließen" onClick={() => setAiOpen(false)} />
            </div>
          </header>

          <div className="ai-nav">
            <Segmented<AiView>
              value={aiView}
              onChange={setAiView}
              options={[
                { value: 'chat', label: 'Optimus' },
                { value: 'studio', label: `Studio (${widgets.length})` },
                { value: 'project', label: projectDir ? 'Projekt ✓' : 'Projekt' },
                { value: 'api', label: 'Einst.' },
              ]}
            />
            <span className="ai-nav-status">
              {settings.wakeWord ? '● Aktiv' : 'Bereit'}
            </span>
          </div>

          {/* ---- TAB 1: AGENT CHAT ---- */}
          {aiView === 'chat' && (
            <>
              <div className="ai-body">
                {!hasValidAuth && (
                  <div className="ai-setup">
                    <div className="studio-head">
                      <strong>Optimus einrichten</strong>
                      <Button size="sm" type="button" onClick={() => setAiView('api')}>Einstellungen öffnen</Button>
                    </div>
                    <p>Navigation, Highlights, Stundenplan, Fokus-Sperre &amp; Musik funktionieren sofort. Für allgemeine Wissensfragen kannst du in den Einstellungen eine Verbindung hinterlegen.</p>
                  </div>
                )}

                {chat.length === 0 && (
                  <div className="ai-empty">
                    <button type="button" className="buddy-btn" onClick={poke} aria-label="Optimus anstupsen">
                      <Buddy mood={shownMood} size={84} />
                    </button>
                    <span className="mood-text">{MOOD_TEXT[shownMood]}</span>
                    <strong>Hey, ich bin Optimus</strong>
                    <p>
                      Sag einfach „Hey Optimus“ oder tipp auf das Mikrofon. Ich öffne &amp; markiere alles im Dashboard, starte deine Fokus-Sperre und beantworte deine Fragen.
                    </p>
                  </div>
                )}

                {chat.map((m, i) => (
                  <div key={i} className={`msg ${m.role}${m.error ? ' error' : ''}`}>
                    {m.role === 'assistant' && (m.source || (m.actions && m.actions.length > 0) || m.highlights) && (
                      <div className="msg-actions">
                        {m.source && (
                          <span className={`msg-source-chip is-${m.source}`}>
                            {m.source === 'local' ? 'Optimus · Direkt' : 'Optimus'}
                          </span>
                        )}
                        {m.actions?.map((a, j) => (
                          <span key={j} className="action-chip">✓ {a}</span>
                        ))}
                        {m.highlights && (
                          <button
                            type="button"
                            className="msg-hi-btn"
                            onClick={() =>
                              triggerHighlights(m.highlights!.items, {
                                tab: m.highlights!.tab,
                                subview: m.highlights!.subview,
                                calView: m.highlights!.calView,
                                scroll: true,
                                dim: true,
                              })
                            }
                          >
                            ✦ Erneut highlighten ({m.highlights.items.length})
                          </button>
                        )}
                      </div>
                    )}
                    <MessageContent
                      content={m.content}
                      onCopy={(code) => {
                        navigator.clipboard?.writeText(code)
                        notify('Code kopiert')
                      }}
                    />
                  </div>
                ))}

                {aiBusy && (
                  <div className="msg assistant">
                    {agentStep && <div className="agent-step">{agentStep}</div>}
                    <span className="typing"><i /><i /><i /></span>
                  </div>
                )}
                <div ref={chatEnd} />
              </div>

              <div className="ai-foot">
                {chat.length === 0 && (
                  <div className="chip-row">
                    {SUGGESTIONS[activeTab].map((s) => (
                      <button key={s} type="button" className="glass-tag" onClick={() => sendAi(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                {voiceListening && (
                  <div className="voice-live-bar" role="status">
                    <span className="voice-dot" aria-hidden="true" />
                    <span className="voice-live-text">
                      {voiceInterim || 'Ich höre zu… sag z. B. „Zeig mir den Stundenplan“'}
                    </span>
                    <button type="button" className="voice-stop-btn" onClick={() => toggleVoiceListen(true)}>
                      Stopp
                    </button>
                  </div>
                )}
                <form
                  className="ai-input"
                  onSubmit={(e) => {
                    e.preventDefault()
                    sendAi(aiInput)
                  }}
                >
                  <button
                    type="button"
                    className={`mic-btn${voiceListening ? ' is-listening' : ''}`}
                    aria-label={voiceListening ? 'Zuhören beenden' : 'Sprechen'}
                    onClick={() => toggleVoiceListen(true)}
                  >
                    <MicIcon />
                  </button>
                  <textarea
                    className="field"
                    rows={1}
                    autoFocus
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        sendAi(aiInput)
                      }
                    }}
                    placeholder="Sag „Hey Optimus“ oder schreib hier…"
                  />
                  <Button type="submit" variant="filled" loading={aiBusy} icon={<SendIcon />} aria-label="Senden" />
                </form>
              </div>
            </>
          )}

          {/* ---- TAB 2: WIDGETS & LIVE-CSS STUDIO ---- */}
          {aiView === 'studio' && (
            <div className="ai-body">
              <div className="studio-section">
                <div className="studio-head">
                  <span className="eyebrow">Live-Theme &amp; Akzent</span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setThemeTokens({})
                      notify('Theme zurückgesetzt')
                    }}
                  >
                    Reset
                  </Button>
                </div>
                <div className="theme-swatches">
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className="swatch"
                      style={{ background: hex }}
                      aria-label={`Akzentfarbe ${hex}`}
                      onClick={() => setThemeTokens((t) => ({ ...t, accent: hex }))}
                    />
                  ))}
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-head">
                  <span className="eyebrow">Dashboard-Widgets ({widgets.length})</span>
                  <Button
                    size="sm"
                    icon={<SparkIcon size={13} />}
                    onClick={() => {
                      setAiView('chat')
                      setAiInput('Programmiere mir ein Widget für: ')
                    }}
                  >
                    Neu per KI
                  </Button>
                </div>
                {widgets.length ? (
                  <div className="studio-list">
                    {widgets.map((w) => (
                      <div key={w.id} className="studio-item">
                        <div className="studio-item-meta">
                          <strong>{w.title}</strong>
                          <span>ID: {w.id} · {w.span === 2 ? 'Volle Breite' : '1 Spalte'} · {w.height || 220}px</span>
                        </div>
                        <div className="note-actions">
                          <Button
                            size="sm"
                            onClick={() => {
                              setAiView('chat')
                              setAiInput(`Verbessere Widget "${w.title}" (${w.id}): `)
                            }}
                          >
                            Bearbeiten
                          </Button>
                          <Button
                            size="sm"
                            destructive
                            icon={<TrashIcon />}
                            aria-label="Widget löschen"
                            onClick={() => setWidgets((prev) => prev.filter((x) => x.id !== w.id))}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="hint nomargin">Noch keine eigenen Widgets. Sag dem Agenten einfach, was er bauen soll!</p>
                )}
              </div>

              <div className="studio-section">
                <div className="studio-head">
                  <span className="eyebrow">Live Custom-CSS der Website</span>
                  <Button
                    size="sm"
                    destructive
                    disabled={!customCss}
                    onClick={() => {
                      setCustomCss('')
                      notify('Custom-CSS geleert')
                    }}
                  >
                    CSS leeren
                  </Button>
                </div>
                <textarea
                  className="field mono"
                  rows={8}
                  value={customCss}
                  onChange={(e) => setCustomCss(e.target.value)}
                  placeholder="/* Hier schreibt Optimus oder du direkt Live-CSS für die gesamte App */"
                />
              </div>
            </div>
          )}

          {/* ---- TAB 3: LOKALER PROJEKT-CODE ---- */}
          {aiView === 'project' && (
            <div className="ai-body">
              <div className="studio-section">
                <div className="studio-head">
                  <div>
                    <span className="eyebrow">Echter Quellcode-Agent</span>
                    <p className="hint nomargin">
                      {projectDir
                        ? `Verbunden mit „${projectDir.name}“. Optimus kann jetzt Dateien lesen und direkt ändern (Vite HMR aktualisiert sofort).`
                        : 'Verbinde deinen lokalen Projektordner (z. B. src/), damit die KI echten React/CSS-Code auf der Festplatte bearbeiten kann.'}
                    </p>
                  </div>
                  <div className="note-actions">
                    {fileBackups.length > 0 && (
                      <Button size="sm" onClick={undoLastFileEdit}>
                        Rückgängig ({fileBackups.length})
                      </Button>
                    )}
                    <Button size="sm" variant="filled" icon={<FolderIcon />} onClick={connectProject}>
                      {projectDir ? 'Ordner wechseln' : 'Ordner verbinden'}
                    </Button>
                  </div>
                </div>
              </div>

              {projectDir && (
                <div className="project-layout">
                  <div className="file-tree scroll">
                    {projectFiles.map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={`file-item${selectedFile === f ? ' is-active' : ''}`}
                        onClick={() => previewProjectFile(f)}
                        title={f}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="file-preview">
                    <div className="studio-head">
                      <span className="eyebrow">{selectedFile || 'Datei wählen'}</span>
                      {selectedFile && (
                        <Button
                          size="sm"
                          icon={<SparkIcon size={13} />}
                          onClick={() => {
                            setAiView('chat')
                            setAiInput(`Lies ${selectedFile} und `)
                          }}
                        >
                          Mit KI bearbeiten
                        </Button>
                      )}
                    </div>
                    <pre className="widget-code-preview" style={{ maxHeight: 330 }}>
                      {selectedFileContent || 'Klicke links auf eine Datei, um den Quellcode anzuzeigen.'}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---- TAB 4: API & MODELL-EINSTELLUNGEN ---- */}
          {aiView === 'api' && <div className="ai-body">{renderApiConfig(true)}</div>}
        </Glass>
      )}

      {toast && (
        <Glass className="toast" key={toast.id} role="status">
          <span>{toast.text}</span>
          {toast.undo && (
            <Button
              size="sm"
              onClick={() => {
                toast.undo?.()
                window.clearTimeout(toastTimer.current)
                setToast(null)
              }}
            >
              Rückgängig
            </Button>
          )}
        </Glass>
      )}

      <div className="top-tools">
        <Button
          aria-label={`Profil: ${activeProfile.name}`}
          onClick={onOpenProfiles}
          icon={
            <span className="profile-btn-dot" style={{ background: activeProfile.color }}>
              {activeProfile.name.slice(0, 1).toUpperCase()}
            </span>
          }
        />
        <Button icon={<SearchIcon size={18} active={activeTab === 'Search'} color="currentColor" />} aria-label="Suche" onClick={() => { hapticTap(); setActiveTab('Search') }} />
        <Button icon={<CommandIcon />} aria-label="Befehle" onClick={() => { hapticTap(); setPaletteOpen(true) }} />
        <Button icon={<GearIcon />} aria-label="Einstellungen" onClick={() => { hapticTap(); setSettingsOpen(true) }} />
      </div>

      <MiniPlayer glassKey={glassKey} hidden={activeTab === 'Music'} onOpenMusic={() => setActiveTab('Music')} />

      {/* ---- Editor ---- */}
      <Modal
        open={editor !== null}
        onOpenChange={(o) => {
          if (!o) setEditor(null)
        }}
        title={editor?.kind === 'task' ? 'Aufgabe bearbeiten' : editor?.kind === 'note' ? 'Notiz bearbeiten' : `Position ${draft.title}`}
        footer={
          <>
            <Button onClick={() => setEditor(null)}>Abbrechen</Button>
            <Button variant="filled" onClick={saveEditor}>Speichern</Button>
          </>
        }
      >
        <form
          className="editor-form"
          onSubmit={(e) => {
            e.preventDefault()
            saveEditor()
          }}
        >
          {editor?.kind !== 'position' && (
            <Field label="Titel">
              <Input value={draft.title} onValueChange={(v) => setDraft((d) => ({ ...d, title: v }))} />
            </Field>
          )}
          {editor?.kind === 'task' && (
            <>
              <Field label="Priorität">
                <Segmented<Priority> value={draft.prio} onChange={(v) => setDraft((d) => ({ ...d, prio: v }))} options={PRIORITIES} />
              </Field>
              <Field label="Fällig am">
                <GlassDatePicker aria-label="Fällig am" value={draft.due} onValueChange={(v) => setDraft((d) => ({ ...d, due: v }))} />
              </Field>
            </>
          )}
          {editor?.kind === 'note' && (
            <Field label="Text">
              <textarea className="field" rows={7} value={draft.body} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} />
            </Field>
          )}
          {editor?.kind === 'position' && (
            <>
              <Field label="Stückzahl">
                <Input inputMode="decimal" value={draft.shares} onValueChange={(v) => setDraft((d) => ({ ...d, shares: v }))} />
              </Field>
              <Field label="Kaufkurs">
                <Input inputMode="decimal" value={draft.buy} onValueChange={(v) => setDraft((d) => ({ ...d, buy: v }))} />
              </Field>
            </>
          )}
          <button type="submit" hidden />
        </form>
      </Modal>

      {/* ---- Bestätigen ---- */}
      <Dialog
        open={confirm !== null}
        onOpenChange={(o) => {
          if (!o) setConfirm(null)
        }}
        title={confirm?.title}
        description={confirm?.description}
        actions={
          <>
            <Button onClick={() => setConfirm(null)}>Abbrechen</Button>
            <Button
              destructive
              onClick={() => {
                const run = confirm?.action
                setConfirm(null)
                run?.()
              }}
            >
              {confirm?.label ?? 'OK'}
            </Button>
          </>
        }
      />

      {/* ---- Befehlspalette ---- */}
      <Modal
        open={paletteOpen}
        onOpenChange={(o) => {
          setPaletteOpen(o)
          if (!o) {
            setPaletteQ('')
            setPaletteIdx(0)
          }
        }}
        title="Befehle"
        closeButton={false}
      >
        <div className="palette">
          <Input
            autoFocus
            type="search"
            size="lg"
            icon={<CommandIcon />}
            placeholder="Befehl, Aufgabe oder Frage…"
            aria-label="Befehl eingeben"
            value={paletteQ}
            onValueChange={(v) => {
              setPaletteQ(v)
              setPaletteIdx(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setPaletteIdx((i) => Math.min(paletteList.length - 1, i + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setPaletteIdx((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                runPalette(paletteList[paletteIdx])
              }
            }}
          />
          <ul className="palette-list" role="listbox">
            {paletteList.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === paletteIdx}
                  className={`palette-item${i === paletteIdx ? ' is-active' : ''}`}
                  onMouseEnter={() => setPaletteIdx(i)}
                  onClick={() => runPalette(c)}
                >
                  <span>{c.label}</span>
                  {c.hint && <kbd>{c.hint}</kbd>}
                </button>
              </li>
            ))}
            {paletteList.length === 0 && <li className="empty">Nichts gefunden.</li>}
          </ul>
        </div>
      </Modal>

      {/* ---- Einstellungen ---- */}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen} title="Einstellungen" closeButton>
        <div className="sheet-body">
          <Field label="Glas-Design">
            <Segmented<GlassTheme>
              value={glassTheme}
              onChange={(v) => setSettings((st) => ({ ...st, glassTheme: v }))}
              options={GLASS_THEME_OPTIONS}
            />
          </Field>
          <p className="hint nomargin">
            Wechselt sofort zwischen echtem Schwarz OLED Rauchglas und frischem Kristall-Glas (Smaragdgrün &amp; Ozeanblau) — inkl. Android-Widgets.
          </p>

          <Field label="Samsung One UI Widgets">
            <Segmented<AndroidWidgetStyle>
              value={androidWidgetStyle}
              onChange={(v) => setSettings((st) => ({ ...st, androidWidgetStyle: v }))}
              options={ANDROID_WIDGET_STYLE_OPTIONS}
            />
          </Field>
          <p className="hint nomargin">
            Schwebend lässt die große Hintergrund-Card weg, sodass auf deinem Startbildschirm nur Inhalt &amp; schwebende Glaskapseln zu sehen sind.
          </p>

          <span className="eyebrow group">Dashboard-Hintergrundbild</span>
          <div className="wallpaper-settings">
            {wallpaperUrl && (
              <div className="wallpaper-preview">
                <img
                  src={wallpaperUrl}
                  alt="Aktuelles Hintergrundbild"
                  style={{ filter: wallpaperBlur > 0 ? `blur(${Math.min(wallpaperBlur, 10)}px)` : undefined }}
                />
                <div className="wallpaper-preview-scrim" style={{ background: `rgba(0,0,0,${wallpaperDim / 100})` }} />
              </div>
            )}
            <div className="wallpaper-actions">
              <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  void onWallpaperSelected(file)
                }}
              />
              <Button size="sm" variant="filled" onClick={() => wallpaperInputRef.current?.click()}>
                {wallpaperUrl ? 'Bild ändern' : 'Bild auswählen'}
              </Button>
              {wallpaperUrl && (
                <Button size="sm" onClick={() => void removeWallpaper()}>
                  Entfernen
                </Button>
              )}
            </div>
            {wallpaperUrl && (
              <>
                <SliderField
                  label="Abdunklung"
                  value={String(wallpaperDim)}
                  onChange={(v) => setSettings((st) => ({ ...st, wallpaperDim: num(v) }))}
                  min={0}
                  max={85}
                  step={1}
                  suffix="%"
                />
                <SliderField
                  label="Weichzeichnung"
                  value={String(wallpaperBlur)}
                  onChange={(v) => setSettings((st) => ({ ...st, wallpaperBlur: num(v) }))}
                  min={0}
                  max={24}
                  step={1}
                  suffix="px"
                />
              </>
            )}
          </div>

          <span className="eyebrow group">Performance</span>
          <Field label="Effekte">
            <Segmented<FxMode> value={fx} onChange={(v) => setSettings((st) => ({ ...st, fx: v }))} options={FX_OPTIONS} />
          </Field>
          <p className="hint nomargin">
            Voll: animierter Hintergrund mit Maus-Effekt. Ruhig: langsamer Hintergrund ohne Maus-Effekt. Leicht: statischer
            Verlauf und einfaches Glas, am flüssigsten auf schwächeren Geräten.
          </p>

          <span className="eyebrow group">Liquid Glass Optik</span>
          <div className="lg-tuner-preview" aria-label="Live-Vorschau der Liquid-Glass-Brechung">
            <TunerBackdropCanvas theme={glassTheme} />
            <Glass className="lg-tuner-lens" style={glassVars}>
              <strong>Liquid Glass Live</strong>
              <span>Randbrechung &amp; RGB-Dispersion</span>
            </Glass>
          </div>
          <SliderField label="Licht (Light)" value={String(glass.light)} onChange={(v) => setGlass({ light: num(v) })} min={0} max={1.5} step={0.05} />
          <SliderField label="Brechung (Refraction)" value={String(glass.refraction)} onChange={(v) => setGlass({ refraction: num(v) })} min={0} max={3} step={0.05} />
          <SliderField label="Tiefe (Depth)" value={String(glass.depth)} onChange={(v) => setGlass({ depth: num(v) })} min={0} max={1} step={0.02} />
          <SliderField label="Dispersion (RGB-Rand)" value={String(glass.dispersion)} onChange={(v) => setGlass({ dispersion: num(v) })} min={0} max={3} step={0.05} />
          <SliderField label="Frost (Blur)" value={String(glass.frost)} onChange={(v) => setGlass({ frost: num(v) })} min={0} max={24} step={1} suffix="px" />
          <SliderField label="Streuung (Splay)" value={String(glass.splay)} onChange={(v) => setGlass({ splay: num(v) })} min={0.2} max={2} step={0.05} />
          <div>
            <Button size="sm" onClick={() => setSettings((st) => ({ ...st, glass: undefined }))}>Glas zurücksetzen</Button>
          </div>

          <span className="eyebrow group">Akzentfarbe</span>
          <div className="accent-row">
            {ACCENT_PRESETS.map((hex) => (
              <Button
                key={hex}
                size="sm"
                tint={hex}
                variant={themeTokens.accent === hex ? 'filled' : 'glass'}
                aria-label={`Akzent ${hex}`}
                onClick={() => setThemeTokens((t) => ({ ...t, accent: hex }))}
              >
                ●
              </Button>
            ))}
          </div>

          <span className="eyebrow group">Allgemein</span>
          <Field label="Anzeige-Währung">
            <Segmented<Currency>
              value={settings.currency}
              onChange={(c) => setSettings((st) => ({ ...st, currency: c }))}
              options={[
                { value: 'EUR', label: 'Euro €' },
                { value: 'USD', label: 'Dollar $' },
              ]}
            />
          </Field>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>KI-Tools</strong>
              <span>Erlaubt dem Agenten, Aufgaben, Widgets und Highlights auszuführen</span>
            </div>
            <Toggle checked={toolsEnabled} label="KI-Tools aktivieren" onChange={(v) => setSettings((st) => ({ ...st, aiToolsEnabled: v }))} />
          </div>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>Haptisches Feedback</strong>
              <span>Leichte Vibration beim Tippen, Abhaken & Quiz</span>
            </div>
            <Toggle
              checked={settings.haptics !== false}
              label="Haptisches Feedback aktivieren"
              onChange={(v) => setSettings((st) => ({ ...st, haptics: v }))}
            />
          </div>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>Sprachausgabe (Vorlesen)</strong>
              <span>Liest Antworten des Sprachassistenten laut vor</span>
            </div>
            <Toggle
              checked={settings.voiceReply !== false}
              label="Sprachausgabe aktivieren"
              onChange={(v) => {
                setSettings((st) => ({ ...st, voiceReply: v }))
                if (!v) stopSpeaking()
              }}
            />
          </div>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>„Hey Optimus“ Zuhör-Modus</strong>
              <span>Hört auf „Hey Optimus“ und öffnet Optimus direkt</span>
            </div>
            <Toggle
              checked={Boolean(settings.wakeWord)}
              label="Hey Optimus aktivieren"
              onChange={(v) => {
                setSettings((st) => ({ ...st, wakeWord: v, wakeWordBackground: v ? st.wakeWordBackground : false }))
                notify(v ? '„Hey Optimus“ aktiviert' : '„Hey Optimus“ deaktiviert')
              }}
            />
          </div>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>Auch im Hintergrund (Startbildschirm)</strong>
              <span>Android: leise Benachrichtigung hält „Hey Optimus“ überall bereit</span>
            </div>
            <Toggle
              checked={Boolean(settings.wakeWord && settings.wakeWordBackground)}
              label="Hey Optimus im Hintergrund aktivieren"
              onChange={(v) => {
                setSettings((st) => ({ ...st, wakeWord: v ? true : st.wakeWord, wakeWordBackground: v }))
                notify(
                  v
                    ? 'Hintergrund-Zuhören aktiv — sag überall „Hey Optimus“'
                    : 'Hintergrund-Zuhören gestoppt',
                )
              }}
            />
          </div>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>Home-Widgets</strong>
              <span>Widgets auf dem Startbildschirm ein-/ausblenden &amp; sortieren</span>
            </div>
            <Button size="sm" onClick={() => setWidgetManagerOpen(true)}>Anpassen</Button>
          </div>

          <span className="eyebrow group">Benachrichtigungen (Handy)</span>
          <div className="studio-item">
            <div className="studio-item-meta">
              <strong>Benachrichtigungen</strong>
              <span>Erinnerungen direkt auf deinem Handy</span>
            </div>
            <Toggle
              checked={notifSettings.enabled}
              label="Benachrichtigungen aktivieren"
              onChange={async (v) => {
                if (v) {
                  const res = await requestNotificationPermission()
                  if (res === 'denied') {
                    notify('Bitte Benachrichtigungen in den Handy-Einstellungen erlauben.')
                  } else if (res === 'granted') {
                    notify('Benachrichtigungen aktiviert')
                  }
                }
                setSettings((st) => ({ ...st, notifications: { ...notifSettings, enabled: v } }))
              }}
            />
          </div>
          {notifSettings.enabled && (
            <>
              <div className="studio-item">
                <div className="studio-item-meta">
                  <strong>Kalender-Termine</strong>
                  <span>{notifSettings.leadMinutes} Min. vor Beginn erinnern</span>
                </div>
                <Toggle
                  checked={notifSettings.calendar}
                  label="Kalender-Benachrichtigungen"
                  onChange={(v) => setSettings((st) => ({ ...st, notifications: { ...notifSettings, calendar: v } }))}
                />
              </div>
              <div className="studio-item">
                <div className="studio-item-meta">
                  <strong>Prüfungen &amp; Hausaufgaben</strong>
                  <span>Am Vorabend &amp; morgens erinnern</span>
                </div>
                <Toggle
                  checked={notifSettings.exams && notifSettings.homework}
                  label="Schul-Benachrichtigungen"
                  onChange={(v) => setSettings((st) => ({ ...st, notifications: { ...notifSettings, exams: v, homework: v } }))}
                />
              </div>
              <div className="studio-item">
                <div className="studio-item-meta">
                  <strong>Fokus-Timer</strong>
                  <span>Meldung, wenn Fokus oder Pause endet</span>
                </div>
                <Toggle
                  checked={notifSettings.focus}
                  label="Fokus-Benachrichtigungen"
                  onChange={(v) => setSettings((st) => ({ ...st, notifications: { ...notifSettings, focus: v } }))}
                />
              </div>
              <Field label="Vorlaufzeit (Kalender)">
                <Segmented<string>
                  value={String(notifSettings.leadMinutes)}
                  onChange={(val) => setSettings((st) => ({ ...st, notifications: { ...notifSettings, leadMinutes: Number(val) } }))}
                  options={[
                    { value: '5', label: '5 Min.' },
                    { value: '15', label: '15 Min.' },
                    { value: '30', label: '30 Min.' },
                  ]}
                />
              </Field>
              <div>
                <Button
                  size="sm"
                  onClick={async () => {
                    const perm = await requestNotificationPermission()
                    if (perm === 'denied') {
                      notify('Berechtigung verweigert — bitte in Android-Einstellungen erlauben.')
                      return
                    }
                    const ok = await sendInstantNotification('Optimus Erinnerung', 'Benachrichtigungen funktionieren auf deinem Handy!')
                    notify(ok ? 'Test-Benachrichtigung gesendet!' : 'Benachrichtigung konnte nicht gesendet werden.')
                  }}
                >
                  Test-Benachrichtigung senden
                </Button>
              </div>
            </>
          )}

          <p className="hint nomargin">
            <strong>Datenschutz:</strong> Alle deine Aufgaben, Notizen, Prüfungen, Depotdaten, Einstellungen und MP3-Dateien bleiben zu 100 % lokal auf deinem eigenen Gerät — kein anderer Nutzer kann deine Daten sehen.
          </p>
          <p className="hint nomargin desktop-only-hint">Kürzel: Strg/⌘ K Befehle · Strg/⌘ J Optimus · / Suche</p>
        </div>
      </Sheet>

      <QuickCaptureModal
        open={quickCapture.open}
        onOpenChange={(o) => setQuickCapture((s) => ({ ...s, open: o }))}
        initialKind={quickCapture.kind}
        subjects={SUBJECTS}
        onAddTask={addTask}
        onAddHomework={addHomework}
        onAddEvent={addCalendarEvent}
        onAddNote={addQuickNote}
      />

      <WidgetManagerModal
        open={widgetManagerOpen}
        onOpenChange={setWidgetManagerOpen}
        activeWidgets={activeHomeWidgets}
        onChange={(next) => setSettings((st) => ({ ...st, homeWidgets: next }))}
      />

      <FocusLockScreen
        open={focusLocked}
        goals={focusGoals}
        onUnlock={() => setFocusLocked(false)}
      />

      <Sheet open={briefingOpen} onOpenChange={setBriefingOpen} title="Dein Tages-Briefing" closeButton>
        <div className="sheet-body">
          <div className="briefing-hero">
            <span className="pill-badge">{today}</span>
            <p className="hint nomargin">
              {open === 0 && openHw === 0
                ? 'Alles Wichtige erledigt — perfekter Tag für Fokus oder neue Ziele.'
                : `${open} offene ${open === 1 ? 'Aufgabe' : 'Aufgaben'} · ${openHw} Hausaufgaben${overdue > 0 ? ` · ${overdue} überfällig` : ''}.`}
            </p>
          </div>
          <div className="briefing-grid">
            <div className="briefing-tile">
              <span>Nächste Stunde</span>
              <strong>{liveLessonInfo?.current ? liveLessonInfo.current.subject : liveLessonInfo?.next ? liveLessonInfo.next.subject : 'Frei'}</strong>
              <small>
                {liveLessonInfo?.current
                  ? `Läuft bis ${liveLessonInfo.current.endTime}${liveLessonInfo.current.room ? ` · ${liveLessonInfo.current.room}` : ''}`
                  : liveLessonInfo?.next
                    ? `Ab ${liveLessonInfo.next.startTime}${liveLessonInfo.next.room ? ` · ${liveLessonInfo.next.room}` : ''}`
                    : 'Kein Unterricht mehr heute'}
              </small>
            </div>
            <div className="briefing-tile">
              <span>Nächste Prüfung</span>
              <strong>{nextExam ? nextExam.title : 'Keine geplant'}</strong>
              <small>
                {nextExam
                  ? `${nextExam.subject} · ${(() => {
                      const d = daysUntilYmd(nextExam.date)
                      return d === null ? nextExam.date : d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d < 0 ? 'Vorbei' : `in ${d} T.`
                    })()} (${nextExam.progress ?? 0}%)`
                  : 'Alles ruhig'}
              </small>
            </div>
            <div className="briefing-tile">
              <span>Fokus heute</span>
              <strong>{todayFocusMin} / {focusDailyGoal} Min.</strong>
              <small>{focusSessions} abgeschlossene Sessions · {dueCardsCount} Karten fällig</small>
            </div>
            <div className="briefing-tile">
              <span>Habits &amp; Wasser</span>
              <strong>{habits.length ? `${habitsDoneToday}/${habits.length} Habits` : '0 Habits'}</strong>
              <small>{todayWaterMl} / {waterLog.goalMl || 2000} ml Wasser · Budget {money(budgetStats.left)}</small>
            </div>
          </div>
          <div className="briefing-actions">
            <Button
              variant="filled"
              icon={<SparkIcon size={14} />}
              onClick={() => {
                setBriefingOpen(false)
                sendAi(
                  `Erstelle mir einen klaren Tagesplan für heute: ${open} offene Aufgaben, ${openHw} offene Hausaufgaben${nextExam ? `, nächste Prüfung ${nextExam.title} am ${nextExam.date}` : ''}, bisher ${todayFocusMin} Min. Fokus.`,
                )
              }}
            >
              Optimus Tagesplan
            </Button>
            <Button
              onClick={() => {
                setBriefingOpen(false)
                setToolView('focus')
                setActiveTab('Tools')
              }}
            >
              Fokus starten
            </Button>
          </div>
        </div>
      </Sheet>

      <AndroidWidgetSync
        optimusSub={`${open} offene Aufgaben · ${openHw} HA`}
        calHeader={`Kalender · ${today.split(',')[0] || today}`}
        calLines={widgetCalLines}
        marketValue={positions.length ? money(totals.value) : '–'}
        marketChange={positions.length ? `Heute ${totals.day >= 0 ? '+' : ''}${totals.dayPct.toFixed(2).replace('.', ',')} %` : 'Märkte öffnen'}
        marketUp={totals.day >= 0}
        marketTickers={widgetMarketTickersText}
        glassTheme={glassTheme}
        widgetFloating={androidWidgetStyle !== 'card'}
      />

      <div className="tabbar-dock">
        <TabBar
          items={items}
          defaultValue="Home"
          value={activeTab}
          onValueChange={(val) => {
            hapticTap()
            setActiveTab(val as TabValue)
          }}
        />
      </div>
    </div>
  )
}

function App() {
  const { activeId, locked } = useProfileState()
  const [profileOpen, setProfileOpen] = useState(false)
  const notifyRef = useRef<(msg: string) => void>(() => {})

  // Synchron setzen, damit Child-Effects (z. B. MusicTab) sofort die richtige Profil-DB lesen
  setActiveMusicProfile(activeId)
  setActiveWallpaperProfile(activeId)

  const stopAudioForSwitch = useCallback(() => {
    audioStore.stop()
    audioStore.stopTrack()
  }, [])

  const bindNotify = useCallback((fn: (msg: string) => void) => {
    notifyRef.current = fn
  }, [])

  if (locked) {
    return <PinLockScreen />
  }

  return (
    <>
      <WorkspaceApp
        key={activeId}
        onOpenProfiles={() => setProfileOpen(true)}
        onNotifyBridge={bindNotify}
      />
      <ProfileModal
        open={profileOpen}
        onOpenChange={setProfileOpen}
        onNotify={(msg) => notifyRef.current(msg)}
        onBeforeSwitch={stopAudioForSwitch}
      />
    </>
  )
}

export default App