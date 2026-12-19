import type { Provider, Settings } from '../types'
import { PROVIDERS } from './seed'

export function normalizeChatUrl(raw: string, provider: Provider): string {
  const url = (raw || PROVIDERS[provider].url).trim().replace(/\/+$/, '')
  if (provider === 'anthropic') {
    if (url.endsWith('/messages')) return url
    if (url.endsWith('/v1')) return `${url}/messages`
    return `${url}/v1/messages`
  }
  if (url.endsWith('/chat/completions')) return url
  if (url.endsWith('/v1')) return `${url}/chat/completions`
  return url
}

export function resolveAiConfig(settings: Settings) {
  const provider: Provider = settings.provider || 'gemini'
  const env: Record<string, string | undefined> = (import.meta as any).env ?? {}
  const envKeyMap: Record<Provider, string> = {
    gemini: env.VITE_GEMINI_API_KEY ?? '',
    openai: env.VITE_OPENAI_API_KEY ?? '',
    anthropic: env.VITE_ANTHROPIC_API_KEY ?? '',
    groq: env.VITE_GROQ_API_KEY ?? '',
    openrouter: env.VITE_OPENROUTER_API_KEY ?? '',
    custom: env.VITE_CUSTOM_API_KEY ?? '',
  }
  const key = (settings.keys?.[provider] || envKeyMap[provider] || '').trim()
  const model = (settings.models?.[provider] || PROVIDERS[provider].model).trim()
  const url = normalizeChatUrl(
    settings.customUrls?.[provider] || (provider === 'custom' ? settings.customUrl || '' : PROVIDERS[provider].url),
    provider,
  )
  return { provider, key, model, url }
}

export async function callSimpleLLM(
  settings: Settings,
  systemPrompt: string,
  userPrompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const { provider, key, model, url } = resolveAiConfig(settings)
  if (!key && provider !== 'custom') {
    throw new Error(`Bitte hinterlege zuerst deinen ${PROVIDERS[provider].label}-API-Key in den Einstellungen.`)
  }

  if (provider === 'anthropic') {
    const r = await fetch(url, {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        max_tokens: 1600,
      }),
    })
    if (!r.ok) {
      const err = await r.json().catch(() => null)
      throw new Error(err?.error?.message ?? `Anthropic Fehler ${r.status}`)
    }
    const data = await r.json()
    const blocks = Array.isArray(data.content) ? data.content : []
    return blocks.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n').trim()
  }

  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (key) headers.Authorization = `Bearer ${key}`
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
    headers['X-Title'] = 'Dashboard AI'
  }

  const r = await fetch(url, {
    method: 'POST',
    signal,
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 1600,
    }),
  })
  if (!r.ok) {
    const err = await r.json().catch(() => null)
    const msg = Array.isArray(err) ? err[0]?.error?.message : err?.error?.message || err?.message
    throw new Error(msg ?? `HTTP Fehler ${r.status}`)
  }
  const data = await r.json()
  const text = data?.choices?.[0]?.message?.content
  if (!text) throw new Error('Leere Antwort vom Anbieter erhalten.')
  return String(text).trim()
}

export function extractJsonBlock<T>(text: string): T | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const raw = (fenced ? fenced[1] : text).trim()
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end === -1 || end <= start) return null
  try {
    return JSON.parse(raw.slice(start, end + 1)) as T
  } catch {
    return null
  }
}

export function parseGeneratedCards(text: string, defaultSubject: string) {
  const arr = extractJsonBlock<any[]>(text)
  if (!Array.isArray(arr)) return []
  return arr
    .filter((c) => c && typeof c.front === 'string' && typeof c.back === 'string')
    .map((c) => ({
      subject: String(c.subject || defaultSubject || 'Allgemein').trim(),
      front: c.front.trim(),
      back: c.back.trim(),
    }))
    .slice(0, 12)
}

export function parseGeneratedQuiz(text: string) {
  const arr = extractJsonBlock<any[]>(text)
  if (!Array.isArray(arr)) return []
  return arr
    .filter((q) => q && typeof q.q === 'string' && Array.isArray(q.options) && q.options.length >= 2)
    .map((q) => ({
      q: q.q.trim(),
      options: q.options.slice(0, 4).map((o: unknown) => String(o).trim()),
      answer: Math.max(0, Math.min(q.options.length - 1, Number(q.answer) || 0)),
    }))
    .slice(0, 8)
}
