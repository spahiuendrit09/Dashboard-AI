import { useEffect, useState } from 'react'

/**
 * Generates a physically based rounded-rectangle meniscus displacement map
 * using Snell's Law (n1 = 1.0 air, n2 = 1.52 crown glass) and a convex
 * squircle bevel height profile f(t) = (1 - (1 - t)^4)^(1/4).
 *
 * Encodes X displacement into Red (128 = neutral) and Y displacement into
 * Green (128 = neutral). The flat center stays exactly neutral (128, 128)
 * so text and interior imagery remain razor sharp while background edges
 * physically bend and refract around the rounded glass rim.
 */
function buildMeniscusMap(
  width: number,
  height: number,
  radius: number,
  bevel: number,
  ior = 1.52,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const img = ctx.createImageData(width, height)
  const data = img.data

  const hw = width * 0.5
  const hh = height * 0.5
  const r = Math.min(radius, hw, hh)
  const maxSlope = bevel > 0 ? 1 : 0
  const invIor = 1 / ior

  // Precompute max refraction magnitude to normalize into [-1, 1] -> [0, 255]
  const refractMag = (t: number) => {
    // t = 0 at outer edge (steepest slope), t = 1 at flat interior (slope = 0)
    const clamped = Math.max(0, Math.min(1, t))
    const u = 1 - clamped
    // Convex squircle height derivative approximation for smooth curved lip
    const h = Math.pow(Math.max(0, 1 - u * u * u * u), 0.25)
    const eps = 0.015
    const u2 = Math.max(0, Math.min(1, u - eps))
    const h2 = Math.pow(Math.max(0, 1 - u2 * u2 * u2 * u2), 0.25)
    const slope = (h - h2) / eps
    const incident = Math.atan(slope * 0.85)
    const refracted = Math.asin(Math.max(-1, Math.min(1, Math.sin(incident) * invIor)))
    // Net angular shift directed inward perpendicular to the rim
    return Math.sin(incident - refracted) * maxSlope * (1 - clamped * clamped)
  }

  let peak = 0.001
  const samples = new Float32Array(width * height * 2)

  for (let y = 0; y < height; y++) {
    const py = y + 0.5 - hh
    const ay = Math.abs(py) - (hh - r)
    const sy = py < 0 ? -1 : 1
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hw
      const ax = Math.abs(px) - (hw - r)
      const sx = px < 0 ? -1 : 1

      // Signed distance to rounded rectangle (negative inside)
      const ox = Math.max(ax, 0)
      const oy = Math.max(ay, 0)
      const outside = Math.hypot(ox, oy)
      const inside = Math.min(Math.max(ax, ay), 0)
      const sd = outside + inside - r
      const distIn = -sd // positive inside

      if (distIn <= 0 || distIn >= bevel) continue

      // Outward normal of rounded rect SDF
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

      const mag = refractMag(distIn / bevel)
      const idx = (y * width + x) * 2
      // Push pixels outward along normal so background bends around lens edge
      const dx = nx * mag
      const dy = ny * mag
      samples[idx] = dx
      samples[idx + 1] = dy
      const am = Math.max(Math.abs(dx), Math.abs(dy))
      if (am > peak) peak = am
    }
  }

  const norm = 126 / peak
  for (let i = 0; i < width * height; i++) {
    const dx = samples[i * 2]
    const dy = samples[i * 2 + 1]
    const p = i * 4
    data[p] = Math.max(0, Math.min(255, Math.round(128 + dx * norm)))
    data[p + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * norm)))
    data[p + 2] = 128
    data[p + 3] = 255
  }

  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

interface FilterSpec {
  id: string
  map: string
  scaleR: number
  scaleG: number
  scaleB: number
  blur: number
  saturate: number
  brightness: number
}

function detectChromiumBackdropSvg(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isChromium = /Chrome|Chromium|Edg|OPR|Android.*wv|CriOS/i.test(ua) && !/Firefox|FxiOS/i.test(ua)
  const isSafariOnly = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/i.test(ua)
  return isChromium && !isSafariOnly
}

/**
 * Reusable mount-once SVG optical refraction filters for real Apple-style
 * Liquid Glass (Snell's Law edge lensing + 3-pass RGB chromatic aberration).
 */
export function LiquidGlassDefs() {
  const [specs, setSpecs] = useState<FilterSpec[] | null>(null)

  useEffect(() => {
    const supported = detectChromiumBackdropSvg()
    document.documentElement.dataset.lgSvg = supported ? 'on' : 'off'
    if (!supported) return

    const sheetMap = buildMeniscusMap(224, 224, 30, 32, 1.46)
    const barMap = buildMeniscusMap(280, 92, 44, 20, 1.44)
    const pillMap = buildMeniscusMap(180, 62, 28, 14, 1.42)
    if (!sheetMap || !barMap || !pillMap) return

    setSpecs([
      {
        id: 'lg-lens-sheet',
        map: sheetMap,
        scaleR: 10,
        scaleG: 11.5,
        scaleB: 13,
        blur: 1.05,
        saturate: 1.24,
        brightness: 1.04,
      },
      {
        id: 'lg-lens-bar',
        map: barMap,
        scaleR: 7,
        scaleG: 8.2,
        scaleB: 9.4,
        blur: 0.9,
        saturate: 1.2,
        brightness: 1.03,
      },
      {
        id: 'lg-lens-pill',
        map: pillMap,
        scaleR: 5,
        scaleG: 5.8,
        scaleB: 6.6,
        blur: 0.65,
        saturate: 1.16,
        brightness: 1.02,
      },
    ])
  }, [])

  if (!specs) return null

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <defs>
        {specs.map((f) => (
          <filter
            key={f.id}
            id={f.id}
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={f.map}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="dispMap"
            />

            {/* 3-pass RGB chromatic dispersion via Snell-bent meniscus map */}
            <feDisplacementMap
              in="SourceGraphic"
              in2="dispMap"
              scale={f.scaleR}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispR"
            />
            <feColorMatrix
              in="dispR"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="onlyR"
            />

            <feDisplacementMap
              in="SourceGraphic"
              in2="dispMap"
              scale={f.scaleG}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispG"
            />
            <feColorMatrix
              in="dispG"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="onlyG"
            />

            <feDisplacementMap
              in="SourceGraphic"
              in2="dispMap"
              scale={f.scaleB}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispB"
            />
            <feColorMatrix
              in="dispB"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="onlyB"
            />

            <feBlend in="onlyR" in2="onlyG" mode="screen" result="rg" />
            <feBlend in="rg" in2="onlyB" mode="screen" result="chromatic" />

            <feGaussianBlur in="chromatic" stdDeviation={f.blur} result="soft" />
            <feColorMatrix in="soft" type="saturate" values={String(f.saturate)} result="sat" />
            <feComponentTransfer in="sat">
              <feFuncR type="linear" slope={f.brightness} />
              <feFuncG type="linear" slope={f.brightness} />
              <feFuncB type="linear" slope={f.brightness} />
            </feComponentTransfer>
          </filter>
        ))}
      </defs>
    </svg>
  )
}
