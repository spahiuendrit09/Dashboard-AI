import type { Card, Habit, Note, PlaylistItem, Provider, Settings, Task } from '../types'

export const ACCENT_PRESETS = [
  { label: 'Indigo', value: '#7c83ff', soft: 'rgba(124, 131, 255, 0.14)', text: '#a5aaff' },
  { label: 'Himmel', value: '#38bdf8', soft: 'rgba(56, 189, 248, 0.14)', text: '#7dd3fc' },
  { label: 'Smaragd', value: '#34d399', soft: 'rgba(52, 211, 153, 0.14)', text: '#6ee7b7' },
  { label: 'Amber', value: '#fbbf24', soft: 'rgba(251, 191, 36, 0.14)', text: '#fcd34d' },
  { label: 'Koralle', value: '#fb7185', soft: 'rgba(251, 113, 133, 0.14)', text: '#fda4af' },
]

export const HTL_SUBJECTS = [
  'Mathematik',
  'Informatik',
  'Netzwerktechnik',
  'Elektrotechnik',
  'Deutsch',
  'Englisch',
  'Wirtschaft',
  'Physik',
  'Werkstätte',
]

export const PROVIDERS: Record<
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
    presets: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyUrl: 'console.groq.com/keys',
  },
  openrouter: {
    label: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    presets: ['meta-llama/llama-3.3-70b-instruct:free', 'openai/gpt-4o-mini'],
    keyUrl: 'openrouter.ai/keys',
  },
  custom: {
    label: 'Lokal / Custom',
    url: 'http://localhost:11434/v1/chat/completions',
    model: 'qwen2.5-coder:7b',
    presets: ['qwen2.5-coder:7b', 'llama3.2', 'deepseek-r1:8b'],
    keyUrl: 'Ollama, LM Studio oder eigener Proxy',
  },
}

export const PROVIDER_LIST = Object.keys(PROVIDERS) as Provider[]

export const DEFAULT_SETTINGS: Settings = {
  currency: 'EUR',
  apiKey: '',
  lastRefresh: 0,
  customUrl: PROVIDERS.custom.url,
  aiToolsEnabled: true,
  fx: 'lite',
  accent: '#8b7bff',
}

export const SEED_TASKS: Task[] = [
  { id: 's1', title: 'Nächste Prüfung eintragen', done: false, priority: 'high', createdAt: Date.now() },
  { id: 's2', title: 'Erste Fokus-Einheit (25 Min.) starten', done: false, priority: 'mid', createdAt: Date.now() },
]

export const SEED_HABITS: Habit[] = [
  { id: 'h1', title: '20 Min konzentriert lernen', streak: 0, createdAt: Date.now() },
  { id: 'h2', title: 'Karteikarten wiederholen', streak: 0, createdAt: Date.now() },
  { id: 'h3', title: 'Abgaben & Tests checken', streak: 0, createdAt: Date.now() },
]

export const SEED_NOTES: Note[] = [
  {
    id: 'n1',
    title: 'Schnellstart: Dashboard AI',
    body: 'Lege unter Schule deine HTL-Prüfungen, Lern-Notizen und Karteikarten an. Im Fokus-Tab läuft der Timer flüssig im Hintergrund, und unter Musik kannst du Offline-Fokus-Sounds oder eigene Playlists starten.',
    pinned: true,
    subject: 'Informatik',
    tags: ['start', 'tipp'],
    createdAt: Date.now(),
  },
]

export const SEED_CARDS: Card[] = []

export const SEED_PLAYLISTS: PlaylistItem[] = [
  {
    id: 'pl-lofi',
    title: 'Lofi Girl – Study Beats',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    platform: 'youtube',
    createdAt: Date.now(),
  },
  {
    id: 'pl-spotify',
    title: 'Spotify – Deep Focus',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
    platform: 'spotify',
    createdAt: Date.now(),
  },
]

export const LEXICON: { term: string; def: string }[] = [
  { term: 'Aktie', def: 'Ein Anteil an einem Unternehmen. Du bist Miteigentümer, kannst Dividenden bekommen und dein Einsatz kann auch teilweise oder ganz verloren gehen.' },
  { term: 'ETF', def: 'Ein börsengehandelter Fonds, der meist einen Index nachbildet (z. B. MSCI World). Mit einem Kauf streust du auf hunderte bis tausende Aktien.' },
  { term: 'Index', def: 'Ein Korb ausgewählter Aktien, der den Markt misst, z. B. S&P 500, DAX oder ATX.' },
  { term: 'Dividende', def: 'Teil des Gewinns, den ein Unternehmen an Aktionäre ausschüttet. Nicht garantiert.' },
  { term: 'Rendite', def: 'Gewinn oder Verlust im Verhältnis zum Einsatz, meist in Prozent pro Jahr.' },
  { term: 'KGV', def: 'Aktienkurs geteilt durch Gewinn je Aktie. Zeigt, wie viele Jahresgewinne du zahlst.' },
  { term: 'Volatilität', def: 'Stärke der Kursschwankungen. Höhere Volatilität bedeutet größeres Risiko.' },
  { term: 'Diversifikation', def: 'Streuung auf mehrere Anlagen, Branchen und Länder zur Risikominderung.' },
  { term: 'Stop-Loss', def: 'Automatische Verkaufsorder ab einer gesetzten Verlustgrenze.' },
  { term: 'Zinseszins', def: 'Erträge, die selbst wieder Erträge erwirtschaften.' },
  { term: 'Sparplan', def: 'Regelmäßige, gleich hohe Einzahlungen mit Cost-Average-Effekt.' },
  { term: 'Rebalancing', def: 'Regelmäßiges Zurückführen des Depots auf die Zielgewichtung.' },
  { term: 'KESt (Österreich)', def: 'Kapitalertragsteuer auf Wertpapiergewinne (27,5 %).' },
]
