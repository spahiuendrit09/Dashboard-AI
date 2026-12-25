import { type CSSProperties, type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'

export interface LiquidGlassSettings {
  /** Specular highlight & caustic rim light intensity (0 – 1.5) */
  light: number
  /** Optical displacement / warping strength at the glass bevel (0 – 3) */
  refraction: number
  /** Meniscus bevel thickness & inner 3D glass depth (0 – 1) */
  depth: number
  /** Chromatic aberration (RGB rainbow fringe split) at curved edges (0 – 3) */
  dispersion: number
  /** Backdrop frost blur amount in px (0 – 24) */
  frost: number
  /** Edge falloff: controls how far inward distortion spreads before calming at center (0.2 – 2) */
  splay: number
}

export const DEFAULT_LIQUID_GLASS: LiquidGlassSettings = {
  light: 0.94,
  refraction: 2.35,
  depth: 0.48,
  dispersion: 1.45,
  frost: 9,
  splay: 1.0,
}

/**
 * Generates an Apple Liquid Glass Snell-tangent convex meniscus displacement map
 * (R = X, G = Y, 128 = flat neutral).
 *
 * Uses the exact optical quartic meniscus surface curve `surface = (1 - (1 - t)^4)^0.25`
 * and Snell refraction `tan(incident - refracted) * (thickness + surface * bezel)` so the
 * strongest optical bending sits right along the rounded perimeter while the interior stays flat.
 */
export function buildDropletMeniscusMap(
  width: number,
  height: number,
  radius: number,
  depth: number,
  splay: number,
  ior = 1.5,
): { url: string; maximum: number } {
  const w = Math.max(16, Math.round(width))
  const h = Math.max(16, Math.round(height))
  const scale = Math.min(1.5, 360 / Math.max(w, h))
  const cw = Math.max(24, Math.round(w * scale))
  const ch = Math.max(24, Math.round(h * scale))

  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return { url: '', maximum: 14 }

  const hw = w * 0.5
  const hh = h * 0.5
  const r = Math.min(radius, hw, hh)
  const minSide = Math.min(w, h)
  const bezel = Math.max(6, Math.min(minSide * 0.42, (8 + depth * 22) * splay))
  const thickness = Math.max(8, Math.min(minSide * 0.3, 10 + depth * 26))

  const samples = new Float32Array(128)
  let maximum = 0.001
  for (let i = 0; i < samples.length; i++) {
    const t = Math.max(0.001, i / (samples.length - 1))
    const u = 1 - t
    const surface = Math.pow(Math.max(0.0001, 1 - u * u * u * u), 0.25)
    const incident = Math.atan((u * u * u) / Math.max(1e-4, surface * surface * surface))
    const refracted = Math.asin(Math.max(-1, Math.min(1, Math.sin(incident) / ior)))
    const val = Math.tan(incident - refracted) * (thickness + surface * bezel)
    samples[i] = val
    if (val > maximum) maximum = val
  }

  const img = ctx.createImageData(cw, ch)
  const data = img.data

  for (let y = 0; y < ch; y++) {
    const py = ((y + 0.5) * h) / ch - hh
    const ay = Math.abs(py) - (hh - r)
    const sy = py < 0 ? -1 : 1
    for (let x = 0; x < cw; x++) {
      const px = ((x + 0.5) * w) / cw - hw
      const ax = Math.abs(px) - (hw - r)
      const sx = px < 0 ? -1 : 1

      const ox = Math.max(ax, 0)
      const oy = Math.max(ay, 0)
      const outside = Math.hypot(ox, oy)
      const inside = Math.min(Math.max(ax, ay), 0)
      const sd = outside + inside - r
      const distIn = -sd

      const p = (y * cw + x) * 4
      if (distIn <= 0 || distIn >= bezel) {
        data[p] = 128
        data[p + 1] = 128
        data[p + 2] = 128
        data[p + 3] = 255
        continue
      }

      let nx = 0
      let ny = 0
      if (ox > 0 || oy > 0) {
        const len = Math.max(1e-5, Math.hypot(ox, oy))
        nx = (ox / len) * sx
        ny = (oy / len) * sy
      } else if (ax > ay) {
        nx = sx
      } else {
        ny = sy
      }

      const pos = (distIn / bezel) * (samples.length - 1)
      const lo = Math.floor(pos)
      const hi = Math.min(lo + 1, samples.length - 1)
      const shift = samples[lo] + (samples[hi] - samples[lo]) * (pos - lo)
      const norm = (shift / maximum) * 127

      data[p] = Math.max(0, Math.min(255, Math.round(128 + nx * norm)))
      data[p + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * norm)))
      data[p + 2] = 128
      data[p + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  return { url: canvas.toDataURL('image/png'), maximum: maximum * 1.35 }
}

export interface LiquidGlassBackgroundProps {
  /** Optical tuning settings (Light, Refraction, Depth, Dispersion, Frost, Splay) */
  settings?: Partial<LiquidGlassSettings>
  /** Corner radius in px */
  borderRadius?: number
  /** Optional className */
  className?: string
  /** Optional inline styles */
  style?: CSSProperties
  /** Foreground content placed above the refracting liquid glass surface */
  children?: ReactNode
}

/**
 * Reusable Apple Liquid Glass background panel with pixel-locked `userSpaceOnUse`
 * meniscus displacement + 3-pass RGB chromatic edge dispersion + specular rim.
 */
export function LiquidGlassBackground({
  settings,
  borderRadius = 26,
  className = '',
  style,
  children,
}: LiquidGlassBackgroundProps) {
  const rawId = useId()
  const filterId = `lg-bg-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const hostRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<{ w: number; h: number; url: string; max: number }>({ w: 0, h: 0, url: '', max: 14 })

  const cfg: LiquidGlassSettings = useMemo(
    () => ({
      light: settings?.light ?? DEFAULT_LIQUID_GLASS.light,
      refraction: settings?.refraction ?? DEFAULT_LIQUID_GLASS.refraction,
      depth: settings?.depth ?? DEFAULT_LIQUID_GLASS.depth,
      dispersion: settings?.dispersion ?? DEFAULT_LIQUID_GLASS.dispersion,
      frost: settings?.frost ?? DEFAULT_LIQUID_GLASS.frost,
      splay: settings?.splay ?? DEFAULT_LIQUID_GLASS.splay,
    }),
    [settings?.light, settings?.refraction, settings?.depth, settings?.dispersion, settings?.frost, settings?.splay],
  )

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const rebuild = () => {
      const w = Math.max(48, Math.round(el.offsetWidth || 260))
      const h = Math.max(40, Math.round(el.offsetHeight || 160))
      const built = buildDropletMeniscusMap(w, h, Math.min(borderRadius, h * 0.48), cfg.depth, cfg.splay, 1.5)
      if (built.url) setBox({ w, h, url: built.url, max: built.maximum })
    }
    rebuild()
    const ro = new ResizeObserver(rebuild)
    ro.observe(el)
    return () => ro.disconnect()
  }, [borderRadius, cfg.depth, cfg.splay])

  const baseScale = box.max * (0.42 + cfg.refraction * 0.56)
  const dispRatio = Math.min(0.32, cfg.dispersion * 0.085)
  const scaleR = baseScale * (1 + dispRatio)
  const scaleG = baseScale
  const scaleB = baseScale * Math.max(0.2, 1 - dispRatio)

  const cssVars = {
    '--lg-bg-radius': `${borderRadius}px`,
    '--lg-bg-frost': `${cfg.frost}px`,
    '--lg-bg-light': cfg.light,
    '--lg-bg-depth': cfg.depth,
    '--lg-bg-dispersion': Math.min(1, cfg.dispersion / 2.2),
    ...style,
  } as CSSProperties

  return (
    <div ref={hostRef} className={`lg-bg-surface ${className}`} style={cssVars}>
      {box.url && (
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none', overflow: 'hidden' }}
        >
          <defs>
            <filter
              id={filterId}
              x={0}
              y={0}
              width={box.w}
              height={box.h}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={box.url}
                x={0}
                y={0}
                width={box.w}
                height={box.h}
                preserveAspectRatio="none"
                result="field"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="field"
                scale={scaleR}
                xChannelSelector="R"
                yChannelSelector="G"
                result="r-ray"
              />
              <feColorMatrix
                in="r-ray"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="r"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="field"
                scale={scaleG}
                xChannelSelector="R"
                yChannelSelector="G"
                result="g-ray"
              />
              <feColorMatrix
                in="g-ray"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="g"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="field"
                scale={scaleB}
                xChannelSelector="R"
                yChannelSelector="G"
                result="b-ray"
              />
              <feColorMatrix
                in="b-ray"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="b"
              />
              <feComposite in="r" in2="g" operator="arithmetic" k2={1} k3={1} result="rg" />
              <feComposite in="rg" in2="b" operator="arithmetic" k2={1} k3={1} />
            </filter>
          </defs>
        </svg>
      )}
      <div
        className="lg-bg-lens"
        aria-hidden="true"
        style={{
          backdropFilter: box.url
            ? `blur(${(cfg.frost * 0.35).toFixed(1)}px) saturate(${(1.42 + cfg.light * 0.22).toFixed(2)}) brightness(${(1.02 + cfg.light * 0.06).toFixed(2)}) url(#${filterId})`
            : `blur(${Math.max(10, cfg.frost * 1.4)}px) saturate(1.5) brightness(1.06)`,
          WebkitBackdropFilter: box.url
            ? `blur(${(cfg.frost * 0.35).toFixed(1)}px) saturate(${(1.42 + cfg.light * 0.22).toFixed(2)}) brightness(${(1.02 + cfg.light * 0.06).toFixed(2)}) url(#${filterId})`
            : `blur(${Math.max(10, cfg.frost * 1.4)}px) saturate(1.5) brightness(1.06)`,
        }}
      />
      <div className="lg-bg-content">{children}</div>
    </div>
  )
}

/**
 * High-contrast Canvas backdrop used inside Settings so the preview capsule renders
 * live Chromium SVG edge refraction & RGB dispersion over vivid color bands and markers.
 */
export function TunerBackdropCanvas({ theme = 'oled' }: { theme?: 'oled' | 'crystal' }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const draw = () => {
      const w = Math.max(320, Math.round((canvas.parentElement?.clientWidth || 360) * 1.5))
      const h = Math.max(160, Math.round((canvas.parentElement?.clientHeight || 136) * 1.5))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.fillStyle = theme === 'crystal' ? '#071b2e' : '#06080d'
      ctx.fillRect(0, 0, w, h)

      const blobs: [number, number, number, string, string][] = [
        [w * 0.16, h * 0.56, w * 0.32, 'rgba(34, 211, 118, 0.96)', 'rgba(16, 185, 129, 0)'],
        [w * 0.44, h * 0.42, w * 0.26, 'rgba(236, 244, 255, 0.92)', 'rgba(236, 244, 255, 0)'],
        [w * 0.66, h * 0.52, w * 0.32, 'rgba(37, 117, 252, 0.96)', 'rgba(37, 117, 252, 0)'],
        [w * 0.86, h * 0.34, w * 0.26, 'rgba(244, 63, 94, 0.90)', 'rgba(244, 63, 94, 0)'],
        [w * 0.80, h * 0.82, w * 0.24, 'rgba(226, 232, 240, 0.86)', 'rgba(226, 232, 240, 0)'],
      ]
      for (const [cx, cy, rad, c0, c1] of blobs) {
        const g = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad)
        g.addColorStop(0, c0)
        g.addColorStop(1, c1)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }

      // Crisp stripes & typography behind the pill edge so refraction & RGB bending pop unmistakably
      ctx.save()
      ctx.translate(w * 0.5, h * 0.5)
      ctx.rotate(-0.14)
      const band = ctx.createLinearGradient(-w * 0.55, 0, w * 0.55, 0)
      band.addColorStop(0, 'rgba(16, 185, 129, 0.95)')
      band.addColorStop(0.35, 'rgba(255, 255, 255, 0.96)')
      band.addColorStop(0.7, 'rgba(37, 99, 235, 0.96)')
      band.addColorStop(1, 'rgba(244, 63, 94, 0.94)')
      ctx.fillStyle = band
      ctx.fillRect(-w * 0.6, -26, w * 1.2, 12)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
      ctx.fillRect(-w * 0.6, 16, w * 1.2, 6)
      ctx.restore()
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [theme])

  return (
    <canvas
      ref={ref}
      className="lg-tuner-backdrop"
      aria-hidden="true"
    />
  )
}
