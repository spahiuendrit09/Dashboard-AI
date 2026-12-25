export type TabValue = 'Home' | 'School' | 'Focus' | 'AI' | 'Music'
export type SchoolView = 'cards' | 'notes' | 'exams' | 'homework' | 'grades'
export type Priority = 'high' | 'mid' | 'low'
export type Currency = 'EUR' | 'USD'
export type JournalSide = 'buy' | 'sell' | 'idea'
export type Provider = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter' | 'custom'
export type SrsRating = 'again' | 'hard' | 'good' | 'easy'
export type FocusSoundId = 'rain' | 'lofi' | 'brown' | 'white'
export type MusicPlatform = 'spotify' | 'apple' | 'youtube' | 'ytmusic' | 'other'
export type DueTone = 'late' | 'today' | 'soon' | 'later'

export interface Task {
  id: string
  title: string
  done: boolean
  priority: Priority
  createdAt: number
  due?: string
}

export interface Homework {
  id: string
  subject: string
  title: string
  due?: string
  done: boolean
  createdAt: number
  kind?: 'abgabe' | 'uebung' | 'projekt'
}

export interface Exam {
  id: string
  subject: string
  title: string
  date: string
  topic?: string
  progress?: number
  createdAt: number
}

export interface Habit {
  id: string
  title: string
  streak: number
  lastDoneDate?: string
  createdAt: number
}

export interface Grade {
  id: string
  subject: string
  label: string
  value: number
  weight: number
  date: number
}

export interface Card {
  id: string
  subject: string
  front: string
  back: string
  box: number
  seen: number
  ease?: number
  interval?: number
  dueAt?: number
  lastRating?: SrsRating
}

export interface JournalEntry {
  id: string
  symbol: string
  side: JournalSide
  price?: number
  reason: string
  date: number
}

export interface Note {
  id: string
  title: string
  body: string
  pinned: boolean
  createdAt: number
  subject?: string
  tags?: string[]
}

export interface Position {
  id: string
  symbol: string
  shares: number
  buy: number
  price: number
  prev: number
}

export interface Watch {
  id: string
  symbol: string
  price: number
  prev: number
  target?: number
}

export interface PlaylistItem {
  id: string
  title: string
  url: string
  platform: MusicPlatform
  createdAt: number
}

export interface FocusGoal {
  id: string
  text: string
  done: boolean
  createdAt: number
}

export interface Settings {
  currency: Currency
  apiKey: string
  lastRefresh: number
  provider?: Provider
  keys?: Partial<Record<Provider, string>>
  models?: Partial<Record<Provider, string>>
  customUrl?: string
  customUrls?: Partial<Record<Provider, string>>
  aiToolsEnabled?: boolean
  fx?: 'full' | 'calm' | 'lite'
  glassTheme?: 'oled' | 'crystal'
  androidWidgetStyle?: 'floating' | 'card'
  wallpaperDim?: number
  wallpaperBlur?: number
  accent?: string
  haptics?: boolean
  voiceReply?: boolean
  wakeWord?: boolean
  wakeWordBackground?: boolean
  notifications?: NotificationSettings
  homeWidgets?: DashboardWidgetId[]
}

export interface NotificationSettings {
  enabled: boolean
  calendar: boolean
  exams: boolean
  homework: boolean
  tasks: boolean
  focus: boolean
  leadMinutes: number
}

export type DashboardWidgetId =
  | 'optimus_bar'
  | 'focus_mini'
  | 'next_lesson'
  | 'next_event'
  | 'calendar_mini'
  | 'market_mini'
  | 'quick_tasks'
  | 'grades_avg'
  | 'music_mini'
  | 'budget_mini'
  | 'water_mini'
  | 'habits_mini'
  | 'exams_mini'

export type BudgetCategory = 'essen' | 'schule' | 'freizeit' | 'technik' | 'sparen' | 'sonstiges'

export interface BudgetEntry {
  id: string
  type: 'in' | 'out'
  amount: number
  title: string
  category: BudgetCategory
  date: string
  createdAt: number
}

export interface WaterLog {
  date: string
  ml: number
  goalMl: number
}

export interface FocusLog {
  date: string
  minutes: number
}

export interface ChatMsg {
  id: string
  role: 'user' | 'assistant'
  content: string
  error?: boolean
  cards?: { subject: string; front: string; back: string }[]
  quiz?: { q: string; options: string[]; answer: number }[]
}

export interface DashboardBackup {
  version: string
  exportedAt: string
  tasks?: Task[]
  notes?: Note[]
  homework?: Homework[]
  exams?: Exam[]
  habits?: Habit[]
  grades?: Grade[]
  cards?: Card[]
  positions?: Position[]
  watch?: Watch[]
  journal?: JournalEntry[]
  playlists?: PlaylistItem[]
  focusGoals?: FocusGoal[]
  focusSessions?: number
  focusLog?: FocusLog
  focusSound?: boolean
  focusHistory?: Record<string, number>
  focusDailyGoal?: number
  calendarEvents?: CalendarEvent[]
  timetable?: TimetableLesson[]
  savingsGoal?: string
  settings?: Partial<Settings>
}

export type CalendarCategory = 'school' | 'private' | 'focus' | 'finance'

export interface CalendarEvent {
  id: string
  title: string
  date: string
  startTime?: string
  endTime?: string
  category: CalendarCategory
  notes?: string
  createdAt: number
}

export type WeekdayNum = 1 | 2 | 3 | 4 | 5

export interface TimetableLesson {
  id: string
  day: WeekdayNum
  subject: string
  startTime: string
  endTime: string
  room?: string
  teacher?: string
  color?: string
}
