import { useEffect, useRef } from 'react'
import { buildDropletMeniscusMap, DEFAULT_LIQUID_GLASS, type LiquidGlassSettings } from './LiquidGlassBackground'

const LENS_SELECTOR = [
  '.dw-card',
  '.bento-card:not(.is-plain)',
  '.stat-tile:not(.is-flat)',
  '.mini-player',
  '.gp-sheet',
  '.ai-panel',
  '.study-card',
  '.lg-tuner-lens',
].join(',')

const SVG_NS = 'http://www.w3.org/2000/svg'
const MAX_CACHED_FILTERS = 64

function detectChromiumBackdropSvg(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isChromium = /Chrome|Chromium|Edg|OPR|Android.*wv|CriOS/i.test(ua) && !/Firefox|FxiOS/i.test(ua)
  const isSafariOnly = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/i.test(ua)
  return isChromium && !isSafariOnly
}

function createSvgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v))
  }
  return el
}

function isNestedTile(el: HTMLElement): boolean {
  if (!el.classList.contains('stat-tile')) return false
  return Boolean(el.parentElement?.closest('.bento-card, .dw-card'))
}

interface LiquidGlassDefsProps {
  settings?: Partial<LiquidGlassSettings>
  enabled?: boolean
}

/**
 * Per-element Chromium SVG optical edge refraction engine.
 *
 * Uses the exact `glisse` selectionLens SVG architecture proven on Android WebView's TabBar:
 * - `filterUnits="userSpaceOnUse"` + `primitiveUnits="userSpaceOnUse"` locked 1:1 to each card's pixel box
 * - Snell-tangent meniscus displacement PNG (`<feImage preserveAspectRatio="none">`)
 * - 3-pass RGB `<feDisplacementMap>` + `<feColorMatrix>` + `<feComposite operator="arithmetic" k2="1" k3="1">`
 * - Stored in `--lg-card-lens` so `glisse`'s `80,000 px²` cap never strips large dashboard cards
 */
export function LiquidGlassDefs({ settings, enabled = true }: LiquidGlassDefsProps) {
  const defsRef = useRef<SVGDefsElement | null>(null)
  const cacheRef = useRef<Map<string, { id: string; el: SVGElement }>>(new Map())
  const seqRef = useRef(0)

  const refraction = settings?.refraction ?? DEFAULT_LIQUID_GLASS.refraction
  const depth = settings?.depth ?? DEFAULT_LIQUID_GLASS.depth
  const dispersion = settings?.dispersion ?? DEFAULT_LIQUID_GLASS.dispersion
  const splay = settings?.splay ?? DEFAULT_LIQUID_GLASS.splay

  useEffect(() => {
    const supported =
      enabled &&
      detectChromiumBackdropSvg() &&
      !window.matchMedia?.('(prefers-reduced-transparency: reduce)')?.matches
    document.documentElement.dataset.lgSvg = supported ? 'on' : 'off'

    const clearAll = () => {
      document.querySelectorAll<HTMLElement>(LENS_SELECTOR).forEach((el) => {
        el.style.removeProperty('--lg-card-lens')
      })
    }

    if (!supported || refraction <= 0.02) {
      clearAll()
      return
    }

    const defs = defsRef.current
    if (!defs) return

    const ensureFilter = (w: number, h: number, radius: number): string | null => {
      const qw = Math.max(36, Math.round(w / 2) * 2)
      const qh = Math.max(36, Math.round(h / 2) * 2)
      const qr = Math.max(0, Math.min(Math.round(radius / 2) * 2, Math.floor(Math.min(qw, qh) * 0.5)))
      const key = `${qw}x${qh}@${qr}:${refraction.toFixed(2)}:${depth.toFixed(2)}:${dispersion.toFixed(2)}:${splay.toFixed(2)}`

      const hit = cacheRef.current.get(key)
      if (hit) {
        // Refresh LRU order
        cacheRef.current.delete(key)
        cacheRef.current.set(key, hit)
        return hit.id
      }

      const built = buildDropletMeniscusMap(qw, qh, qr, depth, splay, 1.5)
      if (!built.url) return null

      const id = `lg-edge-${++seqRef.current}`
      const baseScale = built.maximum * (0.42 + refraction * 0.56)
      const dispRatio = Math.min(0.32, dispersion * 0.085)

      const filter = createSvgEl('filter', {
        id,
        x: 0,
        y: 0,
        width: qw,
        height: qh,
        filterUnits: 'userSpaceOnUse',
        primitiveUnits: 'userSpaceOnUse',
        'color-interpolation-filters': 'sRGB',
      })

      filter.append(
        createSvgEl('feImage', {
          href: built.url,
          x: 0,
          y: 0,
          width: qw,
          height: qh,
          preserveAspectRatio: 'none',
          result: 'field',
        }),
      )

      const channels: [string, number, string][] = [
        ['r', 1 + dispRatio, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
        ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
        ['b', Math.max(0.2, 1 - dispRatio), '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
      ]

      for (const [name, factor, matrix] of channels) {
        filter.append(
          createSvgEl('feDisplacementMap', {
            in: 'SourceGraphic',
            in2: 'field',
            scale: (baseScale * factor).toFixed(2),
            xChannelSelector: 'R',
            yChannelSelector: 'G',
            result: `${name}-ray`,
          }),
          createSvgEl('feColorMatrix', {
            in: `${name}-ray`,
            type: 'matrix',
            values: matrix,
            result: name,
          }),
        )
      }

      filter.append(
        createSvgEl('feComposite', {
          in: 'r',
          in2: 'g',
          operator: 'arithmetic',
          k2: 1,
          k3: 1,
          result: 'rg',
        }),
        createSvgEl('feComposite', {
          in: 'rg',
          in2: 'b',
          operator: 'arithmetic',
          k2: 1,
          k3: 1,
        }),
      )

      defs.append(filter)
      cacheRef.current.set(key, { id, el: filter })

      while (cacheRef.current.size > MAX_CACHED_FILTERS) {
        const oldestKey = cacheRef.current.keys().next().value
        if (!oldestKey) break
        const oldest = cacheRef.current.get(oldestKey)
        oldest?.el.remove()
        cacheRef.current.delete(oldestKey)
      }

      return id
    }

    const applyElement = (el: HTMLElement) => {
      if (!el.isConnected || isNestedTile(el)) {
        el.style.removeProperty('--lg-card-lens')
        return
      }
      const w = el.offsetWidth
      const h = el.offsetHeight
      if (w < 24 || h < 24) return
      const cs = getComputedStyle(el)
      const rawRadius = cs.borderTopLeftRadius || '28px'
      const radius = rawRadius.endsWith('%')
        ? (Math.min(w, h) * (parseFloat(rawRadius) || 0)) / 100
        : parseFloat(rawRadius) || 28
      const id = ensureFilter(w, h, Math.min(radius, w * 0.5, h * 0.5))
      if (!id) return
      const nextVal = `url("#${id}")`
      if (el.style.getPropertyValue('--lg-card-lens') !== nextVal) {
        el.style.setProperty('--lg-card-lens', nextVal)
      }
    }

    const observed = new Set<HTMLElement>()
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target instanceof HTMLElement) {
          applyElement(entry.target)
        }
      }
    })

    const scan = () => {
      for (const el of observed) {
        if (!el.isConnected) {
          ro.unobserve(el)
          observed.delete(el)
        }
      }
      document.querySelectorAll<HTMLElement>(LENS_SELECTOR).forEach((el) => {
        if (isNestedTile(el)) {
          el.style.removeProperty('--lg-card-lens')
          return
        }
        if (!observed.has(el)) {
          observed.add(el)
          ro.observe(el)
        }
        applyElement(el)
      })
    }

    let raf = 0
    const scheduleScan = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        scan()
      })
    }

    const mo = new MutationObserver(scheduleScan)
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    })

    const timer = window.setTimeout(scan, 16)

    return () => {
      window.clearTimeout(timer)
      if (raf) window.cancelAnimationFrame(raf)
      mo.disconnect()
      ro.disconnect()
      observed.clear()
    }
  }, [enabled, refraction, depth, dispersion, splay])

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <defs ref={defsRef} />
    </svg>
  )
}
